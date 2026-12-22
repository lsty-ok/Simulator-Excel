import { useState } from 'react';
import { Briefcase, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { verifyPassword } from '../engine/crypto';
import type { AppDatabase, UserAccount } from '../types/game';

interface AuthScreenProps {
  db: AppDatabase;
  onLoginSuccess: (user: UserAccount) => void;
  onRegisterSuccess: (
    payload: { fullName: string; username: string; email: string; password: string }
  ) => Promise<string | null>;
}

export function AuthScreen({ db, onLoginSuccess, onRegisterSuccess }: AuthScreenProps) {
  const [portalMode, setPortalMode] = useState<'user' | 'admin'>('user');
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('Masukkan username dan kata sandi terlebih dahulu.');
      return;
    }
    setLoading(true);
    try {
      const targetUser = db.users.find(
        (u) =>
          (u.username.toLowerCase() === username.trim().toLowerCase() ||
            u.email.toLowerCase() === username.trim().toLowerCase()) &&
          u.role === portalMode
      );
      if (!targetUser) {
        setError(
          portalMode === 'admin'
            ? 'Akun administrator tidak ditemukan.'
            : 'Akun karyawan tidak ditemukan.'
        );
        return;
      }
      const valid = await verifyPassword(password, targetUser.passwordHash);
      if (!valid) {
        setError('Kata sandi tidak sesuai.');
        return;
      }
      onLoginSuccess(targetUser);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim() || !username.trim() || !password) {
      setError('Nama lengkap, username, dan kata sandi wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      const err = await onRegisterSuccess({ fullName, username, email, password });
      if (err) setError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (role: 'user' | 'admin') => {
    const found = db.users.find((u) => u.role === role);
    if (found) onLoginSuccess(found);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl w-full mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 shadow-sm">
        {/* Left Brand & Context Stage */}
        <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center gap-2.5 text-emerald-400 font-semibold text-sm">
              <Briefcase className="w-5 h-5" />
              <span>PT MAJU BERSAMA</span>
            </div>
            <h1 className="mt-5 text-3xl sm:text-4xl font-bold tracking-tight leading-tight text-balance">
              OFFICE LIFE — Excel Career Simulator
            </h1>
            <p className="mt-3 text-slate-300 text-base leading-relaxed">
              Belajar Excel. Rasakan Dunia Kerja. Bangun Kariermu.
            </p>
          </div>

          <div className="relative z-10 mt-8 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-800">
            <img
              src="/src/assets/images/office_desk_workspace_1797915870917.jpg"
              alt="Suasana meja kerja kantor PT Maju Bersama"
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover"
            />
            <div className="p-4 text-sm text-slate-200 space-y-1">
              <p className="font-semibold text-white">Simulasi Hari Kerja Nyata</p>
              <p className="text-slate-300 text-xs leading-relaxed">
                Terima arahan langsung dari Pak Andi &amp; Bu Rina di WhatsApp Kantor, olah ratusan
                baris data di Simulator Excel ber-engine formula asli, dan raih promosi karier hingga
                Office Manager.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
            <span>8 Jenjang Karier · Kurikulum Level 1–8</span>
            <span>Bahasa Indonesia</span>
          </div>
        </div>

        {/* Right Login / Register Form */}
        <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center">
          {/* Portal Switcher: Karyawan vs Admin */}
          <div className="flex p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setPortalMode('user');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                portalMode === 'user'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <UserCheck className="w-4 h-4 text-emerald-700" />
              <span>Portal Karyawan</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPortalMode('admin');
                setAuthTab('login');
                setError(null);
              }}
              className={`flex-1 py-2 px-3 text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap ${
                portalMode === 'admin'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className="w-4 h-4 text-slate-700" />
              <span>Login Admin</span>
            </button>
          </div>

          {portalMode === 'user' && (
            <div className="flex items-center gap-6 border-b border-slate-200 mb-6">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login');
                  setError(null);
                }}
                className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                  authTab === 'login'
                    ? 'border-emerald-700 text-emerald-800'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Masuk Akun
              </button>
              {db.appSettings.allowRegistration && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('register');
                    setError(null);
                  }}
                  className={`pb-2.5 text-sm font-semibold border-b-2 transition-colors ${
                    authTab === 'register'
                      ? 'border-emerald-700 text-emerald-800'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Daftar Karyawan Baru
                </button>
              )}
            </div>
          )}

          {portalMode === 'admin' && (
            <div className="mb-5 p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <Lock className="w-4 h-4 text-slate-700 mt-0.5 shrink-0" />
              <div className="text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-900">Akses Khusus Administrator</p>
                <p>Kelola perusahaan, NPC, skenario WhatsApp, dataset Excel, Task Builder, dan level pembelajaran.</p>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700"
            >
              {error}
            </div>
          )}

          {authTab === 'login' || portalMode === 'admin' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="auth-username" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Username atau Email Kantor
                </label>
                <input
                  id="auth-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={portalMode === 'admin' ? 'admin' : 'nadia'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="auth-password" className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Kata Sandi
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={portalMode === 'admin' ? 'admin123' : 'nadia123'}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors disabled:opacity-60"
              >
                {loading
                  ? 'Memverifikasi...'
                  : portalMode === 'admin'
                  ? 'Masuk ke Admin Panel'
                  : 'Masuk ke Ruang Kerja'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label htmlFor="reg-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <input
                  id="reg-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Nadia Kusuma"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="reg-username" className="block text-xs font-semibold text-slate-700 mb-1">
                  Username
                </label>
                <input
                  id="reg-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="nadiakusuma"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-xs font-semibold text-slate-700 mb-1">
                  Email (Opsional)
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nadia@majubersama.co.id"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <div>
                <label htmlFor="reg-password" className="block text-xs font-semibold text-slate-700 mb-1">
                  Kata Sandi
                </label>
                <input
                  id="reg-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 4 karakter"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors"
              >
                Daftar &amp; Mulai Hari Pertama
              </button>
            </form>
          )}

          {/* Quick Demo Access */}
          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-500 mb-2.5">
              Akses Cepat Simulasi (Akun Demo Tersedia):
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => handleQuickDemo('user')}
                className="py-2 px-3 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold transition-colors text-left"
              >
                Masuk Demo Karyawan (Nadia)
              </button>
              <button
                type="button"
                onClick={() => handleQuickDemo('admin')}
                className="py-2 px-3 rounded-lg border border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold transition-colors text-left"
              >
                Masuk Demo Admin Panel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
