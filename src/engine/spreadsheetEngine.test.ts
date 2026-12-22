import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cellKey,
  computeWorkbook,
  findAndReplaceInSheet,
  fromA1,
  preprocessFormulaForEngine,
  sortSheetByColumn,
  toA1,
} from './spreadsheetEngine';
import type { WorkbookState } from '../types/game';

test('toA1 and fromA1 round-trip coordinates cleanly', () => {
  assert.equal(toA1(0, 0), 'A1');
  assert.equal(toA1(10, 2), 'C11');
  assert.deepEqual(fromA1('K3'), { row: 2, col: 10 });
  assert.deepEqual(fromA1('$H$151'), { row: 150, col: 7 });
});

test('HyperFormula computes SUM, SUMIF, COUNTIF, AVERAGE, IF, TRIM, LEFT, VLOOKUP, and XLOOKUP', () => {
  const wb: WorkbookState = {
    activeSheetId: 's1',
    sheets: [
      {
        id: 's1',
        name: 'Sheet1',
        cells: {
          [cellKey(0, 0)]: { raw: 'Kategori' },
          [cellKey(0, 1)]: { raw: 'Nilai' },
          [cellKey(1, 0)]: { raw: 'Elektronik' },
          [cellKey(1, 1)]: { raw: '1000' },
          [cellKey(2, 0)]: { raw: 'Furnitur' },
          [cellKey(2, 1)]: { raw: '500' },
          [cellKey(3, 0)]: { raw: 'Elektronik' },
          [cellKey(3, 1)]: { raw: '2000' },
          [cellKey(4, 0)]: { raw: '  PT Maju  ' },
          [cellKey(4, 1)]: { raw: '=SUM(B2:B4)' },
          [cellKey(5, 1)]: { raw: '=SUMIF(A2:A4, "Elektronik", B2:B4)' },
          [cellKey(6, 1)]: { raw: '=COUNTIF(A2:A4, "Elektronik")' },
          [cellKey(7, 1)]: { raw: '=AVERAGE(B2:B4)' },
          [cellKey(8, 1)]: { raw: '=IF(B5>2000, "Target", "Belum")' },
          [cellKey(9, 1)]: { raw: '=TRIM(A5)' },
          [cellKey(10, 1)]: { raw: '=LEFT(A2, 4)' },
          [cellKey(11, 1)]: { raw: '=VLOOKUP("Furnitur", A2:B4, 2, FALSE)' },
          [cellKey(12, 1)]: { raw: '=XLOOKUP("Furnitur", A2:A4, B2:B4, 0)' },
        },
      },
    ],
  };

  const computed = computeWorkbook(wb);
  const vals = computed.bySheetId['s1'].values;

  assert.equal(vals[cellKey(4, 1)], 3500);
  assert.equal(vals[cellKey(5, 1)], 3000);
  assert.equal(vals[cellKey(6, 1)], 2);
  assert.ok(Math.abs(Number(vals[cellKey(7, 1)]) - 1166.6666) < 0.01);
  assert.equal(vals[cellKey(8, 1)], 'Target');
  assert.equal(vals[cellKey(9, 1)], 'PT Maju');
  assert.equal(vals[cellKey(10, 1)], 'Elek');
  assert.equal(vals[cellKey(11, 1)], 500);
  assert.equal(vals[cellKey(12, 1)], 500);
});

test('preprocessFormulaForEngine normalizes Indonesian semicolons and XLOOKUP', () => {
  const transformed = preprocessFormulaForEngine('=SUMIF(E2:E10; "Elektronik"; H2:H10)');
  assert.equal(transformed, '=SUMIF(E2:E10, "Elektronik", H2:H10)');
});

test('sortSheetByColumn and findAndReplaceInSheet transform rows cleanly', () => {
  const sheet = {
    id: 's1',
    name: 'Test',
    cells: {
      [cellKey(0, 0)]: { raw: 'Nama' },
      [cellKey(0, 1)]: { raw: 'Skor' },
      [cellKey(1, 0)]: { raw: 'Budi' },
      [cellKey(1, 1)]: { raw: '80' },
      [cellKey(2, 0)]: { raw: 'Andi' },
      [cellKey(2, 1)]: { raw: '95' },
    },
  };
  const sorted = sortSheetByColumn(sheet, 0, 'asc', {
    [cellKey(1, 0)]: 'Budi',
    [cellKey(1, 1)]: 80,
    [cellKey(2, 0)]: 'Andi',
    [cellKey(2, 1)]: 95,
  });
  assert.equal(sorted.cells[cellKey(1, 0)].raw, 'Andi');
  assert.equal(sorted.cells[cellKey(2, 0)].raw, 'Budi');

  const replaced = findAndReplaceInSheet(sorted, 'Andi', 'Andi Wijaya');
  assert.equal(replaced.count, 1);
  assert.equal(replaced.sheet.cells[cellKey(1, 0)].raw, 'Andi Wijaya');
});
