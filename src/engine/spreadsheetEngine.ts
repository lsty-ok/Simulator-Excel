import { HyperFormula, DetailedCellError } from 'hyperformula';
import type { CellData, CellNumberFormat, SheetData, WorkbookState } from '../types/game';

export type ComputedCellValue = string | number | boolean | null;

export interface ComputedSheet {
  values: Record<string, ComputedCellValue>;
  errors: Record<string, string>;
}

export interface ComputedWorkbook {
  bySheetId: Record<string, ComputedSheet>;
}

export function cellKey(row: number, col: number): string {
  return `${row}:${col}`;
}

export function parseCellKey(key: string): { row: number; col: number } {
  const [r, c] = key.split(':').map(Number);
  return { row: r || 0, col: c || 0 };
}

export function colIndexToLetter(col: number): string {
  let result = '';
  let n = col;
  while (n >= 0) {
    result = String.fromCharCode((n % 26) + 65) + result;
    n = Math.floor(n / 26) - 1;
  }
  return result;
}

export function letterToColIndex(letters: string): number {
  const upper = letters.toUpperCase().trim();
  let col = 0;
  for (let i = 0; i < upper.length; i++) {
    col = col * 26 + (upper.charCodeAt(i) - 64);
  }
  return col - 1;
}

export function toA1(row: number, col: number): string {
  return `${colIndexToLetter(col)}${row + 1}`;
}

export function fromA1(address: string): { row: number; col: number } | null {
  const match = /^\$?([A-Za-z]+)\$?(\d+)$/.exec(address.trim());
  if (!match) return null;
  const col = letterToColIndex(match[1]);
  const row = parseInt(match[2], 10) - 1;
  if (row < 0 || col < 0) return null;
  return { row, col };
}

/**
 * Splits top-level comma-separated arguments inside a function call, respecting quotes and nested parentheses.
 */
function splitFormulaArgs(argString: string): string[] {
  const args: string[] = [];
  let current = '';
  let depth = 0;
  let inQuotes = false;
  for (let i = 0; i < argString.length; i++) {
    const ch = argString[i];
    if (ch === '"' && argString[i - 1] !== '\\') {
      inQuotes = !inQuotes;
      current += ch;
      continue;
    }
    if (!inQuotes) {
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (ch === ',' && depth === 0) {
        args.push(current.trim());
        current = '';
        continue;
      }
    }
    current += ch;
  }
  if (current.trim().length > 0 || args.length > 0) {
    args.push(current.trim());
  }
  return args;
}

/**
 * Translates Excel functions like XLOOKUP(...) into HyperFormula-compatible INDEX/MATCH equivalents,
 * and supports semicolon separators (Indonesian Excel locale habit) by normalizing top-level semicolons to commas.
 */
export function preprocessFormulaForEngine(raw: string): string {
  if (!raw.startsWith('=')) return raw;

  // Normalize Indonesian/European semicolon argument separators and bare TRUE/FALSE literals outside quotes
  let normalized = '';
  let inQuotes = false;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes && ch === ';') {
      normalized += ',';
    } else {
      normalized += ch;
    }
  }

  // Replace standalone TRUE / FALSE (not followed by '(' and outside quotes) with TRUE() / FALSE(), and CONCAT( -> CONCATENATE(
  let outsideTokenized = '';
  let idx = 0;
  inQuotes = false;
  while (idx < normalized.length) {
    if (normalized[idx] === '"') {
      inQuotes = !inQuotes;
      outsideTokenized += normalized[idx];
      idx++;
      continue;
    }
    if (!inQuotes) {
      const rest = normalized.slice(idx);
      const boolMatch = /^(TRUE|FALSE)\b(?!\s*\()/i.exec(rest);
      const prevChar = idx > 0 ? normalized[idx - 1] : '';
      if (boolMatch && !/[A-Za-z0-9_$]/.test(prevChar)) {
        outsideTokenized += `${boolMatch[1].toUpperCase()}()`;
        idx += boolMatch[1].length;
        continue;
      }
      const concatMatch = /^CONCAT\s*\(/i.exec(rest);
      if (concatMatch && !/[A-Za-z0-9_$]/.test(prevChar)) {
        outsideTokenized += 'CONCATENATE(';
        idx += concatMatch[0].length;
        continue;
      }
    }
    outsideTokenized += normalized[idx];
    idx++;
  }

  // Transform XLOOKUP(lookup, lookupArr, returnArr, [notFound]) -> IFERROR(INDEX(returnArr, MATCH(lookup, lookupArr, 0)), notFound)
  let output = outsideTokenized;
  let safety = 0;
  while (/XLOOKUP\s*\(/i.test(output) && safety < 10) {
    safety++;
    const match = /XLOOKUP\s*\(/i.exec(output);
    if (!match) break;
    const startIdx = match.index;
    const openParenIdx = startIdx + match[0].length - 1;
    let depth = 0;
    let q = false;
    let endIdx = -1;
    for (let i = openParenIdx; i < output.length; i++) {
      const ch = output[i];
      if (ch === '"') q = !q;
      if (!q) {
        if (ch === '(') depth++;
        else if (ch === ')') {
          depth--;
          if (depth === 0) {
            endIdx = i;
            break;
          }
        }
      }
    }
    if (endIdx === -1) break;
    const inner = output.slice(openParenIdx + 1, endIdx);
    const args = splitFormulaArgs(inner);
    if (args.length >= 3) {
      const lookupVal = args[0];
      const lookupArr = args[1];
      const returnArr = args[2];
      const notFound = args[3];
      const core = `INDEX(${returnArr}, MATCH(${lookupVal}, ${lookupArr}, 0))`;
      const replacement = notFound ? `IFERROR(${core}, ${notFound})` : core;
      output = output.slice(0, startIdx) + replacement + output.slice(endIdx + 1);
    } else {
      break;
    }
  }

  return output;
}

function parseInputValue(raw: string): string | number | boolean | null {
  if (raw === '') return null;
  if (raw.startsWith('=')) return preprocessFormulaForEngine(raw);
  const lower = raw.toLowerCase();
  if (lower === 'true') return true;
  if (lower === 'false') return false;
  // Numeric check (avoid treating IDs like 00123 as number if leading zero)
  if (/^-?\d+(\.\d+)?$/.test(raw.trim())) {
    if (raw.trim().length > 1 && raw.trim().startsWith('0') && !raw.trim().startsWith('0.')) {
      return raw;
    }
    return Number(raw.trim());
  }
  return raw;
}

export function getSheetBounds(sheet: SheetData, minRows = 30, minCols = 10): { rows: number; cols: number } {
  let maxRow = minRows - 1;
  let maxCol = minCols - 1;
  for (const key of Object.keys(sheet.cells)) {
    const { row, col } = parseCellKey(key);
    if (row > maxRow) maxRow = row;
    if (col > maxCol) maxCol = col;
  }
  return { rows: maxRow + 1, cols: maxCol + 1 };
}

export function computeWorkbook(workbook: WorkbookState): ComputedWorkbook {
  const sheetsRecord: Record<string, (string | number | boolean | null)[][]> = {};
  const boundsBySheetId: Record<string, { rows: number; cols: number }> = {};

  for (const sheet of workbook.sheets) {
    const bounds = getSheetBounds(sheet, 1, 1);
    boundsBySheetId[sheet.id] = bounds;
    const matrix: (string | number | boolean | null)[][] = Array.from({ length: bounds.rows }, () =>
      Array(bounds.cols).fill(null)
    );
    for (const [key, cell] of Object.entries(sheet.cells)) {
      const { row, col } = parseCellKey(key);
      if (row >= 0 && row < bounds.rows && col >= 0 && col < bounds.cols) {
        matrix[row][col] = parseInputValue(cell.raw);
      }
    }
    sheetsRecord[sheet.name] = matrix;
  }

  const hf = HyperFormula.buildFromSheets(sheetsRecord, {
    licenseKey: 'gpl-v3',
    precisionRounding: 10,
  });

  const bySheetId: Record<string, ComputedSheet> = {};

  for (const sheet of workbook.sheets) {
    const sheetIdNum = hf.getSheetId(sheet.name);
    const bounds = boundsBySheetId[sheet.id];
    const values: Record<string, ComputedCellValue> = {};
    const errors: Record<string, string> = {};

    if (sheetIdNum !== undefined) {
      for (let r = 0; r < bounds.rows; r++) {
        for (let c = 0; c < bounds.cols; c++) {
          const key = cellKey(r, c);
          const cell = sheet.cells[key];
          if (!cell || cell.raw === '') continue;

          const val = hf.getCellValue({ sheet: sheetIdNum, row: r, col: c });
          if (val instanceof DetailedCellError) {
            errors[key] = val.value || '#ERROR!';
            values[key] = val.value || '#ERROR!';
          } else {
            values[key] = val as ComputedCellValue;
          }
        }
      }
    }
    bySheetId[sheet.id] = { values, errors };
  }

  hf.destroy();
  return { bySheetId };
}

export function formatCellDisplay(
  value: ComputedCellValue,
  format: CellNumberFormat = 'general'
): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'string') return value;

  if (typeof value === 'number') {
    if (Number.isNaN(value) || !Number.isFinite(value)) return '#NUM!';
    switch (format) {
      case 'currency':
        return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
      case 'number':
        return value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
      case 'percent':
        return `${(value * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })}%`;
      default:
        return Number.isInteger(value)
          ? value.toLocaleString('id-ID')
          : value.toLocaleString('id-ID', { maximumFractionDigits: 2 });
    }
  }
  return String(value);
}

export function sortSheetByColumn(
  sheet: SheetData,
  colIndex: number,
  direction: 'asc' | 'desc',
  computedValues: Record<string, ComputedCellValue>,
  headerRows = 1
): SheetData {
  const { rows, cols } = getSheetBounds(sheet, 1, 1);
  // Find contiguous data rows starting from headerRows
  const rowIndices: number[] = [];
  for (let r = headerRows; r < rows; r++) {
    let hasContent = false;
    for (let c = 0; c < cols; c++) {
      const cell = sheet.cells[cellKey(r, c)];
      if (cell && cell.raw.trim() !== '') {
        hasContent = true;
        break;
      }
    }
    if (hasContent) {
      rowIndices.push(r);
    }
  }

  if (rowIndices.length === 0) return sheet;

  // Separate rows that contain summary formulas (like SUM/SUMIF) so sorting data doesn't scramble a total row at the bottom
  const dataRows: number[] = [];
  const summaryRows: number[] = [];
  for (const r of rowIndices) {
    let isSummary = false;
    for (let c = 0; c < cols; c++) {
      const raw = sheet.cells[cellKey(r, c)]?.raw ?? '';
      if (raw.startsWith('=')) {
        isSummary = true;
        break;
      }
    }
    if (isSummary) summaryRows.push(r);
    else dataRows.push(r);
  }

  const getSortVal = (r: number) => {
    const k = cellKey(r, colIndex);
    const val = computedValues[k] ?? sheet.cells[k]?.raw ?? '';
    return val;
  };

  const sortedDataRows = [...dataRows].sort((a, b) => {
    const va = getSortVal(a);
    const vb = getSortVal(b);
    let cmp = 0;
    if (typeof va === 'number' && typeof vb === 'number') {
      cmp = va - vb;
    } else {
      cmp = String(va).localeCompare(String(vb), 'id');
    }
    return direction === 'asc' ? cmp : -cmp;
  });

  const newCells: Record<string, CellData> = {};
  // Copy header rows
  for (let r = 0; r < headerRows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = sheet.cells[cellKey(r, c)];
      if (cell) newCells[cellKey(r, c)] = { ...cell, style: cell.style ? { ...cell.style } : undefined };
    }
  }
  // Place sorted data rows back into their original row positions
  sortedDataRows.forEach((origRow, idx) => {
    const targetRow = dataRows[idx];
    for (let c = 0; c < cols; c++) {
      const cell = sheet.cells[cellKey(origRow, c)];
      if (cell) newCells[cellKey(targetRow, c)] = { ...cell, style: cell.style ? { ...cell.style } : undefined };
    }
  });
  // Keep summary rows in place
  for (const r of summaryRows) {
    for (let c = 0; c < cols; c++) {
      const cell = sheet.cells[cellKey(r, c)];
      if (cell) newCells[cellKey(r, c)] = { ...cell, style: cell.style ? { ...cell.style } : undefined };
    }
  }

  return {
    ...sheet,
    cells: newCells,
    sortState: { col: colIndex, direction },
  };
}

export function insertRowInSheet(sheet: SheetData, atRow: number): SheetData {
  const newCells: Record<string, CellData> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const { row, col } = parseCellKey(k);
    if (row >= atRow) {
      newCells[cellKey(row + 1, col)] = v;
    } else {
      newCells[k] = v;
    }
  }
  return { ...sheet, cells: newCells };
}

export function deleteRowInSheet(sheet: SheetData, atRow: number): SheetData {
  const newCells: Record<string, CellData> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const { row, col } = parseCellKey(k);
    if (row === atRow) continue;
    if (row > atRow) {
      newCells[cellKey(row - 1, col)] = v;
    } else {
      newCells[k] = v;
    }
  }
  return { ...sheet, cells: newCells };
}

export function insertColInSheet(sheet: SheetData, atCol: number): SheetData {
  const newCells: Record<string, CellData> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const { row, col } = parseCellKey(k);
    if (col >= atCol) {
      newCells[cellKey(row, col + 1)] = v;
    } else {
      newCells[k] = v;
    }
  }
  return { ...sheet, cells: newCells };
}

export function deleteColInSheet(sheet: SheetData, atCol: number): SheetData {
  const newCells: Record<string, CellData> = {};
  for (const [k, v] of Object.entries(sheet.cells)) {
    const { row, col } = parseCellKey(k);
    if (col === atCol) continue;
    if (col > atCol) {
      newCells[cellKey(row, col - 1)] = v;
    } else {
      newCells[k] = v;
    }
  }
  return { ...sheet, cells: newCells };
}

export function findAndReplaceInSheet(
  sheet: SheetData,
  findText: string,
  replaceText: string,
  matchCase = false
): { sheet: SheetData; count: number } {
  if (!findText) return { sheet, count: 0 };
  let count = 0;
  const newCells: Record<string, CellData> = {};
  const flags = matchCase ? 'g' : 'gi';
  const escaped = findText.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(escaped, flags);

  for (const [k, cell] of Object.entries(sheet.cells)) {
    if (regex.test(cell.raw)) {
      regex.lastIndex = 0;
      const updated = cell.raw.replace(regex, replaceText);
      newCells[k] = { ...cell, raw: updated };
      count++;
    } else {
      newCells[k] = cell;
    }
  }
  return { sheet: { ...sheet, cells: newCells }, count };
}

export function cloneWorkbook(wb: WorkbookState): WorkbookState {
  return JSON.parse(JSON.stringify(wb)) as WorkbookState;
}
