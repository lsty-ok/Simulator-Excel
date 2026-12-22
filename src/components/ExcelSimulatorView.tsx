import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownAZ,
  ArrowUpZA,
  Bold,
  CheckCircle2,
  Clipboard,
  Columns,
  Copy,
  Eraser,
  Eye,
  FileSpreadsheet,
  Filter,
  HelpCircle,
  Italic,
  Lightbulb,
  Merge,
  PanelRightClose,
  PanelRightOpen,
  Plus,
  Redo2,
  RotateCcw,
  Rows,
  Scissors,
  Search,
  Send,
  Sigma,
  Sparkles,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import {
  cellKey,
  cloneWorkbook,
  colIndexToLetter,
  computeWorkbook,
  deleteColInSheet,
  deleteRowInSheet,
  findAndReplaceInSheet,
  formatCellDisplay,
  fromA1,
  getSheetBounds,
  insertColInSheet,
  insertRowInSheet,
  sortSheetByColumn,
  toA1,
} from '../engine/spreadsheetEngine';
import type {
  CellData,
  CellNumberFormat,
  CellStyle,
  DatasetDefinition,
  NPC,
  SheetData,
  TaskDefinition,
  TaskEvaluationResult,
  WorkbookState,
} from '../types/game';

interface ExcelSimulatorViewProps {
  task: TaskDefinition | null;
  dataset: DatasetDefinition | null;
  allTasks: TaskDefinition[];
  npcs: NPC[];
  workbook: WorkbookState;
  hintsUnlocked: number;
  onWorkbookChange: (nextWorkbook: WorkbookState) => void;
  onUnlockHint: (taskId: string, tier: number) => void;
  onSubmitTask: (task: TaskDefinition, workbook: WorkbookState) => TaskEvaluationResult;
  onResetWorkbook: () => void;
  onSelectTask: (taskId: string) => void;
  onOpenWhatsAppGroup: (groupId: string) => void;
}

type RibbonTab = 'beranda' | 'formula' | 'data' | 'tampilan';

const FORMULA_CHIPS = [
  { name: 'SUM', template: '=SUM(H2:H151)', hint: 'Menjumlahkan rentang angka' },
  { name: 'AVERAGE', template: '=AVERAGE(H2:H151)', hint: 'Menghitung nilai rata-rata' },
  { name: 'SUMIF', template: '=SUMIF(E2:E151, "Elektronik", H2:H151)', hint: 'Jumlahkan berdasar kriteria' },
  { name: 'COUNTIF', template: '=COUNTIF(E2:E151, "Elektronik")', hint: 'Hitung jumlah baris berdasar kriteria' },
  { name: 'COUNTA', template: '=COUNTA(A2:A121)', hint: 'Hitung sel yang tidak kosong' },
  { name: 'IF', template: '=IF(E2>2, "Perlu Pembinaan", "Baik")', hint: 'Uji logika benar/salah' },
  { name: 'VLOOKUP', template: '=VLOOKUP(C2, $H$2:$I$4, 2, FALSE)', hint: 'Cari nilai dari tabel referensi' },
  { name: 'XLOOKUP', template: '=XLOOKUP(C2, $H$2:$H$4, $I$2:$I$4, 0)', hint: 'Pencarian modern fleksibel' },
  { name: 'TRIM', template: '=TRIM(A2)', hint: 'Hapus spasi berlebih' },
  { name: 'LEFT', template: '=LEFT(B2, 3)', hint: 'Ambil karakter dari kiri' },
  { name: 'LEN', template: '=LEN(B2)', hint: 'Hitung panjang karakter' },
  { name: 'ROUND', template: '=ROUND(A2, 0)', hint: 'Bulatkan angka desimal' },
  { name: 'TODAY', template: '=TODAY()', hint: 'Tanggal hari ini' },
];

const FILL_SWATCHES = [
  { label: 'Tanpa Warna', color: '' },
  { label: 'Kuning Target', color: '#FEFCE8' },
  { label: 'Hijau Lembut', color: '#ECFDF5' },
  { label: 'Biru Lembut', color: '#EFF6FF' },
  { label: 'Abu Header', color: '#F1F5F9' },
  { label: 'Hijau Excel', color: '#107C41' },
];

export function ExcelSimulatorView({
  task,
  dataset,
  allTasks,
  npcs,
  workbook,
  hintsUnlocked,
  onWorkbookChange,
  onUnlockHint,
  onSubmitTask,
  onResetWorkbook,
  onSelectTask,
  onOpenWhatsAppGroup,
}: ExcelSimulatorViewProps) {
  const [ribbonTab, setRibbonTab] = useState<RibbonTab>('beranda');
  const [selectedCell, setSelectedCell] = useState<{ row: number; col: number }>({ row: 2, col: 10 }); // Defaults near summary if task 1
  const [selectionEnd, setSelectionEnd] = useState<{ row: number; col: number } | null>(null);
  const [editingCell, setEditingCell] = useState<{ row: number; col: number } | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [nameBoxValue, setNameBoxValue] = useState<string>('K3');
  const [history, setHistory] = useState<WorkbookState[]>([]);
  const [redoStack, setRedoStack] = useState<WorkbookState[]>([]);
  const [clipboard, setClipboard] = useState<CellData | null>(null);
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [findNotice, setFindNotice] = useState<string | null>(null);
  const [showFilterBar, setShowFilterBar] = useState(false);
  const [filterKeyword, setFilterKeyword] = useState('');
  const [showGridlines, setShowGridlines] = useState(true);
  const [showFormulaMode, setShowFormulaMode] = useState(false);
  const [showGuidePanel, setShowGuidePanel] = useState(true);
  const [evalModalState, setEvalModalState] = useState<{
    result: TaskEvaluationResult;
    task: TaskDefinition;
  } | null>(null);

  const formulaInputRef = useRef<HTMLInputElement | null>(null);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);

  const activeSheet = useMemo(
    () => workbook.sheets.find((s) => s.id === workbook.activeSheetId) || workbook.sheets[0],
    [workbook]
  );

  // Sync selected cell default when task switches
  useEffect(() => {
    if (task?.criteria?.[0]) {
      const coords = fromA1(task.criteria[0].cellAddress);
      if (coords) {
        setSelectedCell(coords);
        setNameBoxValue(task.criteria[0].cellAddress);
      }
    } else {
      setSelectedCell({ row: 0, col: 0 });
      setNameBoxValue('A1');
    }
    setSelectionEnd(null);
    setEditingCell(null);
    setHistory([]);
    setRedoStack([]);
  }, [task?.id]);

  useEffect(() => {
    const addr = toA1(selectedCell.row, selectedCell.col);
    setNameBoxValue(addr);
    const raf = requestAnimationFrame(() => {
      const container = gridContainerRef.current;
      const cellEl = container?.querySelector(`[data-cell="${addr}"]`) as HTMLElement | null;
      if (!container || !cellEl) return;
      const stickyLeft = 44;
      const stickyTop = 28;
      const cellLeft = cellEl.offsetLeft;
      const cellTop = cellEl.offsetTop;
      const cellRight = cellLeft + cellEl.offsetWidth;
      const cellBottom = cellTop + cellEl.offsetHeight;

      const viewLeft = container.scrollLeft + stickyLeft;
      const viewRight = container.scrollLeft + container.clientWidth;
      const viewTop = container.scrollTop + stickyTop;
      const viewBottom = container.scrollTop + container.clientHeight;

      let nextLeft = container.scrollLeft;
      let nextTop = container.scrollTop;

      if (cellLeft < viewLeft) {
        nextLeft = Math.max(0, cellLeft - stickyLeft - 16);
      } else if (cellRight > viewRight) {
        nextLeft = cellRight - container.clientWidth + 24;
      }

      if (cellTop < viewTop) {
        nextTop = Math.max(0, cellTop - stickyTop - 12);
      } else if (cellBottom > viewBottom) {
        nextTop = cellBottom - container.clientHeight + 24;
      }

      if (nextLeft !== container.scrollLeft || nextTop !== container.scrollTop) {
        container.scrollTo({ left: nextLeft, top: nextTop, behavior: 'smooth' });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedCell, activeSheet.id]);

  const computed = useMemo(() => computeWorkbook(workbook), [workbook]);
  const activeComputed = computed.bySheetId[activeSheet.id] || { values: {}, errors: {} };

  const bounds = useMemo(() => {
    const b = getSheetBounds(activeSheet, 30, 12);
    return {
      rows: Math.max(b.rows + 5, 35),
      cols: Math.max(b.cols + 2, 13),
    };
  }, [activeSheet]);

  const commitWorkbookMutation = (mutator: (draft: WorkbookState) => void) => {
    setHistory((prev) => [...prev.slice(-24), cloneWorkbook(workbook)]);
    setRedoStack([]);
    const next = cloneWorkbook(workbook);
    mutator(next);
    onWorkbookChange(next);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setRedoStack((r) => [...r, cloneWorkbook(workbook)]);
    onWorkbookChange(prev);
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setHistory((h) => [...h, cloneWorkbook(workbook)]);
    onWorkbookChange(next);
  };

  const currentCellKey = cellKey(selectedCell.row, selectedCell.col);
  const currentCellData = activeSheet.cells[currentCellKey];
  const currentRawValue = currentCellData?.raw ?? '';

  const getSelectionRange = () => {
    const end = selectionEnd ?? selectedCell;
    return {
      r1: Math.min(selectedCell.row, end.row),
      r2: Math.max(selectedCell.row, end.row),
      c1: Math.min(selectedCell.col, end.col),
      c2: Math.max(selectedCell.col, end.col),
    };
  };

  const applyCellRaw = (row: number, col: number, raw: string) => {
    const k = cellKey(row, col);
    const existing = activeSheet.cells[k]?.raw ?? '';
    if (existing === raw) return;
    commitWorkbookMutation((draft) => {
      const sheet = draft.sheets.find((s) => s.id === activeSheet.id);
      if (!sheet) return;
      const prevStyle = sheet.cells[k]?.style;
      if (raw === '' && !prevStyle) {
        delete sheet.cells[k];
      } else {
        sheet.cells[k] = { raw, style: prevStyle };
      }
    });
  };

  const applyStyleToSelection = (patch: Partial<CellStyle>) => {
    const { r1, r2, c1, c2 } = getSelectionRange();
    commitWorkbookMutation((draft) => {
      const sheet = draft.sheets.find((s) => s.id === activeSheet.id);
      if (!sheet) return;
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const k = cellKey(r, c);
          const existing = sheet.cells[k] || { raw: '' };
          sheet.cells[k] = {
            ...existing,
            style: { ...(existing.style || {}), ...patch },
          };
        }
      }
    });
  };

  const startEditing = (row: number, col: number, initialValue?: string) => {
    const k = cellKey(row, col);
    const val = initialValue !== undefined ? initialValue : activeSheet.cells[k]?.raw ?? '';
    setEditingCell({ row, col });
    setEditValue(val);
  };

  const commitEditing = (moveDirection?: 'down' | 'right') => {
    if (!editingCell) return;
    applyCellRaw(editingCell.row, editingCell.col, editValue);
    setEditingCell(null);
    if (moveDirection === 'down') {
      setSelectedCell({ row: Math.min(bounds.rows - 1, editingCell.row + 1), col: editingCell.col });
    } else if (moveDirection === 'right') {
      setSelectedCell({ row: editingCell.row, col: Math.min(bounds.cols - 1, editingCell.col + 1) });
    }
  };

  const handleCopy = () => {
    const cell = activeSheet.cells[currentCellKey];
    setClipboard(cell ? JSON.parse(JSON.stringify(cell)) : { raw: '' });
  };

  const handleCut = () => {
    handleCopy();
    applyCellRaw(selectedCell.row, selectedCell.col, '');
  };

  const handlePaste = () => {
    if (!clipboard) return;
    const { r1, r2, c1, c2 } = getSelectionRange();
    commitWorkbookMutation((draft) => {
      const sheet = draft.sheets.find((s) => s.id === activeSheet.id);
      if (!sheet) return;
      for (let r = r1; r <= r2; r++) {
        for (let c = c1; c <= c2; c++) {
          const k = cellKey(r, c);
          sheet.cells[k] = JSON.parse(JSON.stringify(clipboard));
        }
      }
    });
  };

  const handleAutoSum = () => {
    // Look upwards for contiguous numeric cells
    let startRow = selectedCell.row - 1;
    while (startRow >= 0) {
      const v = activeComputed.values[cellKey(startRow, selectedCell.col)];
      if (typeof v !== 'number') break;
      startRow--;
    }
    const firstNumRow = startRow + 1;
    let formula = '=SUM()';
    if (firstNumRow <= selectedCell.row - 1) {
      formula = `=SUM(${toA1(firstNumRow, selectedCell.col)}:${toA1(selectedCell.row - 1, selectedCell.col)})`;
    }
    applyCellRaw(selectedCell.row, selectedCell.col, formula);
    setEditingCell(selectedCell);
    setEditValue(formula);
  };

  const handleInsertFormulaTemplate = (template: string) => {
    setEditingCell(selectedCell);
    setEditValue(template);
    setTimeout(() => formulaInputRef.current?.focus(), 20);
  };

  const handleToggleMerge = () => {
    if (!selectionEnd) return;
    const { r1, r2, c1, c2 } = getSelectionRange();
    if (r1 === r2 && c1 === c2) return;
    commitWorkbookMutation((draft) => {
      const sheet = draft.sheets.find((s) => s.id === activeSheet.id);
      if (!sheet) return;
      const merges = sheet.merges || [];
      const existingIdx = merges.findIndex(
        (m) => m.startRow === r1 && m.endRow === r2 && m.startCol === c1 && m.endCol === c2
      );
      if (existingIdx >= 0) {
        merges.splice(existingIdx, 1);
      } else {
        merges.push({ startRow: r1, startCol: c1, endRow: r2, endCol: c2 });
      }
      sheet.merges = merges;
    });
  };

  const handleSort = (direction: 'asc' | 'desc') => {
    commitWorkbookMutation((draft) => {
      const idx = draft.sheets.findIndex((s) => s.id === activeSheet.id);
      if (idx >= 0) {
        draft.sheets[idx] = sortSheetByColumn(
          draft.sheets[idx],
          selectedCell.col,
          direction,
          activeComputed.values,
          1
        );
      }
    });
  };

  const handleFindReplace = () => {
    if (!findText) return;
    let replacedCount = 0;
    commitWorkbookMutation((draft) => {
      const idx = draft.sheets.findIndex((s) => s.id === activeSheet.id);
      if (idx >= 0) {
        const res = findAndReplaceInSheet(draft.sheets[idx], findText, replaceText);
        draft.sheets[idx] = res.sheet;
        replacedCount = res.count;
      }
    });
    setFindNotice(`${replacedCount} sel diperbarui.`);
  };

  const handleJumpNameBox = (e: React.FormEvent) => {
    e.preventDefault();
    const coords = fromA1(nameBoxValue);
    if (coords) {
      setSelectedCell(coords);
      setSelectionEnd(null);
      setEditingCell(null);
    }
  };

  const handleAddSheet = () => {
    const newId = `sheet_${Date.now()}`;
    const newName = `Sheet${workbook.sheets.length + 1}`;
    commitWorkbookMutation((draft) => {
      draft.sheets.push({ id: newId, name: newName, cells: {} });
      draft.activeSheetId = newId;
    });
  };

  const handleGridKeyDown = (e: React.KeyboardEvent) => {
    if (editingCell) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      handleUndo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
      e.preventDefault();
      handleRedo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
      e.preventDefault();
      handleCopy();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
      e.preventDefault();
      handlePaste();
      return;
    }

    switch (e.key) {
      case 'ArrowUp':
        e.preventDefault();
        setSelectedCell((p) => ({ row: Math.max(0, p.row - 1), col: p.col }));
        setSelectionEnd(null);
        break;
      case 'ArrowDown':
        e.preventDefault();
        setSelectedCell((p) => ({ row: Math.min(bounds.rows - 1, p.row + 1), col: p.col }));
        setSelectionEnd(null);
        break;
      case 'ArrowLeft':
        e.preventDefault();
        setSelectedCell((p) => ({ row: p.row, col: Math.max(0, p.col - 1) }));
        setSelectionEnd(null);
        break;
      case 'ArrowRight':
        e.preventDefault();
        setSelectedCell((p) => ({ row: p.row, col: Math.min(bounds.cols - 1, p.col + 1) }));
        setSelectionEnd(null);
        break;
      case 'Enter':
        e.preventDefault();
        startEditing(selectedCell.row, selectedCell.col);
        break;
      case 'Delete':
      case 'Backspace':
        e.preventDefault();
        applyCellRaw(selectedCell.row, selectedCell.col, '');
        break;
      default:
        if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          startEditing(selectedCell.row, selectedCell.col, e.key);
        }
    }
  };

  // Filtered visible row indices
  const visibleRowIndices = useMemo(() => {
    const indices: number[] = [];
    const kw = filterKeyword.trim().toLowerCase();
    for (let r = 0; r < bounds.rows; r++) {
      if (!showFilterBar || !kw || r === 0) {
        indices.push(r);
        continue;
      }
      let match = false;
      for (let c = 0; c < bounds.cols; c++) {
        const k = cellKey(r, c);
        const val = activeComputed.values[k] ?? activeSheet.cells[k]?.raw ?? '';
        if (String(val).toLowerCase().includes(kw)) {
          match = true;
          break;
        }
      }
      if (match) indices.push(r);
    }
    return indices;
  }, [bounds.rows, bounds.cols, showFilterBar, filterKeyword, activeComputed.values, activeSheet.cells]);

  // Live preview of criteria status
  const liveCriteriaStatus = useMemo(() => {
    if (!task) return [];
    return task.criteria.map((crit) => {
      const targetSheet =
        workbook.sheets.find((s) => s.name.toLowerCase() === crit.sheetName.toLowerCase()) || activeSheet;
      const coords = fromA1(crit.cellAddress);
      if (!coords) return { id: crit.id, hasValue: false, hasFormula: false };
      const k = cellKey(coords.row, coords.col);
      const raw = targetSheet.cells[k]?.raw?.trim() ?? '';
      const val = computed.bySheetId[targetSheet.id]?.values[k];
      const hasFormula =
        !crit.requiredFormulaKeywords?.length ||
        (raw.startsWith('=') &&
          crit.requiredFormulaKeywords.every((kw) => raw.toUpperCase().includes(kw.toUpperCase())));
      const hasValue = val !== undefined && val !== null && String(val).trim() !== '';
      return { id: crit.id, hasValue, hasFormula };
    });
  }, [task, workbook.sheets, activeSheet, computed]);

  const senderNpc = task ? npcs.find((n) => n.id === task.senderNpcId) : null;

  const handleEvaluateClick = () => {
    if (!task) return;
    const result = onSubmitTask(task, workbook);
    setEvalModalState({ result, task });
  };

  const selStyle = currentCellData?.style || {};

  return (
    <div className="flex flex-col h-[calc(100vh-3.75rem)] bg-slate-100 select-none">
      {/* Excel Top Title & Task Switcher Strip */}
      <div className="bg-[#107C41] text-white px-4 py-2 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <FileSpreadsheet className="w-5 h-5 shrink-0 text-emerald-100" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold truncate">
              <span>{dataset?.fileName || 'Buku_Kerja_Baru.xlsx'}</span>
              {task && (
                <span className="text-xs font-normal text-emerald-100 hidden sm:inline">
                  · {task.title}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="excel-task-select" className="sr-only">
            Pilih Tugas Aktif
          </label>
          <select
            id="excel-task-select"
            value={task?.id || ''}
            onChange={(e) => e.target.value && onSelectTask(e.target.value)}
            className="bg-emerald-800/80 border border-emerald-600 text-white text-xs font-medium rounded-md px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-white/40 max-w-[210px]"
          >
            {allTasks.map((t) => (
              <option key={t.id} value={t.id} className="text-slate-900 bg-white">
                Tugas {t.order}: {t.title}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="Undo (Ctrl+Z)"
            aria-label="Undo"
            className="p-1.5 rounded hover:bg-emerald-600/60 disabled:opacity-40 transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Y)"
            aria-label="Redo"
            className="p-1.5 rounded hover:bg-emerald-600/60 disabled:opacity-40 transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onResetWorkbook}
            title="Reset File ke Kondisi Awal"
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-emerald-800/70 hover:bg-emerald-900 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Reset Data</span>
          </button>

          <button
            type="button"
            onClick={() => setShowGuidePanel((s) => !s)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium bg-white/15 hover:bg-white/25 transition-colors"
          >
            {showGuidePanel ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
            <span>{showGuidePanel ? 'Tutup Panduan' : 'Buka Panduan'}</span>
          </button>
        </div>
      </div>

      {/* Ribbon Menu Tabs & Toolbar */}
      <div className="bg-white border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-1 px-3 pt-1.5 border-b border-slate-100 text-xs font-semibold">
          {(
            [
              { id: 'beranda', label: 'Beranda' },
              { id: 'formula', label: 'Formula' },
              { id: 'data', label: 'Data' },
              { id: 'tampilan', label: 'Tampilan' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRibbonTab(t.id)}
              className={`px-3 py-1.5 rounded-t-md border-b-2 transition-colors whitespace-nowrap ${
                ribbonTab === t.id
                  ? 'border-[#107C41] text-[#107C41] bg-emerald-50/40'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Ribbon Controls */}
        <div className="px-3 py-2 flex flex-wrap items-center gap-2 text-xs min-h-[44px]">
          {ribbonTab === 'beranda' && (
            <>
              <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200">
                <button type="button" onClick={handleCopy} title="Salin (Ctrl+C)" aria-label="Salin" className="p-1.5 rounded hover:bg-slate-100 text-slate-700">
                  <Copy className="w-4 h-4" />
                </button>
                <button type="button" onClick={handleCut} title="Potong" aria-label="Potong" className="p-1.5 rounded hover:bg-slate-100 text-slate-700">
                  <Scissors className="w-4 h-4" />
                </button>
                <button type="button" onClick={handlePaste} disabled={!clipboard} title="Tempel (Ctrl+V)" aria-label="Tempel" className="p-1.5 rounded hover:bg-slate-100 text-slate-700 disabled:opacity-40">
                  <Clipboard className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200">
                <button
                  type="button"
                  onClick={() => applyStyleToSelection({ bold: !selStyle.bold })}
                  aria-label="Tebal"
                  className={`p-1.5 rounded transition-colors ${selStyle.bold ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}
                >
                  <Bold className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyStyleToSelection({ italic: !selStyle.italic })}
                  aria-label="Miring"
                  className={`p-1.5 rounded transition-colors ${selStyle.italic ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}
                >
                  <Italic className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => applyStyleToSelection({ underline: !selStyle.underline })}
                  aria-label="Garis Bawah"
                  className={`p-1.5 rounded transition-colors ${selStyle.underline ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}
                >
                  <Underline className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-0.5 pr-2 border-r border-slate-200">
                <button type="button" onClick={() => applyStyleToSelection({ align: 'left' })} aria-label="Rata Kiri" className={`p-1.5 rounded ${selStyle.align === 'left' ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}>
                  <AlignLeft className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => applyStyleToSelection({ align: 'center' })} aria-label="Rata Tengah" className={`p-1.5 rounded ${selStyle.align === 'center' ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}>
                  <AlignCenter className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => applyStyleToSelection({ align: 'right' })} aria-label="Rata Kanan" className={`p-1.5 rounded ${selStyle.align === 'right' ? 'bg-emerald-100 text-emerald-900' : 'hover:bg-slate-100 text-slate-700'}`}>
                  <AlignRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
                <span className="text-[11px] text-slate-500 mr-0.5">Isi:</span>
                {FILL_SWATCHES.map((sw) => (
                  <button
                    key={sw.label}
                    type="button"
                    title={sw.label}
                    aria-label={`Warna ${sw.label}`}
                    onClick={() =>
                      applyStyleToSelection({
                        bgColor: sw.color || undefined,
                        textColor: sw.color === '#107C41' ? '#FFFFFF' : undefined,
                      })
                    }
                    style={{ backgroundColor: sw.color || '#FFFFFF' }}
                    className="w-4 h-4 rounded border border-slate-300 hover:scale-110 transition-transform"
                  />
                ))}
                <button
                  type="button"
                  onClick={() => applyStyleToSelection({ border: !selStyle.border })}
                  className={`ml-1 px-2 py-1 rounded border text-[11px] font-medium ${selStyle.border ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                >
                  Border
                </button>
                <button
                  type="button"
                  onClick={handleToggleMerge}
                  disabled={!selectionEnd}
                  title="Gabungkan Sel (Shift+Klik untuk pilih rentang)"
                  className="px-2 py-1 rounded border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 flex items-center gap-1"
                >
                  <Merge className="w-3.5 h-3.5" />
                  <span>Merge</span>
                </button>
              </div>

              <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200">
                <label htmlFor="num-format-select" className="text-[11px] text-slate-500">
                  Format:
                </label>
                <select
                  id="num-format-select"
                  value={selStyle.numberFormat || 'general'}
                  onChange={(e) => applyStyleToSelection({ numberFormat: e.target.value as CellNumberFormat })}
                  className="border border-slate-200 rounded px-2 py-1 text-xs bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-emerald-600"
                >
                  <option value="general">Umum</option>
                  <option value="currency">Rupiah (Rp)</option>
                  <option value="number">Angka (1.000)</option>
                  <option value="percent">Persen (%)</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleAutoSum}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-semibold border border-emerald-200 transition-colors"
              >
                <Sigma className="w-3.5 h-3.5" />
                <span>AutoSum</span>
              </button>
            </>
          )}

          {ribbonTab === 'formula' && (
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-500 font-medium mr-1">Sisipkan Rumus:</span>
              {FORMULA_CHIPS.map((fn) => (
                <button
                  key={fn.name}
                  type="button"
                  title={fn.hint}
                  onClick={() => handleInsertFormulaTemplate(fn.template)}
                  className="px-2 py-1 rounded bg-slate-100 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200 font-mono text-[11px] font-semibold text-slate-800 transition-colors"
                >
                  {fn.name}
                </button>
              ))}
            </div>
          )}

          {ribbonTab === 'data' && (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => handleSort('asc')}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
              >
                <ArrowDownAZ className="w-3.5 h-3.5 text-emerald-700" />
                <span>Urutkan A–Z / Terkecil</span>
              </button>
              <button
                type="button"
                onClick={() => handleSort('desc')}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
              >
                <ArrowUpZA className="w-3.5 h-3.5 text-emerald-700" />
                <span>Urutkan Z–A / Terbesar</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFilterBar((v) => !v)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border font-medium ${showFilterBar ? 'border-emerald-600 bg-emerald-50 text-emerald-900' : 'border-slate-200 hover:bg-slate-50 text-slate-700'}`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>Filter Data</span>
              </button>
              <button
                type="button"
                onClick={() => setShowFindReplace((v) => !v)}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Cari &amp; Ganti</span>
              </button>
              <div className="flex items-center gap-1 pl-2 border-l border-slate-200">
                <button
                  type="button"
                  onClick={() =>
                    commitWorkbookMutation((draft) => {
                      const i = draft.sheets.findIndex((s) => s.id === activeSheet.id);
                      if (i >= 0) draft.sheets[i] = insertRowInSheet(draft.sheets[i], selectedCell.row);
                    })
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                >
                  <Rows className="w-3.5 h-3.5" />
                  <span>+ Baris</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitWorkbookMutation((draft) => {
                      const i = draft.sheets.findIndex((s) => s.id === activeSheet.id);
                      if (i >= 0) draft.sheets[i] = deleteRowInSheet(draft.sheets[i], selectedCell.row);
                    })
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-red-50 text-slate-700 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>- Baris</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitWorkbookMutation((draft) => {
                      const i = draft.sheets.findIndex((s) => s.id === activeSheet.id);
                      if (i >= 0) draft.sheets[i] = insertColInSheet(draft.sheets[i], selectedCell.col);
                    })
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-slate-50 text-slate-700"
                >
                  <Columns className="w-3.5 h-3.5" />
                  <span>+ Kolom</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    commitWorkbookMutation((draft) => {
                      const i = draft.sheets.findIndex((s) => s.id === activeSheet.id);
                      if (i >= 0) draft.sheets[i] = deleteColInSheet(draft.sheets[i], selectedCell.col);
                    })
                  }
                  className="flex items-center gap-1 px-2 py-1 rounded border border-slate-200 hover:bg-red-50 text-slate-700 hover:text-red-700"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  <span>- Kolom</span>
                </button>
              </div>
            </div>
          )}

          {ribbonTab === 'tampilan' && (
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGridlines}
                  onChange={(e) => setShowGridlines(e.target.checked)}
                  className="accent-emerald-700"
                />
                <span>Tampilkan Garis Grid</span>
              </label>
              <label className="flex items-center gap-1.5 text-slate-700 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  checked={showFormulaMode}
                  onChange={(e) => setShowFormulaMode(e.target.checked)}
                  className="accent-emerald-700"
                />
                <Eye className="w-3.5 h-3.5 text-slate-500" />
                <span>Tampilkan Teks Formula</span>
              </label>
            </div>
          )}
        </div>

        {/* Optional Filter Bar */}
        {showFilterBar && (
          <div className="px-3 py-1.5 bg-emerald-50 border-t border-emerald-200 flex items-center gap-2 text-xs">
            <Filter className="w-3.5 h-3.5 text-emerald-700" />
            <span className="font-semibold text-emerald-900">Filter Baris:</span>
            <input
              type="text"
              value={filterKeyword}
              onChange={(e) => setFilterKeyword(e.target.value)}
              placeholder="Ketik kata kunci (misal: Elektronik, Jakarta, Laptop)..."
              className="px-2.5 py-1 bg-white border border-emerald-300 rounded text-xs w-64 focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
            {filterKeyword && (
              <button
                type="button"
                onClick={() => setFilterKeyword('')}
                className="text-emerald-800 hover:underline font-medium"
              >
                Bersihkan
              </button>
            )}
            <span className="text-emerald-800 ml-auto tabular-nums">
              Menampilkan {Math.max(0, visibleRowIndices.length - 1)} baris data
            </span>
          </div>
        )}

        {/* Optional Find & Replace Bar */}
        {showFindReplace && (
          <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-2 text-xs">
            <Search className="w-3.5 h-3.5 text-slate-500" />
            <input
              type="text"
              value={findText}
              onChange={(e) => setFindText(e.target.value)}
              placeholder="Cari teks..."
              className="px-2.5 py-1 bg-white border border-slate-300 rounded w-44"
            />
            <input
              type="text"
              value={replaceText}
              onChange={(e) => setReplaceText(e.target.value)}
              placeholder="Ganti dengan..."
              className="px-2.5 py-1 bg-white border border-slate-300 rounded w-44"
            />
            <button
              type="button"
              onClick={handleFindReplace}
              className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
            >
              Ganti Semua
            </button>
            {findNotice && <span className="text-emerald-700 font-medium">{findNotice}</span>}
            <button
              type="button"
              aria-label="Tutup Cari dan Ganti"
              onClick={() => {
                setShowFindReplace(false);
                setFindNotice(null);
              }}
              className="ml-auto p-1 text-slate-500 hover:text-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Name Box + Formula Bar */}
        <div className="px-3 py-1.5 bg-slate-50 border-t border-slate-200 flex items-center gap-2">
          <form onSubmit={handleJumpNameBox} className="w-20 shrink-0">
            <label htmlFor="excel-name-box" className="sr-only">
              Name Box Alamat Sel
            </label>
            <input
              id="excel-name-box"
              type="text"
              value={nameBoxValue}
              onChange={(e) => setNameBoxValue(e.target.value.toUpperCase())}
              className="w-full px-2 py-1 text-xs font-mono font-semibold text-center bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600"
            />
          </form>
          <div className="px-2 py-1 text-xs font-mono font-semibold text-slate-500 border-r border-slate-300">
            fx
          </div>
          <label htmlFor="excel-formula-bar" className="sr-only">
            Formula Bar
          </label>
          <input
            id="excel-formula-bar"
            ref={formulaInputRef}
            type="text"
            value={editingCell ? editValue : currentRawValue}
            onFocus={() => {
              if (!editingCell) {
                setEditingCell(selectedCell);
                setEditValue(currentRawValue);
              }
            }}
            onChange={(e) => {
              if (!editingCell) setEditingCell(selectedCell);
              setEditValue(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                commitEditing('down');
              } else if (e.key === 'Escape') {
                e.preventDefault();
                setEditingCell(null);
              }
            }}
            placeholder="Ketik angka, teks, atau formula Excel diawali = (contoh: =SUM(H2:H151))"
            className="flex-1 px-2.5 py-1 text-xs font-mono bg-white border border-slate-300 rounded focus:outline-none focus:ring-1 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Main Split Workspace: Spreadsheet Grid + Task Guidance Drawer */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Grid Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-white">
          <div
            ref={gridContainerRef}
            tabIndex={0}
            onKeyDown={handleGridKeyDown}
            data-testid="excel-grid"
            className="flex-1 overflow-auto focus:outline-none relative"
          >
            <table className="border-collapse table-fixed">
              <thead className="sticky top-0 z-20">
                <tr>
                  <th className="w-11 h-7 bg-slate-100 border border-slate-300 text-[11px] font-semibold text-slate-500 sticky left-0 z-30" />
                  {Array.from({ length: bounds.cols }, (_, c) => {
                    const isColActive = c === selectedCell.col;
                    const width = activeSheet.colWidths?.[c] ?? 112;
                    return (
                      <th
                        key={c}
                        style={{ width: `${width}px`, minWidth: `${width}px` }}
                        onClick={() => setSelectedCell({ row: 0, col: c })}
                        className={`h-7 border border-slate-300 text-[11px] font-semibold cursor-pointer select-none ${
                          isColActive
                            ? 'bg-emerald-100 text-emerald-900 border-b-2 border-b-[#107C41]'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {colIndexToLetter(c)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visibleRowIndices.map((r) => {
                  const isRowActive = r === selectedCell.row;
                  return (
                    <tr key={r} className="h-7">
                      <th
                        onClick={() => setSelectedCell({ row: r, col: 0 })}
                        className={`w-11 h-7 border border-slate-300 text-[11px] font-mono font-medium sticky left-0 z-10 cursor-pointer tabular-nums ${
                          isRowActive
                            ? 'bg-emerald-100 text-emerald-900 border-r-2 border-r-[#107C41]'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {r + 1}
                      </th>
                      {Array.from({ length: bounds.cols }, (_, c) => {
                        const k = cellKey(r, c);
                        const cell = activeSheet.cells[k];
                        const isSelected = selectedCell.row === r && selectedCell.col === c;
                        const isEditing = editingCell?.row === r && editingCell?.col === c;
                        const range = getSelectionRange();
                        const inRange =
                          selectionEnd !== null &&
                          r >= range.r1 &&
                          r <= range.r2 &&
                          c >= range.c1 &&
                          c <= range.c2;

                        const computedVal = activeComputed.values[k];
                        const hasErr = Boolean(activeComputed.errors[k]);
                        const displayVal = showFormulaMode
                          ? cell?.raw ?? ''
                          : formatCellDisplay(
                              computedVal !== undefined ? computedVal : cell?.raw ?? null,
                              cell?.style?.numberFormat || 'general'
                            );

                        const style = cell?.style || {};
                        const defaultAlign =
                          typeof computedVal === 'number' && !style.align ? 'right' : style.align || 'left';

                        const isTargetHighlight =
                          task?.criteria.some(
                            (crit) =>
                              crit.sheetName.toLowerCase() === activeSheet.name.toLowerCase() &&
                              crit.cellAddress.toUpperCase() === toA1(r, c)
                          ) ?? false;

                        return (
                          <td
                            key={c}
                            data-cell={toA1(r, c)}
                            onClick={(e) => {
                              if (editingCell && (editingCell.row !== r || editingCell.col !== c)) {
                                commitEditing();
                              }
                              if (e.shiftKey) {
                                setSelectionEnd({ row: r, col: c });
                              } else {
                                setSelectedCell({ row: r, col: c });
                                setSelectionEnd(null);
                              }
                            }}
                            onDoubleClick={() => startEditing(r, c)}
                            style={{
                              backgroundColor: inRange
                                ? '#D1FAE5'
                                : style.bgColor || (isTargetHighlight ? '#FEFCE8' : '#FFFFFF'),
                              color: hasErr ? '#DC2626' : style.textColor || '#0F172A',
                              textAlign: defaultAlign,
                            }}
                            className={`h-7 px-1.5 text-xs tabular-nums relative truncate ${
                              showGridlines || style.border ? 'border border-slate-200' : 'border border-transparent'
                            } ${style.border ? '!border-slate-400' : ''} ${
                              style.bold ? 'font-bold' : 'font-normal'
                            } ${style.italic ? 'italic' : ''} ${style.underline ? 'underline' : ''} ${
                              isSelected ? 'outline-2 outline-[#107C41] -outline-offset-2 z-10' : ''
                            }`}
                          >
                            {isEditing ? (
                              <input
                                autoFocus
                                aria-label={`Edit sel ${toA1(r, c)}`}
                                value={editValue}
                                onChange={(e) => setEditValue(e.target.value)}
                                onBlur={() => commitEditing()}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    commitEditing('down');
                                  } else if (e.key === 'Tab') {
                                    e.preventDefault();
                                    commitEditing('right');
                                  } else if (e.key === 'Escape') {
                                    e.preventDefault();
                                    setEditingCell(null);
                                  }
                                }}
                                className="w-full h-full px-1 text-xs font-mono bg-white text-slate-900 focus:outline-none"
                              />
                            ) : (
                              <span className="block truncate">{displayVal}</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Sheet Tabs & Status Strip */}
          <div className="bg-slate-100 border-t border-slate-300 px-3 py-1.5 flex items-center justify-between gap-4 shrink-0">
            <div className="flex items-center gap-1 overflow-x-auto">
              {workbook.sheets.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setEditingCell(null);
                    onWorkbookChange({ ...workbook, activeSheetId: s.id });
                  }}
                  className={`px-3 py-1 text-xs font-semibold rounded-t border transition-colors whitespace-nowrap ${
                    s.id === activeSheet.id
                      ? 'bg-white text-[#107C41] border-slate-300 border-b-white'
                      : 'bg-slate-200/70 text-slate-600 border-transparent hover:bg-slate-200'
                  }`}
                >
                  {s.name}
                </button>
              ))}
              <button
                type="button"
                onClick={handleAddSheet}
                title="Tambah Sheet Baru"
                aria-label="Tambah Sheet Baru"
                className="p-1 rounded hover:bg-slate-200 text-slate-600"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="text-[11px] text-slate-500 font-mono tabular-nums hidden sm:block">
              Sel Aktif: {toA1(selectedCell.row, selectedCell.col)} · {activeSheet.name}
            </div>
          </div>
        </div>

        {/* Right Guided Learning & Evaluator Panel */}
        {showGuidePanel && (
          <aside className="w-80 xl:w-96 bg-white border-l border-slate-200 flex flex-col shrink-0 overflow-hidden">
            {task ? (
              <>
                <div className="p-4 border-b border-slate-200">
                  <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                    <span>{task.department}</span>
                    <span>{task.difficulty}</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{task.title}</h2>
                  {senderNpc && (
                    <p className="text-xs text-slate-600 mt-1">
                      Dari <span className="font-semibold text-slate-800">{senderNpc.name}</span> · Deadline{' '}
                      {task.deadlineLabel}
                    </p>
                  )}
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-5">
                  {/* Instructions */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 mb-2">Langkah Pekerjaan</h3>
                    <ol className="space-y-1.5 text-xs text-slate-600 list-decimal pl-4">
                      {task.instructions.map((inst, i) => (
                        <li key={i} className="leading-relaxed">
                          {inst}
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Live Criteria Checklist */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-800 mb-2">Target Penilaian ({task.criteria.length})</h3>
                    <div className="space-y-1.5">
                      {task.criteria.map((crit) => {
                        const status = liveCriteriaStatus.find((s) => s.id === crit.id);
                        const ready = status?.hasValue && status?.hasFormula;
                        return (
                          <button
                            key={crit.id}
                            type="button"
                            onClick={() => {
                              const targetSheet = workbook.sheets.find(
                                (s) => s.name.toLowerCase() === crit.sheetName.toLowerCase()
                              );
                              if (targetSheet) {
                                onWorkbookChange({ ...workbook, activeSheetId: targetSheet.id });
                              }
                              const coords = fromA1(crit.cellAddress);
                              if (coords) setSelectedCell(coords);
                            }}
                            className="w-full text-left p-2 rounded-lg border border-slate-200 hover:border-emerald-300 bg-slate-50/70 flex items-center justify-between gap-2 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-slate-800 truncate">{crit.label}</div>
                              <div className="text-[11px] font-mono text-slate-500">
                                Sel {crit.cellAddress} · Wajib {crit.requiredFormulaKeywords?.join(', ') || 'Nilai'}
                              </div>
                            </div>
                            <span
                              className={`text-[11px] font-semibold shrink-0 ${
                                ready ? 'text-emerald-700' : status?.hasValue ? 'text-amber-600' : 'text-slate-400'
                              }`}
                            >
                              {ready ? 'Rumus Terisi' : status?.hasValue ? 'Tanpa Rumus' : 'Kosong'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* 3-Tier Progressive Hint System */}
                  <div className="border-t border-slate-200 pt-4">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <Lightbulb className="w-3.5 h-3.5 text-amber-600" />
                        <span>Sistem Bantuan Bertahap</span>
                      </h3>
                      <span className="text-[11px] text-slate-500 tabular-nums">{hintsUnlocked}/3 terbuka</span>
                    </div>

                    <div className="space-y-2">
                      {/* Hint 1 */}
                      {hintsUnlocked >= 1 ? (
                        <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-700">
                          <p className="font-semibold text-amber-900 mb-0.5">Hint 1 — Konsep</p>
                          <p className="leading-relaxed">{task.hints.hint1Concept}</p>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onUnlockHint(task.id, 1)}
                          className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-between"
                        >
                          <span>Buka Hint 1: Petunjuk Konsep</span>
                          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}

                      {/* Hint 2 */}
                      {hintsUnlocked >= 2 ? (
                        <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-700">
                          <p className="font-semibold text-amber-900 mb-1">Hint 2 — Langkah Excel</p>
                          <ul className="list-disc pl-4 space-y-1">
                            {task.hints.hint2Steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ul>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={hintsUnlocked < 1}
                          onClick={() => onUnlockHint(task.id, 2)}
                          className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-45 text-xs font-semibold text-slate-700 flex items-center justify-between"
                        >
                          <span>Buka Hint 2: Langkah Penggunaan</span>
                          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}

                      {/* Hint 3 */}
                      {hintsUnlocked >= 3 ? (
                        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-slate-800">
                          <p className="font-semibold text-emerald-900 mb-1">Hint 3 — Contoh Formula</p>
                          <code className="block font-mono text-[11px] bg-white p-2 rounded border border-emerald-200 break-words">
                            {task.hints.hint3FormulaExample}
                          </code>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={hintsUnlocked < 2}
                          onClick={() => onUnlockHint(task.id, 3)}
                          className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-45 text-xs font-semibold text-slate-700 flex items-center justify-between"
                        >
                          <span>Buka Hint 3: Contoh Formula</span>
                          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 border-t border-slate-200 bg-slate-50">
                  <button
                    type="button"
                    onClick={handleEvaluateClick}
                    className="w-full py-2.5 px-4 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                    <span>Periksa &amp; Kirim Tugas</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="p-6 text-center text-sm text-slate-500">
                Mode latihan bebas aktif. Pilih tugas di atas untuk mengaktifkan pemeriksa otomatis.
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Evaluation Result Modal */}
      {evalModalState && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-6 shadow-xl animate-pop-in max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  {evalModalState.result.passed ? 'Laporan Diterima Atasan' : 'Perlu Perbaikan'}
                </p>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                  {evalModalState.result.passed
                    ? 'Tugas Selesai dengan Sukses!'
                    : 'Hasil Pemeriksaan Belum Memenuhi Target'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{evalModalState.task.title}</p>
              </div>
              <div
                className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center font-display font-bold shrink-0 ${
                  evalModalState.result.passed
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                <span className="text-xl leading-none tabular-nums">
                  {evalModalState.result.totalScore}
                </span>
                <span className="text-[11px] font-semibold">
                  Grade {evalModalState.result.grade}
                </span>
              </div>
            </div>

            <p className="mt-3 text-sm text-slate-600">{evalModalState.result.feedbackSummary}</p>

            {/* 5-Axis Rating Breakdown */}
            <div className="mt-4 grid grid-cols-5 gap-2 text-center bg-slate-50 p-3 rounded-xl border border-slate-200">
              {[
                { label: 'Akurasi', val: evalModalState.result.breakdown.accuracy },
                { label: 'Lengkap', val: evalModalState.result.breakdown.completeness },
                { label: 'Efisien', val: evalModalState.result.breakdown.efficiency },
                { label: 'Kerapian', val: evalModalState.result.breakdown.tidiness },
                { label: 'Waktu', val: evalModalState.result.breakdown.timeliness },
              ].map((m) => (
                <div key={m.label}>
                  <div className="text-sm font-bold text-slate-900 tabular-nums">{m.val}%</div>
                  <div className="text-[11px] text-slate-500">{m.label}</div>
                </div>
              ))}
            </div>

            {/* Reward Strip */}
            {evalModalState.result.passed && (
              <div className="mt-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>Reward Karier Diterima</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold text-emerald-900 tabular-nums">
                  <span>+{evalModalState.result.xpEarned} XP</span>
                  <span>+Rp {evalModalState.result.salaryEarned.toLocaleString('id-ID')}</span>
                  <span>+{evalModalState.result.reputationEarned} Reputasi</span>
                </div>
              </div>
            )}

            {/* Criteria Feedback List */}
            <div className="mt-4 space-y-2 max-h-48 overflow-y-auto pr-1">
              {evalModalState.result.criteriaResults.map((cr) => (
                <div
                  key={cr.criterionId}
                  className={`p-2.5 rounded-lg border text-xs flex items-start justify-between gap-3 ${
                    cr.passed ? 'bg-white border-emerald-200' : 'bg-red-50/40 border-red-200'
                  }`}
                >
                  <div>
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${cr.passed ? 'text-emerald-600' : 'text-red-500'}`}
                      />
                      <span>{cr.label}</span>
                    </div>
                    <p className="text-slate-600 mt-0.5">{cr.message}</p>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums">
                    {cr.pointsEarned}/{cr.maxPoints}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setEvalModalState(null)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                {evalModalState.result.passed ? 'Tutup' : 'Perbaiki di Simulator'}
              </button>
              {evalModalState.result.passed && (
                <button
                  type="button"
                  onClick={() => {
                    const groupId = evalModalState.task.triggerGroupId;
                    setEvalModalState(null);
                    onOpenWhatsAppGroup(groupId);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#008069] hover:bg-emerald-800 text-white text-xs font-semibold"
                >
                  Lihat Respons di WhatsApp Kantor
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
