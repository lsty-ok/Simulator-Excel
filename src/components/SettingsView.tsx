import { useState } from 'react';
import { Download, RotateCcw, Save } from 'lucide-react';
import type { AppDatabase, UserAccount, UserProgress } from '../types/game';

interface SettingsViewProps {
  user: UserAccount;
  progress: UserProgress;
  db: AppDatabase;
  onUpdateProfile: (fullName: string, departmentId: string) => void;
  onResetAllProgress: () => void;
}

export function SettingsView({
  user,
  progress,
  db,
  onUpdateProfile,
  onResetAllProgress,
}: SettingsViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [departmentId, setDepartmentId] = useState(user.departmentId);
  const [saved, setSaved] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) return;
    onUpdateProfile(fullName.trim(), departmentId);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleExportBackup = () => {
    const payload = { exportedAt: new Date().toISOString(), user, progress };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `office-life-progress-${user.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Pengaturan Akun &amp; Simulasi</h1>
        <p className="text-sm text-slate-600">Kelola profil karyawan dan cadangkan progres simulasi kariermu.</p>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-slate-900 mb-4">Profil Karyawan</h2>
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-fullname" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap
              </label>
              <input
                id="set-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </div>
            <div>
              <label htmlFor="set-dept" className="block text-xs font-semibold text-slate-700 mb-1.5">
                Departemen
              </label>
              <select
                id="set-dept"
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                {db.departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Simpan Perubahan</span>
            </button>
            {saved && <span className="text-xs font-semibold text-emerald-700">Profil diperbarui!</span>}
          </div>
        </form>
      </section>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Cadangan Data &amp; Reset</h2>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="px-4 py-2 rounded-lg border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Progres (.JSON)</span>
          </button>
          <button
            type="button"
            onClick={onResetAllProgress}
            className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Reset Semua Simulasi ke Hari Pertama</span>
          </button>
        </div>
      </section>
    </div>
  );
}
