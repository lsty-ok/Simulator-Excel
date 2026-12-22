import { useMemo, useState } from 'react';
import { BookOpen, CheckCircle2, Play, Sparkles } from 'lucide-react';
import { cellKey, computeWorkbook, fromA1, toA1 } from '../engine/spreadsheetEngine';
import type { AppDatabase, LessonLevel, LessonTopic, UserProgress, WorkbookState } from '../types/game';

interface AcademyViewProps {
  db: AppDatabase;
  progress: UserProgress;
  onCompleteTopic: (topic: LessonTopic, level: LessonLevel) => void;
}

export function AcademyView({ db, progress, onCompleteTopic }: AcademyViewProps) {
  const enabledLevels = db.lessons.filter((l) => l.isEnabled);
  const [selectedLevelId, setSelectedLevelId] = useState<string>(enabledLevels[0]?.id || '');
  const activeLevel = enabledLevels.find((l) => l.id === selectedLevelId) || enabledLevels[0];
  const activeTopic = activeLevel?.topics[0];

  const [sandboxCells, setSandboxCells] = useState<Record<string, string>>({});
  const [sandboxResultMsg, setSandboxResultMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const mergedCells = useMemo(() => {
    if (!activeTopic) return {};
    return {
      ...activeTopic.practiceInitialGrid,
      ...sandboxCells,
    };
  }, [activeTopic, sandboxCells]);

  // Build mini workbook for live HyperFormula evaluation
  const miniComputed = useMemo(() => {
    const cells: Record<string, { raw: string }> = {};
    for (const [addr, val] of Object.entries(mergedCells)) {
      const coords = fromA1(addr);
      if (coords) {
        cells[cellKey(coords.row, coords.col)] = { raw: val };
      }
    }
    const wb: WorkbookState = {
      activeSheetId: 'mini',
      sheets: [{ id: 'mini', name: 'Latihan', cells }],
    };
    return computeWorkbook(wb).bySheetId['mini']?.values || {};
  }, [mergedCells]);

  const handleSelectLevel = (lvlId: string) => {
    setSelectedLevelId(lvlId);
    setSandboxCells({});
    setSandboxResultMsg(null);
  };

  const handleCheckPractice = () => {
    if (!activeTopic || !activeLevel) return;
    const targetCoords = fromA1(activeTopic.practiceTargetCell);
    if (!targetCoords) return;

    const rawInput = (mergedCells[activeTopic.practiceTargetCell] || '').trim();
    const val = miniComputed[cellKey(targetCoords.row, targetCoords.col)];

    const reqKw = activeTopic.practiceRequiredFormula;
    const formulaOk = !reqKw || (rawInput.startsWith('=') && rawInput.toUpperCase().includes(reqKw.toUpperCase()));

    let valOk = false;
    if (typeof activeTopic.practiceExpectedValue === 'number') {
      valOk = typeof val === 'number' && Math.abs(val - activeTopic.practiceExpectedValue) < 0.5;
    } else {
      valOk =
        String(val ?? '').trim().toLowerCase() ===
        String(activeTopic.practiceExpectedValue).trim().toLowerCase();
    }

    if (formulaOk && valOk) {
      onCompleteTopic(activeTopic, activeLevel);
      setSandboxResultMsg({
        ok: true,
        text: `Benar! Nilai ${String(val)} terhitung dari formula ${rawInput}. XP Akademi berhasil diklaim!`,
      });
    } else if (!formulaOk && valOk) {
      setSandboxResultMsg({
        ok: false,
        text: `Hasil angka sudah benar, tetapi wajib menggunakan formula ${reqKw}.`,
      });
    } else {
      setSandboxResultMsg({
        ok: false,
        text: `Hasil belum sesuai (${String(val ?? 'kosong')}). Cek contoh sintaks di atas dan coba lagi!`,
      });
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Akademi Excel</h1>
          <p className="text-sm text-slate-600">
            Kurikulum bertahap Level 1–8 dari dasar worksheet hingga Power Query, Dynamic Arrays, dan Macro.
          </p>
        </div>
        <div className="text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-lg tabular-nums">
          Modul Selesai: {progress.completedTopicIds.length} /{' '}
          {enabledLevels.reduce((acc, l) => acc + l.topics.length, 0)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Level List */}
        <aside className="lg:col-span-4 space-y-2.5">
          {enabledLevels.map((lvl) => {
            const isSelected = lvl.id === activeLevel?.id;
            const isCompleted = lvl.topics.every((t) => progress.completedTopicIds.includes(t.id));
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => handleSelectLevel(lvl.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-emerald-50/70 border-[#107C41]'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-800">Level {lvl.levelNumber}</span>
                  <span className="tabular-nums">+{lvl.xpReward} XP</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <h2 className="text-sm font-bold text-slate-900">{lvl.title}</h2>
                  {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                </div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{lvl.subtitle}</p>
              </button>
            );
          })}
        </aside>

        {/* Right Interactive Lesson & Live Mini Sandbox */}
        {activeLevel && activeTopic && (
          <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <BookOpen className="w-4 h-4" />
                <span>
                  Level {activeLevel.levelNumber} · {activeLevel.title}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-1.5">{activeTopic.title}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{activeTopic.summary}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                <div className="text-xs font-semibold text-slate-500 mb-1.5">Pola Sintaks Formula</div>
                <code className="text-xs font-mono font-semibold text-slate-900 break-words">
                  {activeTopic.syntax}
                </code>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200">
                <div className="text-xs font-semibold text-emerald-800 mb-1.5">Contoh Penggunaan</div>
                <code className="text-xs font-mono font-bold text-emerald-950 block">
                  {activeTopic.exampleFormula}
                </code>
                <p className="text-xs text-emerald-900 mt-1">{activeTopic.exampleExplanation}</p>
              </div>
            </div>

            {/* Interactive Mini Sandbox */}
            <div className="border-t border-slate-200 pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-emerald-700" />
                    <span>Simulasi Praktik Langsung</span>
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">{activeTopic.practicePrompt}</p>
                </div>
                <button
                  type="button"
                  onClick={handleCheckPractice}
                  className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Uji Formula</span>
                </button>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100">
                      <th className="w-10 p-1.5 border border-slate-200 text-slate-500" />
                      {['A', 'B', 'C', 'D', 'E'].map((col) => (
                        <th key={col} className="p-1.5 border border-slate-200 font-semibold text-slate-600">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[0, 1, 2, 3, 4].map((r) => (
                      <tr key={r}>
                        <th className="p-1.5 border border-slate-200 bg-slate-100 font-mono text-slate-500 tabular-nums">
                          {r + 1}
                        </th>
                        {[0, 1, 2, 3, 4].map((c) => {
                          const addr = toA1(r, c);
                          const isTarget = addr === activeTopic.practiceTargetCell;
                          const raw = mergedCells[addr] ?? '';
                          const val = miniComputed[cellKey(r, c)];
                          const display = raw.startsWith('=') ? String(val ?? raw) : raw;
                          return (
                            <td
                              key={addr}
                              className={`border border-slate-200 p-0 ${
                                isTarget ? 'bg-amber-50' : 'bg-white'
                              }`}
                            >
                              {isTarget ? (
                                <input
                                  aria-label={`Sel latihan ${addr}`}
                                  type="text"
                                  value={raw}
                                  onChange={(e) =>
                                    setSandboxCells((prev) => ({ ...prev, [addr]: e.target.value }))
                                  }
                                  placeholder={`Ketik formula di ${addr}...`}
                                  className="w-full px-2 py-1.5 text-xs font-mono bg-amber-50 focus:outline-none focus:ring-2 focus:ring-[#107C41]"
                                />
                              ) : (
                                <div className="px-2 py-1.5 text-xs text-slate-800 tabular-nums truncate">
                                  {display}
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Show live computed output for target cell */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-slate-50 px-3 py-2 rounded-lg border border-slate-200">
                <span>
                  Sel Target: <strong className="font-mono text-slate-900">{activeTopic.practiceTargetCell}</strong>
                </span>
                <span className="font-mono tabular-nums">
                  Hasil Terhitung:{' '}
                  <strong className="text-emerald-800">
                    {(() => {
                      const coords = fromA1(activeTopic.practiceTargetCell);
                      if (!coords) return '-';
                      const v = miniComputed[cellKey(coords.row, coords.col)];
                      return v !== undefined && v !== null ? String(v) : '(kosong)';
                    })()}
                  </strong>
                </span>
              </div>

              {sandboxResultMsg && (
                <div
                  role="status"
                  className={`p-3 rounded-lg border text-xs font-medium ${
                    sandboxResultMsg.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  {sandboxResultMsg.text}
                </div>
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
