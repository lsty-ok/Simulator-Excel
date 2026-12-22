import {
  ArrowRight,
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  MessageSquare,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { getXpProgressToNextTier } from '../engine/careerProgression';
import type {
  AppDatabase,
  UserAccount,
  UserProgress,
} from '../types/game';
import { Avatar } from './Avatar';

export type UserRoute =
  | 'dashboard'
  | 'whatsapp'
  | 'meja'
  | 'excel'
  | 'tugas'
  | 'akademi'
  | 'karier'
  | 'inventaris'
  | 'pengaturan';

interface DashboardViewProps {
  user: UserAccount;
  progress: UserProgress;
  db: AppDatabase;
  onNavigate: (route: UserRoute) => void;
  onOpenTaskInExcel: (taskId: string) => void;
  onOpenChatGroup: (groupId: string) => void;
}

export function DashboardView({
  user,
  progress,
  db,
  onNavigate,
  onOpenTaskInExcel,
  onOpenChatGroup,
}: DashboardViewProps) {
  const { currentTier, nextTier, percent, remainingXp } = getXpProgressToNextTier(progress.xp);
  const company = db.companies.find((c) => c.id === user.companyId) || db.companies[0];
  const dept = db.departments.find((d) => d.id === user.departmentId);

  const activeTask =
    db.tasks.find((t) => t.id === progress.activeTaskId) ||
    db.tasks.find((t) => progress.taskStatuses[t.id] !== 'Selesai') ||
    db.tasks[0];

  const unreadGroups = db.chatGroups.filter((g) => progress.unreadGroupIds.includes(g.id));

  const weekSchedule = [
    { day: 'Sen', focus: 'Rekap Penjualan Nov', status: progress.completedTaskIds.includes('task_nov_sales') ? 'Selesai' : 'Aktif' },
    { day: 'Sel', focus: 'Audit Absensi HRD', status: progress.completedTaskIds.includes('task_hr_attendance') ? 'Selesai' : 'Terjadwal' },
    { day: 'Rab', focus: 'Pembersihan Database', status: progress.completedTaskIds.includes('task_clean_db') ? 'Selesai' : 'Terjadwal' },
    { day: 'Kam', focus: 'Penggajian Finance', status: progress.completedTaskIds.includes('task_payroll_vlookup') ? 'Selesai' : 'Terjadwal' },
    { day: 'Jum', focus: 'Evaluasi Mingguan', status: 'Rapat 16:00' },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Greeting & Profile Header */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar
            src={user.avatarUrl}
            alt={user.fullName}
            initials={user.fullName.slice(0, 2).toUpperCase()}
            sizeClass="w-16 h-16 text-lg"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span>{company?.name || 'PT Maju Bersama'}</span>
              <span aria-hidden="true">·</span>
              <span>{dept?.name || currentTier.department}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{user.employeeId}</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 mt-1">
              Selamat bekerja, {user.fullName}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Jabatan saat ini: <span className="font-semibold text-emerald-800">{currentTier.title}</span> (Level {currentTier.level})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('whatsapp')}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <MessageSquare className="w-4 h-4 text-[#008069]" />
            <span>WhatsApp Kantor ({unreadGroups.length})</span>
          </button>
          {activeTask && (
            <button
              type="button"
              onClick={() => onOpenTaskInExcel(activeTask.id)}
              className="px-4 py-2.5 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Buka Simulator Excel</span>
            </button>
          )}
        </div>
      </section>

      {/* Primary KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Saldo Gaji Virtual</span>
            <Wallet className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            Rp {progress.virtualBalance.toLocaleString('id-ID')}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Gaji pokok + bonus penyelesaian tugas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pengalaman (XP)</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {progress.xp.toLocaleString('id-ID')} XP
          </div>
          <div className="mt-2 w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div
              className="bg-emerald-600 h-full rounded-full transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            {nextTier ? `${remainingXp} XP lagi menuju ${nextTier.title}` : 'Level puncak tercapai'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Reputasi Pekerjaan</span>
            <Award className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {progress.reputation} / 100
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {progress.reputation >= 85 ? 'Sangat dipercaya atasan' : 'Kinerja stabil & baik'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tugas Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {progress.completedTaskIds.length} / {db.tasks.filter((t) => t.isActive).length}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Streak kerja: {progress.streakDays} hari aktif
          </p>
        </div>
      </section>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left 7 Cols: Active Task + Weekly Work Calendar */}
        <div className="lg:col-span-7 space-y-6">
          {activeTask && (
            <section className="bg-white border border-slate-200 rounded-xl p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="text-xs font-medium text-slate-500">
                  Tugas Aktif · {activeTask.department} · {activeTask.difficulty}
                </div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{activeTask.deadlineLabel}</span>
                </div>
              </div>
              <h2 className="text-xl font-bold text-slate-900 mt-2">{activeTask.title}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{activeTask.description}</p>

              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs text-slate-600 space-y-1">
                  <div>
                    Keterampilan: <span className="font-semibold text-slate-900">{activeTask.skills.join(', ')}</span>
                  </div>
                  <div className="tabular-nums">
                    Reward: <span className="font-semibold text-emerald-700">+{activeTask.xpReward} XP</span> ·{' '}
                    <span className="font-semibold text-emerald-700">
                      +Rp {activeTask.salaryReward.toLocaleString('id-ID')}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenTaskInExcel(activeTask.id)}
                  className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
                >
                  <span>Kerjakan Tugas</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </section>
          )}

          {/* Kalender Pekerjaan Mingguan */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-emerald-700" />
                <span>Kalender Pekerjaan Mingguan</span>
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('tugas')}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Lihat Semua Tugas
              </button>
            </div>
            <div className="grid grid-cols-5 gap-2.5">
              {weekSchedule.map((item) => (
                <div
                  key={item.day}
                  className={`p-3 rounded-lg border text-left ${
                    item.status === 'Selesai'
                      ? 'bg-emerald-50/70 border-emerald-200'
                      : item.status === 'Aktif'
                      ? 'bg-amber-50/60 border-amber-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{item.day}</div>
                  <div className="text-xs text-slate-700 mt-1 font-medium leading-snug">{item.focus}</div>
                  <div className="text-[11px] text-slate-500 mt-2">{item.status}</div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right 5 Cols: New Messages + Recent Activity */}
        <div className="lg:col-span-5 space-y-6">
          {/* Notifikasi Pesan Baru */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-900">Pesan Kantor Terbaru</h2>
              <button
                type="button"
                onClick={() => onNavigate('whatsapp')}
                className="text-xs font-semibold text-[#008069] hover:underline"
              >
                Buka WhatsApp
              </button>
            </div>
            <div className="divide-y divide-slate-100">
              {db.chatGroups.slice(0, 4).map((grp) => {
                const grpMsgs = db.messages.filter((m) => m.groupId === grp.id);
                const lastMsg = grpMsgs[grpMsgs.length - 1];
                const isUnread = progress.unreadGroupIds.includes(grp.id);
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => onOpenChatGroup(grp.id)}
                    className="w-full py-3 flex items-start gap-3 text-left hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors"
                  >
                    <Avatar
                      src={grp.avatarUrl}
                      alt={grp.name}
                      initials={grp.initials}
                      accentColor="#008069"
                      sizeClass="w-9 h-9 text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">{grp.name}</span>
                        <span className="text-[11px] text-slate-400 font-mono shrink-0">
                          {lastMsg?.timestamp || ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5">
                        {lastMsg ? `${lastMsg.senderName}: ${lastMsg.text}` : grp.description}
                      </p>
                    </div>
                    {isUnread && (
                      <span className="text-[11px] font-bold text-[#008069] shrink-0 mt-1">Baru</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Aktivitas Terakhir */}
          <section className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-slate-900 mb-3">Aktivitas Terakhir</h2>
            <div className="space-y-3">
              {progress.activityLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>{log.timestamp}</span>
                  </div>
                  <div className="text-sm font-semibold text-slate-900 mt-0.5">{log.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5">{log.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
