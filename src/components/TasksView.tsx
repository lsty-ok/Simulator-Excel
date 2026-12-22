import { useState } from 'react';
import { ArrowRight, Clock, FileSpreadsheet, User } from 'lucide-react';
import type { AppDatabase, TaskStatus, UserProgress } from '../types/game';

interface TasksViewProps {
  db: AppDatabase;
  progress: UserProgress;
  onOpenTaskInExcel: (taskId: string) => void;
}

export function TasksView({ db, progress, onOpenTaskInExcel }: TasksViewProps) {
  const [filter, setFilter] = useState<'all' | TaskStatus>('all');

  const activeTasks = db.tasks.filter((t) => t.isActive);
  const filteredTasks = activeTasks.filter((t) => {
    const status = progress.taskStatuses[t.id] || 'Belum Dimulai';
    if (filter === 'all') return true;
    return status === filter;
  });

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Daftar Tugas Kantor</h1>
          <p className="text-sm text-slate-600">
            Seluruh penugasan dari Manager, Supervisor, HRD, dan tim Finance PT Maju Bersama.
          </p>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {(['all', 'Sedang Dikerjakan', 'Belum Dimulai', 'Selesai'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === f ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f === 'all' ? 'Semua Tugas' : f}
            </button>
          ))}
        </div>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-semibold text-slate-800">Tidak ada tugas dengan status ini.</p>
          <p className="text-xs text-slate-500 mt-1">Pilih filter "Semua Tugas" untuk melihat daftar lengkap.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTasks.map((task) => {
            const status = progress.taskStatuses[task.id] || 'Belum Dimulai';
            const sender = db.npcs.find((n) => n.id === task.senderNpcId);
            const dataset = db.datasets.find((d) => d.id === task.datasetId);
            const bestSub = progress.submissions
              .filter((s) => s.taskId === task.id)
              .sort((a, b) => b.result.totalScore - a.result.totalScore)[0];

            return (
              <article
                key={task.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {task.department} · {task.difficulty}
                    </span>
                    <span
                      className={`font-semibold ${
                        status === 'Selesai'
                          ? 'text-emerald-700'
                          : status === 'Sedang Dikerjakan'
                          ? 'text-amber-700'
                          : 'text-slate-500'
                      }`}
                    >
                      {status}
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900 mt-1.5">{task.title}</h2>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{task.description}</p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>Pengirim: {sender?.name || 'Manajemen'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      <span>Deadline: {task.deadlineLabel}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#107C41]" />
                      <span className="font-mono text-slate-800">{dataset?.fileName || '-'}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs space-y-0.5 tabular-nums">
                    <div className="font-semibold text-emerald-700">
                      +{task.xpReward} XP · +Rp {task.salaryReward.toLocaleString('id-ID')}
                    </div>
                    <div className="text-slate-500">
                      Skill: {task.skills.join(', ')}
                      {bestSub ? ` · Skor Terbaik: ${bestSub.result.totalScore}` : ''}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTaskInExcel(task.id)}
                    className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <span>{status === 'Selesai' ? 'Buka Ulang' : 'Mulai Kerjakan'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
