import { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Building2,
  ClipboardList,
  Database,
  Layers,
  LogOut,
  MessageSquare,
  MessagesSquare,
  Plus,
  Settings,
  Shield,
  Trash2,
  Trophy,
  UserCog,
  Users,
} from 'lucide-react';
import { cellKey, toA1 } from '../engine/spreadsheetEngine';
import { CAREER_TIERS } from '../engine/careerProgression';
import type {
  AppDatabase,
  DatasetDefinition,
  NPC,
  TaskDefinition,
  UserAccount,
} from '../types/game';
import { AdminTaskBuilder } from './AdminTaskBuilder';

export type AdminRoute =
  | 'dashboard'
  | 'users'
  | 'companies'
  | 'departments'
  | 'npcs'
  | 'chat_groups'
  | 'messages'
  | 'tasks'
  | 'datasets'
  | 'levels'
  | 'lessons'
  | 'rewards'
  | 'leaderboard'
  | 'reports'
  | 'settings';

interface AdminPanelProps {
  adminUser: UserAccount;
  db: AppDatabase;
  onUpdateDb: (nextDb: AppDatabase) => void;
  onResetSystemDb: () => void;
  onLogout: () => void;
}

const ADMIN_MENUS: { id: AdminRoute; label: string; icon: typeof Shield }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
  { id: 'users', label: 'Manajemen User', icon: Users },
  { id: 'companies', label: 'Manajemen Perusahaan', icon: Building2 },
  { id: 'departments', label: 'Manajemen Departemen', icon: Briefcase },
  { id: 'npcs', label: 'Manajemen NPC', icon: UserCog },
  { id: 'chat_groups', label: 'Manajemen Grup Chat', icon: MessagesSquare },
  { id: 'messages', label: 'Manajemen Percakapan', icon: MessageSquare },
  { id: 'tasks', label: 'Manajemen Tugas', icon: ClipboardList },
  { id: 'datasets', label: 'Manajemen Dataset', icon: Database },
  { id: 'levels', label: 'Manajemen Level', icon: Layers },
  { id: 'lessons', label: 'Manajemen Materi Excel', icon: BookOpen },
  { id: 'rewards', label: 'Sistem Reward', icon: Award },
  { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
  { id: 'reports', label: 'Laporan & Statistik', icon: BarChart3 },
  { id: 'settings', label: 'Pengaturan', icon: Settings },
];

export function AdminPanel({
  adminUser,
  db,
  onUpdateDb,
  onResetSystemDb,
  onLogout,
}: AdminPanelProps) {
  const [route, setRoute] = useState<AdminRoute>('dashboard');
  const [showTaskBuilder, setShowTaskBuilder] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskDefinition | null>(null);

  // Quick form states for Admin sections
  const [newNpcName, setNewNpcName] = useState('');
  const [newNpcRole, setNewNpcRole] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [newCompName, setNewCompName] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [msgGroupId, setMsgGroupId] = useState(db.chatGroups[0]?.id || 'grp_general');
  const [msgNpcId, setMsgNpcId] = useState(db.npcs[0]?.id || 'npc_andi');
  const [msgText, setMsgText] = useState('');
  const [msgAttachTaskId, setMsgAttachTaskId] = useState('');

  // Custom CSV Dataset uploader state
  const [newDsFileName, setNewDsFileName] = useState('Data_Custom_Baru.xlsx');
  const [newDsTitle, setNewDsTitle] = useState('');
  const [newDsCsv, setNewDsCsv] = useState('Produk,Kategori,Penjualan\nMouse,Elektronik,450000\nKertas A4,ATK,250000');

  const regularUsers = db.users.filter((u) => u.role === 'user');
  const totalSubmissions = Object.values(db.progressByUser).reduce(
    (acc, p) => acc + p.submissions.length,
    0
  );

  const handleSaveTask = (task: TaskDefinition) => {
    const exists = db.tasks.some((t) => t.id === task.id);
    const nextTasks = exists
      ? db.tasks.map((t) => (t.id === task.id ? task : t))
      : [...db.tasks, task];

    // Also update task statuses for all users if new task
    const nextProgress = { ...db.progressByUser };
    if (!exists) {
      for (const uid of Object.keys(nextProgress)) {
        nextProgress[uid] = {
          ...nextProgress[uid],
          taskStatuses: {
            ...nextProgress[uid].taskStatuses,
            [task.id]: 'Belum Dimulai',
          },
        };
      }
    }

    onUpdateDb({ ...db, tasks: nextTasks, progressByUser: nextProgress });
    setShowTaskBuilder(false);
    setEditingTask(null);
  };

  const handleCreateDatasetFromCsv = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDsFileName.trim() || !newDsCsv.trim()) return;
    const rows = newDsCsv
      .trim()
      .split('\n')
      .map((line) => line.split(',').map((cell) => cell.trim()));

    const cells: Record<string, { raw: string; style?: { bold?: boolean; border?: boolean } }> = {};
    rows.forEach((row, rIdx) => {
      row.forEach((val, cIdx) => {
        cells[cellKey(rIdx, cIdx)] = {
          raw: val,
          style: rIdx === 0 ? { bold: true, border: true } : { border: true },
        };
      });
    });

    const newDs: DatasetDefinition = {
      id: `ds_${Date.now()}`,
      fileName: newDsFileName.trim(),
      title: newDsTitle.trim() || newDsFileName.trim(),
      department: 'Administrasi',
      description: `Dataset buatan admin (${rows.length} baris).`,
      sheets: [{ id: `sh_${Date.now()}`, name: 'Data_Utama', cells }],
    };

    onUpdateDb({ ...db, datasets: [...db.datasets, newDs] });
    setNewDsTitle('');
  };

  const handleSendScriptedMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    const npc = db.npcs.find((n) => n.id === msgNpcId) || db.npcs[0];
    const attachedTask = db.tasks.find((t) => t.id === msgAttachTaskId);
    const attachedDs = attachedTask ? db.datasets.find((d) => d.id === attachedTask.datasetId) : null;

    const newMsg = {
      id: `msg_${Date.now()}`,
      groupId: msgGroupId,
      senderId: npc.id,
      senderName: npc.name,
      text: msgText.trim(),
      timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      attachment: attachedTask
        ? {
            type: 'task' as const,
            taskId: attachedTask.id,
            fileName: attachedDs?.fileName || `${attachedTask.title}.xlsx`,
            subtitle: `Tugas · ${attachedTask.skills.join(', ')} · +${attachedTask.xpReward} XP`,
          }
        : undefined,
    };

    const nextProgress = { ...db.progressByUser };
    for (const uid of Object.keys(nextProgress)) {
      const currUnread = nextProgress[uid].unreadGroupIds || [];
      if (!currUnread.includes(msgGroupId)) {
        nextProgress[uid] = { ...nextProgress[uid], unreadGroupIds: [...currUnread, msgGroupId] };
      }
    }

    onUpdateDb({
      ...db,
      messages: [...db.messages, newMsg],
      progressByUser: nextProgress,
    });
    setMsgText('');
  };

  return (
    <div className="min-h-screen flex bg-slate-100">
      {/* Executive Dark Admin Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-200 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
            <Shield className="w-4 h-4" />
            <span>ADMIN CONTROL PANEL</span>
          </div>
          <div className="text-sm font-bold text-white mt-1">OFFICE LIFE Simulator</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{adminUser.fullName}</div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          {ADMIN_MENUS.map((m) => {
            const Icon = m.icon;
            const active = route === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  setRoute(m.id);
                  setShowTaskBuilder(false);
                }}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors text-left ${
                  active
                    ? 'bg-emerald-700 text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{m.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Admin Panel</span>
          </button>
        </div>
      </aside>

      {/* Main Admin Content */}
      <main className="flex-1 min-w-0 overflow-y-auto">
        <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4">
          <h1 className="text-lg font-bold text-slate-900">
            {ADMIN_MENUS.find((m) => m.id === route)?.label}
          </h1>
          <div className="text-xs text-slate-500">
            PT Maju Bersama · Akses Administrator Penuh
          </div>
        </header>

        <div className="p-6 max-w-6xl mx-auto space-y-6">
          {route === 'dashboard' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Total Karyawan Terdaftar</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{regularUsers.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Tugas Aktif</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                    {db.tasks.filter((t) => t.isActive).length}
                  </div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Dataset Tersedia</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{db.datasets.length}</div>
                </div>
                <div className="bg-white border border-slate-200 rounded-xl p-5">
                  <div className="text-xs text-slate-500">Total Pengumpulan Tugas</div>
                  <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">{totalSubmissions}</div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Task Builder Cepat</h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Buat skenario pekerjaan Excel baru lengkap dengan formula wajib, dataset, dan reward tanpa menyentuh kode.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setRoute('tasks');
                    setEditingTask(null);
                    setShowTaskBuilder(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>Buka Visual Task Builder</span>
                </button>
              </div>
            </>
          )}

          {route === 'tasks' && (
            <div className="space-y-4">
              {showTaskBuilder ? (
                <AdminTaskBuilder
                  db={db}
                  editingTask={editingTask}
                  onSaveTask={handleSaveTask}
                  onCancel={() => {
                    setShowTaskBuilder(false);
                    setEditingTask(null);
                  }}
                />
              ) : (
                <>
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-slate-600">
                      Kelola tugas Excel, edit kriteria penilaian, atau buat tugas baru dengan Task Builder.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(null);
                        setShowTaskBuilder(true);
                      }}
                      className="px-4 py-2 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Buat Tugas Baru</span>
                    </button>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="p-3 font-semibold">Tugas</th>
                          <th className="p-3 font-semibold">Departemen</th>
                          <th className="p-3 font-semibold">Skill</th>
                          <th className="p-3 font-semibold text-right">Reward</th>
                          <th className="p-3 font-semibold text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {db.tasks.map((t) => (
                          <tr key={t.id}>
                            <td className="p-3 font-semibold text-slate-900">{t.title}</td>
                            <td className="p-3 text-slate-600">{t.department}</td>
                            <td className="p-3 text-slate-600">{t.skills.join(', ')}</td>
                            <td className="p-3 text-right tabular-nums text-emerald-700 font-semibold">
                              +{t.xpReward} XP
                            </td>
                            <td className="p-3 text-right space-x-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTask(t);
                                  setShowTaskBuilder(true);
                                }}
                                className="text-emerald-700 hover:underline font-semibold"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDb({
                                    ...db,
                                    tasks: db.tasks.map((item) =>
                                      item.id === t.id ? { ...item, isActive: !item.isActive } : item
                                    ),
                                  })
                                }
                                className="text-slate-600 hover:underline"
                              >
                                {t.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateDb({
                                    ...db,
                                    tasks: db.tasks.filter((item) => item.id !== t.id),
                                  })
                                }
                                className="text-red-600 hover:underline"
                              >
                                Hapus
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {route === 'users' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <tr>
                    <th className="p-3 font-semibold">Nama</th>
                    <th className="p-3 font-semibold">ID Karyawan</th>
                    <th className="p-3 font-semibold">Role</th>
                    <th className="p-3 font-semibold text-right">XP</th>
                    <th className="p-3 font-semibold text-right">Saldo Virtual</th>
                    <th className="p-3 font-semibold text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {db.users.map((u) => {
                    const p = db.progressByUser[u.id];
                    return (
                      <tr key={u.id}>
                        <td className="p-3 font-semibold text-slate-900">{u.fullName}</td>
                        <td className="p-3 font-mono text-slate-600">{u.employeeId}</td>
                        <td className="p-3 text-slate-600 uppercase">{u.role}</td>
                        <td className="p-3 text-right tabular-nums">{p ? p.xp : '-'}</td>
                        <td className="p-3 text-right tabular-nums">
                          {p ? `Rp ${p.virtualBalance.toLocaleString('id-ID')}` : '-'}
                        </td>
                        <td className="p-3 text-right">
                          {u.role === 'user' && p && (
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateDb({
                                  ...db,
                                  progressByUser: {
                                    ...db.progressByUser,
                                    [u.id]: { ...p, xp: p.xp + 100, virtualBalance: p.virtualBalance + 500000 },
                                  },
                                })
                              }
                              className="text-emerald-700 font-semibold hover:underline"
                            >
                              +Bonus 100 XP
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {route === 'companies' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCompName.trim()) return;
                  onUpdateDb({
                    ...db,
                    companies: [
                      ...db.companies,
                      {
                        id: `comp_${Date.now()}`,
                        name: newCompName.trim(),
                        industry: 'Korporasi & Layanan Bisnis',
                        location: 'Jakarta',
                        description: 'Perusahaan mitra baru simulasi.',
                      },
                    ],
                  });
                  setNewCompName('');
                }}
                className="bg-white border border-slate-200 rounded-xl p-4 flex gap-2"
              >
                <input
                  type="text"
                  value={newCompName}
                  onChange={(e) => setNewCompName(e.target.value)}
                  placeholder="Tambah perusahaan mitra baru..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                  Tambah Perusahaan
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.companies.map((c) => (
                  <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5">
                    <div className="text-sm font-bold text-slate-900">{c.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">{c.industry} · {c.location}</div>
                    <p className="text-xs text-slate-600 mt-2">{c.description}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'departments' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newDeptName.trim()) return;
                  onUpdateDb({
                    ...db,
                    departments: [
                      ...db.departments,
                      {
                        id: `dept_${Date.now()}`,
                        companyId: db.companies[0]?.id || 'comp_maju',
                        name: newDeptName.trim(),
                        headNpcId: db.npcs[0]?.id || 'npc_andi',
                        description: 'Departemen operasional baru.',
                      },
                    ],
                  });
                  setNewDeptName('');
                }}
                className="bg-white border border-slate-200 rounded-xl p-4 flex gap-2"
              >
                <input
                  type="text"
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="Nama departemen baru..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                  Tambah Departemen
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.departments.map((d) => (
                  <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{d.name}</div>
                      <p className="text-xs text-slate-600 mt-0.5">{d.description}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateDb({ ...db, departments: db.departments.filter((x) => x.id !== d.id) })}
                      aria-label={`Hapus ${d.name}`}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'npcs' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newNpcName.trim() || !newNpcRole.trim()) return;
                  const newNpc: NPC = {
                    id: `npc_${Date.now()}`,
                    name: newNpcName.trim(),
                    role: newNpcRole.trim(),
                    departmentId: db.departments[0]?.id || 'dept_admin',
                    initials: newNpcName.trim().slice(0, 2).toUpperCase(),
                    accentColor: '#0F766E',
                    personality: 'Profesional dan kolaboratif.',
                    greetingHint: 'Fokus pada keakuratan rumus Excel ya!',
                  };
                  onUpdateDb({ ...db, npcs: [...db.npcs, newNpc] });
                  setNewNpcName('');
                  setNewNpcRole('');
                }}
                className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <input
                  type="text"
                  value={newNpcName}
                  onChange={(e) => setNewNpcName(e.target.value)}
                  placeholder="Nama NPC (misal: Pak Hendra)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  value={newNpcRole}
                  onChange={(e) => setNewNpcRole(e.target.value)}
                  placeholder="Jabatan (misal: Kepala Gudang)"
                  className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold">
                  Tambah NPC Kantor
                </button>
              </form>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.npcs.map((n) => (
                  <div key={n.id} className="bg-white border border-slate-200 rounded-xl p-4">
                    <div className="text-sm font-bold text-slate-900">{n.name} · {n.role}</div>
                    <p className="text-xs text-slate-600 mt-1">{n.personality}</p>
                    <p className="text-[11px] text-emerald-700 mt-1">Hint: "{n.greetingHint}"</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'chat_groups' && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newGroupName.trim()) return;
                  onUpdateDb({
                    ...db,
                    chatGroups: [
                      ...db.chatGroups,
                      {
                        id: `grp_${Date.now()}`,
                        name: newGroupName.trim(),
                        type: 'group',
                        description: 'Grup WhatsApp koordinasi baru',
                        memberIds: ['npc_andi', 'player'],
                        initials: newGroupName.trim().slice(0, 2).toUpperCase(),
                        unreadCount: 0,
                      },
                    ],
                  });
                  setNewGroupName('');
                }}
                className="bg-white border border-slate-200 rounded-xl p-4 flex gap-2"
              >
                <input
                  type="text"
                  value={newGroupName}
                  onChange={(e) => setNewGroupName(e.target.value)}
                  placeholder="Nama grup WhatsApp baru..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#008069] text-white text-xs font-semibold">
                  Buat Grup
                </button>
              </form>
              <div className="space-y-2">
                {db.chatGroups.map((g) => (
                  <div key={g.id} className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{g.name}</div>
                      <div className="text-xs text-slate-500">{g.description} · {g.type.toUpperCase()}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'messages' && (
            <div className="space-y-4">
              <form
                onSubmit={handleSendScriptedMessage}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <h2 className="text-sm font-bold text-slate-900">Kirim Pesan Skenario / Tugas ke WhatsApp Kantor</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <select value={msgGroupId} onChange={(e) => setMsgGroupId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                    {db.chatGroups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                  <select value={msgNpcId} onChange={(e) => setMsgNpcId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                    {db.npcs.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}
                  </select>
                  <select value={msgAttachTaskId} onChange={(e) => setMsgAttachTaskId(e.target.value)} className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
                    <option value="">Tanpa Lampiran Tugas</option>
                    {db.tasks.map((t) => <option key={t.id} value={t.id}>Lampirkan: {t.title}</option>)}
                  </select>
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder="Isi pesan dari NPC..."
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <button type="submit" className="px-4 py-2 rounded-lg bg-[#008069] text-white text-xs font-semibold">
                    Kirim Pesan NPC
                  </button>
                </div>
              </form>

              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {db.messages.slice().reverse().slice(0, 15).map((m) => (
                  <div key={m.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <span className="font-bold text-slate-900">{m.senderName}</span>
                      <span className="text-slate-400 ml-2">{m.timestamp}</span>
                      <p className="text-slate-600 mt-0.5">{m.text}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdateDb({ ...db, messages: db.messages.filter((x) => x.id !== m.id) })}
                      className="text-red-600 hover:underline shrink-0"
                    >
                      Hapus
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'datasets' && (
            <div className="space-y-5">
              <form onSubmit={handleCreateDatasetFromCsv} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Unggah / Buat Dataset Excel dari CSV</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newDsFileName}
                    onChange={(e) => setNewDsFileName(e.target.value)}
                    placeholder="Nama file (contoh: Data_Baru.xlsx)"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="text"
                    value={newDsTitle}
                    onChange={(e) => setNewDsTitle(e.target.value)}
                    placeholder="Judul Dataset"
                    className="px-3 py-2 text-xs border border-slate-300 rounded-lg"
                  />
                </div>
                <textarea
                  rows={4}
                  value={newDsCsv}
                  onChange={(e) => setNewDsCsv(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                />
                <button type="submit" className="px-4 py-2 rounded-lg bg-[#107C41] text-white text-xs font-semibold">
                  Simpan Dataset ke Sistem
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {db.datasets.map((d) => {
                  const sheet0 = d.sheets[0];
                  const cellCount = Object.keys(sheet0?.cells || {}).length;
                  return (
                    <div key={d.id} className="bg-white border border-slate-200 rounded-xl p-4">
                      <div className="text-sm font-bold text-slate-900 font-mono">{d.fileName}</div>
                      <div className="text-xs text-slate-600 mt-0.5">{d.title} · {d.department}</div>
                      <div className="text-[11px] text-slate-500 mt-2 tabular-nums">
                        {d.sheets.length} sheet · {cellCount} sel terisi · Contoh A1: "{sheet0?.cells[cellKey(0, 0)]?.raw}" ({toA1(0, 0)})
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {route === 'levels' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                {db.lessons.map((lvl) => (
                  <div key={lvl.id} className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-bold text-slate-900">
                        Level {lvl.levelNumber} — {lvl.title}
                      </div>
                      <div className="text-xs text-slate-500">{lvl.subtitle} · +{lvl.xpReward} XP</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDb({
                          ...db,
                          lessons: db.lessons.map((l) =>
                            l.id === lvl.id ? { ...l, isEnabled: !l.isEnabled } : l
                          ),
                        })
                      }
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        lvl.isEnabled
                          ? 'bg-emerald-100 text-emerald-900'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {lvl.isEnabled ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </div>
                ))}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-5">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Jenjang Karier (8 Tingkatan)</h2>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  {CAREER_TIERS.map((t) => (
                    <div key={t.level} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="font-bold text-slate-900">{t.level}. {t.title}</div>
                      <div className="text-slate-500 tabular-nums mt-0.5">Min {t.minXp} XP</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {route === 'lessons' && (
            <div className="space-y-3">
              {db.lessons.map((lvl) => (
                <div key={lvl.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <div className="text-xs font-bold text-emerald-800">Level {lvl.levelNumber}: {lvl.title}</div>
                  {lvl.topics.map((top) => (
                    <div key={top.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                      <div className="text-sm font-semibold text-slate-900">{top.title}</div>
                      <div className="text-xs text-slate-600 mt-1">{top.summary}</div>
                      <div className="text-xs font-mono text-emerald-900 mt-1">{top.syntax}</div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {route === 'rewards' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Achievement &amp; Lencana</h2>
                {db.achievements.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="font-bold text-slate-900">{a.title} (+{a.xpBonus} XP)</div>
                    <div className="text-slate-600 mt-0.5">{a.description}</div>
                  </div>
                ))}
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
                <h2 className="text-sm font-bold text-slate-900">Item Koperasi &amp; Upgrade</h2>
                {db.inventoryItems.map((it) => (
                  <div key={it.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs flex justify-between">
                    <div>
                      <div className="font-bold text-slate-900">{it.name}</div>
                      <div className="text-slate-500">{it.category} · +{it.reputationBonus} Rep</div>
                    </div>
                    <div className="font-semibold tabular-nums">Rp {it.price.toLocaleString('id-ID')}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {route === 'leaderboard' && (
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <h2 className="text-sm font-bold text-slate-900 mb-3">Peringkat Seluruh Pemain Terdaftar</h2>
              <div className="space-y-2">
                {regularUsers.map((u) => {
                  const p = db.progressByUser[u.id];
                  return (
                    <div key={u.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between text-xs">
                      <span className="font-bold text-slate-900">{u.fullName} ({u.employeeId})</span>
                      <span className="font-mono font-bold text-emerald-800 tabular-nums">{p?.xp || 0} XP</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {route === 'reports' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Statistik Pengumpulan &amp; Akurasi</h2>
              {db.tasks.map((t) => {
                const subs = Object.values(db.progressByUser).flatMap((p) =>
                  p.submissions.filter((s) => s.taskId === t.id)
                );
                const avg = subs.length
                  ? Math.round(subs.reduce((a, b) => a + b.result.totalScore, 0) / subs.length)
                  : 0;
                return (
                  <div key={t.id} className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-slate-900">{t.title}</div>
                      <div className="text-slate-500">{t.department} · {subs.length} pengumpulan</div>
                    </div>
                    <div className="font-bold text-emerald-800 tabular-nums">
                      Rata-rata Skor: {subs.length ? `${avg}/100` : 'Belum ada data'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {route === 'settings' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 max-w-2xl">
              <h2 className="text-base font-bold text-slate-900">Pengaturan Sistem Simulasi</h2>
              <div>
                <label htmlFor="adm-ann" className="block text-xs font-semibold text-slate-700 mb-1">
                  Pengumuman Perusahaan (Tampil di Meja Kerja)
                </label>
                <input
                  id="adm-ann"
                  type="text"
                  value={db.appSettings.companyAnnouncement}
                  onChange={(e) =>
                    onUpdateDb({
                      ...db,
                      appSettings: { ...db.appSettings, companyAnnouncement: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={db.appSettings.allowRegistration}
                  onChange={(e) =>
                    onUpdateDb({
                      ...db,
                      appSettings: { ...db.appSettings, allowRegistration: e.target.checked },
                    })
                  }
                  className="accent-emerald-700"
                />
                <span>Izinkan pendaftaran akun karyawan baru</span>
              </label>
              <div className="pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onResetSystemDb}
                  className="px-4 py-2 rounded-lg bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 text-xs font-semibold"
                >
                  Reset Seluruh Database Sistem ke Pengaturan Awal
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
