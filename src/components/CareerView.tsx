import { Award, CheckCircle2, Crown, Flame, Target, Trophy } from 'lucide-react';
import { CAREER_TIERS, getXpProgressToNextTier } from '../engine/careerProgression';
import type { AppDatabase, CareerTitle, DailyMission, LeaderboardEntry, UserAccount, UserProgress } from '../types/game';

interface CareerViewProps {
  user: UserAccount;
  progress: UserProgress;
  db: AppDatabase;
  onClaimMission: (mission: DailyMission) => void;
}

export function CareerView({ user, progress, db, onClaimMission }: CareerViewProps) {
  const { currentTier, nextTier, percent, remainingXp } = getXpProgressToNextTier(progress.xp);

  // Build realistic company leaderboard combining player + peer employees
  const leaderboard: LeaderboardEntry[] = [
    {
      id: user.id,
      name: user.fullName,
      employeeId: user.employeeId,
      title: currentTier.title,
      department: 'Administrasi',
      xp: progress.xp,
      reputation: progress.reputation,
      tasksCompleted: progress.completedTaskIds.length,
      isCurrentUser: true,
    },
    { id: 'peer_1', name: 'Siska Wijaya', employeeId: 'MB-2025-014', title: 'Finance Staff' as CareerTitle, department: 'Keuangan', xp: 1320, reputation: 94, tasksCompleted: 9 },
    { id: 'peer_2', name: 'Budi Santoso', employeeId: 'MB-2024-008', title: 'Data Entry Specialist' as CareerTitle, department: 'Administrasi', xp: 840, reputation: 88, tasksCompleted: 6 },
    { id: 'peer_3', name: 'Nadia Larasati', employeeId: 'MB-2026-039', title: 'Staff Administrasi' as CareerTitle, department: 'Operasional', xp: 410, reputation: 82, tasksCompleted: 3 },
    { id: 'peer_4', name: 'Bagas Prakoso', employeeId: 'MB-2026-051', title: 'Intern / Anak Magang' as CareerTitle, department: 'HRD', xp: 85, reputation: 72, tasksCompleted: 0 },
  ].sort((a, b) => b.xp - a.xp);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Karier Saya &amp; Pencapaian</h1>
          <p className="text-sm text-slate-600">
            Pantau jenjang karier dari Intern hingga Office Manager, misi harian, lencana, dan peringkat perusahaan.
          </p>
        </div>
        <div className="flex items-center gap-4 bg-white border border-slate-200 px-4 py-2.5 rounded-xl text-xs">
          <div className="flex items-center gap-1.5 font-semibold text-amber-700 tabular-nums">
            <Flame className="w-4 h-4" />
            <span>Streak {progress.streakDays} Hari</span>
          </div>
          <span className="text-slate-300">|</span>
          <div className="font-bold text-emerald-800 tabular-nums">{progress.xp} XP</div>
        </div>
      </div>

      {/* 8-Tier Career Ladder */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">Jenjang Karier PT Maju Bersama</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Posisi saat ini: <strong className="text-emerald-800">{currentTier.title}</strong> ·{' '}
              {nextTier ? `${remainingXp} XP lagi menuju ${nextTier.title} (${percent}%)` : 'Posisi Tertinggi'}
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-700 tabular-nums">
            Gaji Pokok Jabatan: Rp {currentTier.baseSalary.toLocaleString('id-ID')} / bulan
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {CAREER_TIERS.map((tier) => {
            const reached = progress.xp >= tier.minXp;
            const isCurrent = tier.level === currentTier.level;
            return (
              <div
                key={tier.level}
                className={`p-4 rounded-xl border ${
                  isCurrent
                    ? 'bg-emerald-50 border-[#107C41]'
                    : reached
                    ? 'bg-slate-50 border-slate-200'
                    : 'bg-white border-slate-200 opacity-65'
                }`}
              >
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Level {tier.level}</span>
                  <span className="font-mono tabular-nums">{tier.minXp} XP</span>
                </div>
                <div className="text-sm font-bold text-slate-900 mt-1">{tier.title}</div>
                <p className="text-xs text-slate-600 mt-1 leading-snug">{tier.description}</p>
                <div className="mt-2.5 text-[11px] font-semibold text-emerald-800 tabular-nums">
                  {isCurrent ? 'Posisi Aktif' : reached ? 'Tercapai' : `Gaji Rp ${tier.baseSalary.toLocaleString('id-ID')}`}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Daily Missions */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-emerald-700" />
            <span>Misi Harian Karyawan</span>
          </h2>
          <div className="space-y-3">
            {db.dailyMissions.map((m) => {
              const count = progress.missionProgress[m.type] || 0;
              const ready = count >= m.targetCount;
              const claimed = progress.claimedMissionIds.includes(m.id);
              return (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{m.title}</div>
                    <p className="text-xs text-slate-500 mt-0.5">{m.description}</p>
                    <div className="text-[11px] font-semibold text-emerald-700 mt-1 tabular-nums">
                      +{m.xpReward} XP · +Rp {m.cashReward.toLocaleString('id-ID')} ({Math.min(count, m.targetCount)}/{m.targetCount})
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!ready || claimed}
                    onClick={() => onClaimMission(m)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors ${
                      claimed
                        ? 'bg-slate-100 text-slate-500'
                        : ready
                        ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {claimed ? 'Diklaim' : ready ? 'Klaim' : 'Berjalan'}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Achievements */}
          <div className="pt-4 border-t border-slate-200">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
              <Award className="w-4 h-4 text-amber-600" />
              <span>Lencana &amp; Achievement</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {db.achievements.map((ach) => {
                const unlocked = progress.unlockedAchievementIds.includes(ach.id);
                return (
                  <div
                    key={ach.id}
                    className={`p-3 rounded-lg border ${
                      unlocked ? 'bg-amber-50/60 border-amber-200' : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">{ach.title}</span>
                      {unlocked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                    </div>
                    <p className="text-[11px] text-slate-600 mt-1">{ach.description}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Company Leaderboard */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-amber-600" />
            <span>Peringkat Kinerja Karyawan</span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3 font-semibold">#</th>
                  <th className="py-2.5 pr-3 font-semibold">Karyawan</th>
                  <th className="py-2.5 pr-3 font-semibold">Jabatan</th>
                  <th className="py-2.5 pr-3 font-semibold text-right">Tugas</th>
                  <th className="py-2.5 font-semibold text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leaderboard.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={row.isCurrentUser ? 'bg-emerald-50/70 font-semibold' : ''}
                  >
                    <td className="py-3 pr-3 tabular-nums">
                      {idx === 0 ? <Crown className="w-4 h-4 text-amber-500" /> : idx + 1}
                    </td>
                    <td className="py-3 pr-3 text-slate-900">
                      {row.name} {row.isCurrentUser && <span className="text-emerald-700">(Kamu)</span>}
                    </td>
                    <td className="py-3 pr-3 text-slate-600">{row.title}</td>
                    <td className="py-3 pr-3 text-right tabular-nums">{row.tasksCompleted}</td>
                    <td className="py-3 text-right font-mono font-bold text-emerald-800 tabular-nums">
                      {row.xp.toLocaleString('id-ID')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
