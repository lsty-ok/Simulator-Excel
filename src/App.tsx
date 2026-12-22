import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckSquare,
  FileSpreadsheet,
  Laptop,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { AcademyView } from './components/AcademyView';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { CareerView } from './components/CareerView';
import { DashboardView, type UserRoute } from './components/DashboardView';
import { ExcelSimulatorView } from './components/ExcelSimulatorView';
import { InventoryView } from './components/InventoryView';
import { MejaKerjaView } from './components/MejaKerjaView';
import { SettingsView } from './components/SettingsView';
import { TasksView } from './components/TasksView';
import { WhatsAppView } from './components/WhatsAppView';
import {
  checkNewAchievements,
  getCareerTierForXp,
} from './engine/careerProgression';
import { cloneWorkbook } from './engine/spreadsheetEngine';
import { evaluateTaskSubmission } from './engine/taskEvaluator';
import {
  createInitialProgressForUser,
  getSavedSessionUserId,
  loadDatabase,
  registerUserAccount,
  resetDatabaseToSeed,
  saveDatabase,
  saveSessionUserId,
} from './services/storage';
import type {
  AppDatabase,
  DailyMission,
  InventoryItem,
  LessonLevel,
  LessonTopic,
  TaskDefinition,
  TaskEvaluationResult,
  UserAccount,
  UserProgress,
  WorkbookState,
} from './types/game';

const USER_MENUS: { id: UserRoute; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'whatsapp', label: 'WhatsApp Kantor', icon: MessageSquare },
  { id: 'meja', label: 'Meja Kerja', icon: Laptop },
  { id: 'excel', label: 'Simulator Excel', icon: FileSpreadsheet },
  { id: 'tugas', label: 'Daftar Tugas', icon: CheckSquare },
  { id: 'akademi', label: 'Akademi Excel', icon: BookOpen },
  { id: 'karier', label: 'Karier Saya', icon: Award },
  { id: 'inventaris', label: 'Inventaris', icon: Package },
  { id: 'pengaturan', label: 'Pengaturan', icon: Settings },
];

export default function App() {
  const [db, setDb] = useState<AppDatabase>(() => loadDatabase());
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const seedDb = loadDatabase();
      const firstUser = seedDb.users.find((u) => u.role === 'user');
      if (firstUser) return firstUser.id;
    }
    if (params.get('autoadmin') === '1') {
      const seedDb = loadDatabase();
      const firstAdmin = seedDb.users.find((u) => u.role === 'admin');
      if (firstAdmin) return firstAdmin.id;
    }
    return getSavedSessionUserId();
  });

  const [route, setRoute] = useState<UserRoute>('dashboard');
  const [selectedGroupId, setSelectedGroupId] = useState<string>('grp_general');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ title: string; subtitle?: string } | null>(null);

  useEffect(() => {
    saveDatabase(db);
  }, [db]);

  useEffect(() => {
    saveSessionUserId(currentUserId);
  }, [currentUserId]);

  const showToast = (title: string, subtitle?: string) => {
    setToast({ title, subtitle });
    setTimeout(() => setToast(null), 4500);
  };

  const currentUser = useMemo(
    () => db.users.find((u) => u.id === currentUserId) || null,
    [db.users, currentUserId]
  );

  // Reflect state on body for clean runtime state awareness
  useEffect(() => {
    document.body.dataset.state = currentUser ? (currentUser.role === 'admin' ? 'admin' : 'playing') : 'auth';
  }, [currentUser]);

  const progress: UserProgress = useMemo(() => {
    if (!currentUser) return createInitialProgressForUser('guest');
    return db.progressByUser[currentUser.id] || createInitialProgressForUser(currentUser.id);
  }, [currentUser, db.progressByUser]);

  const activeTasks = useMemo(() => db.tasks.filter((t) => t.isActive), [db.tasks]);
  const currentTask = useMemo(
    () => activeTasks.find((t) => t.id === progress.activeTaskId) || activeTasks[0] || null,
    [activeTasks, progress.activeTaskId]
  );

  const currentDataset = useMemo(
    () => (currentTask ? db.datasets.find((d) => d.id === currentTask.datasetId) || null : null),
    [currentTask, db.datasets]
  );

  const currentWorkbook: WorkbookState = useMemo(() => {
    if (currentTask && progress.taskWorkbooks[currentTask.id]) {
      return progress.taskWorkbooks[currentTask.id];
    }
    if (currentDataset) {
      return cloneWorkbook({
        sheets: currentDataset.sheets,
        activeSheetId: currentDataset.sheets[0].id,
      });
    }
    return {
      activeSheetId: 'blank',
      sheets: [{ id: 'blank', name: 'Sheet1', cells: {} }],
    };
  }, [currentTask, currentDataset, progress.taskWorkbooks]);

  const handleLogin = (user: UserAccount) => {
    setCurrentUserId(user.id);
    setRoute('dashboard');
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    setMobileMenuOpen(false);
  };

  const handleRegister = async (payload: {
    fullName: string;
    username: string;
    email: string;
    password: string;
  }): Promise<string | null> => {
    const res = await registerUserAccount(db, payload);
    if ('error' in res) return res.error;
    setDb(res.db);
    setCurrentUserId(res.user.id);
    setRoute('dashboard');
    return null;
  };

  if (!currentUser) {
    return (
      <AuthScreen
        db={db}
        onLoginSuccess={handleLogin}
        onRegisterSuccess={handleRegister}
      />
    );
  }

  // Admin gets strictly separate Admin Panel
  if (currentUser.role === 'admin') {
    return (
      <AdminPanel
        adminUser={currentUser}
        db={db}
        onUpdateDb={(next) => setDb(next)}
        onResetSystemDb={() => {
          const fresh = resetDatabaseToSeed();
          setDb(fresh);
          showToast('Database sistem direset ke pengaturan awal.');
        }}
        onLogout={handleLogout}
      />
    );
  }

  const updateProgress = (updater: (prev: UserProgress) => UserProgress) => {
    setDb((prevDb) => {
      const curr = prevDb.progressByUser[currentUser.id] || createInitialProgressForUser(currentUser.id);
      const updated = updater(curr);
      return {
        ...prevDb,
        progressByUser: {
          ...prevDb.progressByUser,
          [currentUser.id]: updated,
        },
      };
    });
  };

  const handleOpenTaskInExcel = (taskId: string) => {
    updateProgress((prev) => ({
      ...prev,
      activeTaskId: taskId,
      taskStatuses: {
        ...prev.taskStatuses,
        [taskId]:
          prev.taskStatuses[taskId] === 'Selesai' ? 'Selesai' : 'Sedang Dikerjakan',
      },
    }));
    setRoute('excel');
    setMobileMenuOpen(false);
  };

  const handleOpenChatGroup = (groupId: string) => {
    setSelectedGroupId(groupId);
    updateProgress((prev) => ({
      ...prev,
      unreadGroupIds: prev.unreadGroupIds.filter((id) => id !== groupId),
    }));
    setRoute('whatsapp');
    setMobileMenuOpen(false);
  };

  const handleSendWhatsApp = (groupId: string, text: string) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const playerMsg = {
      id: `msg_${Date.now()}`,
      groupId,
      senderId: 'player',
      senderName: currentUser.fullName,
      text,
      timestamp: nowTime,
    };

    // Context-aware NPC reply
    const lower = text.toLowerCase();
    let replyNpc = db.npcs.find((n) => n.id === 'npc_rina')!;
    let replyText =
      'Terima kasih kabarnya! Jangan lupa cek target sel di panel kanan Simulator Excel sebelum mengirim tugas.';

    if (groupId === 'dm_dimas') {
      replyNpc = db.npcs.find((n) => n.id === 'npc_dimas') || replyNpc;
      replyText =
        'Sama-sama! Terus kumpulkan XP dari tugas harian dan Akademi Excel ya untuk promosi jabatan.';
    } else if (groupId === 'dm_andi' || lower.includes('pak andi') || lower.includes('siap pak')) {
      replyNpc = db.npcs.find((n) => n.id === 'npc_andi') || replyNpc;
      replyText =
        'Bagus, saya tunggu laporannya tepat waktu. Pastikan angka menggunakan rumus dinamis ya.';
    } else if (lower.includes('tips') || lower.includes('rumus') || lower.includes('bingung')) {
      replyNpc = db.npcs.find((n) => n.id === 'npc_rina') || replyNpc;
      replyText = currentTask
        ? `Tips untuk "${currentTask.title}": ${currentTask.hints.hint1Concept}`
        : 'Gunakan =SUM() untuk menjumlahkan dan =SUMIF() untuk kriteria per kategori!';
    }

    const npcMsg = {
      id: `msg_${Date.now() + 1}`,
      groupId,
      senderId: replyNpc.id,
      senderName: replyNpc.name,
      text: replyText,
      timestamp: nowTime,
    };

    setDb((prevDb) => {
      const curr = prevDb.progressByUser[currentUser.id] || createInitialProgressForUser(currentUser.id);
      return {
        ...prevDb,
        messages: [...prevDb.messages, playerMsg, npcMsg],
        progressByUser: {
          ...prevDb.progressByUser,
          [currentUser.id]: {
            ...curr,
            missionProgress: {
              ...curr.missionProgress,
              reply_chat: (curr.missionProgress.reply_chat || 0) + 1,
            },
          },
        },
      };
    });
  };

  const handleSubmitTask = (task: TaskDefinition, wb: WorkbookState): TaskEvaluationResult => {
    const hintsCount = progress.taskHintsUsed[task.id] || 0;
    const evalResult = evaluateTaskSubmission(task, wb, hintsCount);

    if (evalResult.passed) {
      const alreadyCompleted = progress.completedTaskIds.includes(task.id);
      const oldTier = getCareerTierForXp(progress.xp);
      const earnedXp = alreadyCompleted ? Math.round(evalResult.xpEarned * 0.2) : evalResult.xpEarned;
      const earnedSalary = alreadyCompleted ? 0 : evalResult.salaryEarned;
      const earnedRep = alreadyCompleted ? 1 : evalResult.reputationEarned;

      const nextXp = progress.xp + earnedXp * db.appSettings.globalXpMultiplier;
      const newTier = getCareerTierForXp(nextXp);
      const promoted = newTier.level > oldTier.level;

      // Unlock next task & trigger Manager follow-up WhatsApp message
      const nextTask = task.unlocksTaskId
        ? db.tasks.find((t) => t.id === task.unlocksTaskId)
        : null;
      const nextDataset = nextTask
        ? db.datasets.find((d) => d.id === nextTask.datasetId)
        : null;
      const senderNpc = db.npcs.find((n) => n.id === task.senderNpcId) || db.npcs[0];

      const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      const newMessages = !alreadyCompleted
        ? [
            {
              id: `msg_done_${Date.now()}`,
              groupId: task.triggerGroupId,
              senderId: senderNpc.id,
              senderName: senderNpc.name,
              text: `${currentUser.fullName}: ${task.completionNpcMessage}`,
              timestamp: nowTime,
              attachment: nextTask
                ? {
                    type: 'task' as const,
                    taskId: nextTask.id,
                    fileName: nextDataset?.fileName || `${nextTask.title}.xlsx`,
                    subtitle: `Tugas Terbuka · ${nextTask.skills.join(', ')} · +${nextTask.xpReward} XP`,
                  }
                : undefined,
            },
          ]
        : [];

      setDb((prevDb) => {
        const curr = prevDb.progressByUser[currentUser.id] || createInitialProgressForUser(currentUser.id);
        const nextCompleted = alreadyCompleted
          ? curr.completedTaskIds
          : [...curr.completedTaskIds, task.id];

        const draftProgress: UserProgress = {
          ...curr,
          xp: nextXp,
          virtualBalance: curr.virtualBalance + earnedSalary,
          reputation: Math.min(100, curr.reputation + earnedRep),
          careerLevel: newTier.level,
          completedTaskIds: nextCompleted,
          activeTaskId: curr.activeTaskId,
          taskStatuses: {
            ...curr.taskStatuses,
            [task.id]: 'Selesai',
            ...(nextTask && curr.taskStatuses[nextTask.id] !== 'Selesai'
              ? { [nextTask.id]: 'Sedang Dikerjakan' }
              : {}),
          },
          taskWorkbooks: {
            ...curr.taskWorkbooks,
            [task.id]: wb,
          },
          missionProgress: {
            ...curr.missionProgress,
            complete_task: (curr.missionProgress.complete_task || 0) + 1,
          },
          unreadGroupIds:
            newMessages.length > 0 && !curr.unreadGroupIds.includes(task.triggerGroupId)
              ? [...curr.unreadGroupIds, task.triggerGroupId]
              : curr.unreadGroupIds,
          submissions: [
            ...curr.submissions,
            {
              id: `sub_${Date.now()}`,
              userId: currentUser.id,
              taskId: task.id,
              submittedAt: new Date().toISOString(),
              result: evalResult,
            },
          ],
          activityLogs: [
            {
              id: `act_${Date.now()}`,
              timestamp: `Hari Ini · ${nowTime}`,
              title: promoted
                ? `Naik Jabatan menjadi ${newTier.title}!`
                : `Menyelesaikan "${task.title}"`,
              detail: `Skor ${evalResult.totalScore}/100 (Grade ${evalResult.grade}) · +${earnedXp} XP`,
              type: promoted ? 'promotion' : 'task',
            },
            ...curr.activityLogs,
          ],
        };

        const unlockedAchs = checkNewAchievements(
          draftProgress,
          prevDb.achievements,
          evalResult.totalScore
        );
        if (unlockedAchs.length > 0) {
          draftProgress.unlockedAchievementIds = [
            ...draftProgress.unlockedAchievementIds,
            ...unlockedAchs.map((a) => a.id),
          ];
          const achXp = unlockedAchs.reduce((acc, a) => acc + a.xpBonus, 0);
          draftProgress.xp += achXp;
        }

        return {
          ...prevDb,
          messages: [...prevDb.messages, ...newMessages],
          progressByUser: {
            ...prevDb.progressByUser,
            [currentUser.id]: draftProgress,
          },
        };
      });

      if (promoted) {
        showToast(
          `Selamat! Promosi Jabatan: ${newTier.title}`,
          `Gaji dan tanggung jawab barumu telah aktif di PT Maju Bersama.`
        );
      } else {
        showToast(
          `Tugas Lulus (Nilai ${evalResult.totalScore})`,
          `+${earnedXp} XP · +Rp ${earnedSalary.toLocaleString('id-ID')}`
        );
      }
    }

    return evalResult;
  };

  const handleCompleteAcademyTopic = (topic: LessonTopic, level: LessonLevel) => {
    const alreadyDone = progress.completedTopicIds.includes(topic.id);
    const xpGain = alreadyDone ? 0 : level.xpReward;
    updateProgress((prev) => {
      const nextXp = prev.xp + xpGain;
      const newTier = getCareerTierForXp(nextXp);
      const nextProg: UserProgress = {
        ...prev,
        xp: nextXp,
        careerLevel: newTier.level,
        completedTopicIds: alreadyDone ? prev.completedTopicIds : [...prev.completedTopicIds, topic.id],
        missionProgress: {
          ...prev.missionProgress,
          finish_lesson: (prev.missionProgress.finish_lesson || 0) + 1,
        },
        activityLogs: alreadyDone
          ? prev.activityLogs
          : [
              {
                id: `act_${Date.now()}`,
                timestamp: 'Baru saja',
                title: `Lulus Modul Akademi: ${topic.title}`,
                detail: `Level ${level.levelNumber} · +${xpGain} XP`,
                type: 'academy',
              },
              ...prev.activityLogs,
            ],
      };
      return nextProg;
    });
    if (!alreadyDone) {
      showToast(`Modul Akademi Selesai!`, `+${xpGain} XP ditambahkan ke profilmu.`);
    }
  };

  const handleClaimMission = (mission: DailyMission) => {
    if (progress.claimedMissionIds.includes(mission.id)) return;
    updateProgress((prev) => {
      const nextXp = prev.xp + mission.xpReward;
      return {
        ...prev,
        xp: nextXp,
        careerLevel: getCareerTierForXp(nextXp).level,
        virtualBalance: prev.virtualBalance + mission.cashReward,
        claimedMissionIds: [...prev.claimedMissionIds, mission.id],
      };
    });
    showToast(`Misi "${mission.title}" Diklaim!`, `+${mission.xpReward} XP · +Rp ${mission.cashReward.toLocaleString('id-ID')}`);
  };

  const handleBuyItem = (item: InventoryItem) => {
    if (progress.ownedItemIds.includes(item.id) || progress.virtualBalance < item.price) return;
    updateProgress((prev) => ({
      ...prev,
      virtualBalance: prev.virtualBalance - item.price,
      reputation: Math.min(100, prev.reputation + item.reputationBonus),
      ownedItemIds: [...prev.ownedItemIds, item.id],
    }));
    showToast(`Berhasil Membeli ${item.name}`, `+${item.reputationBonus} Reputasi Kantor`);
  };

  const currentTier = getCareerTierForXp(progress.xp);
  const unreadTotal = progress.unreadGroupIds.length;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-60 bg-white border-r border-slate-200 flex-col shrink-0 sticky top-0 h-screen">
        <div className="p-5 border-b border-slate-200">
          <div className="flex items-center gap-2 text-[#107C41] font-bold text-xs">
            <Briefcase className="w-4 h-4" />
            <span>PT MAJU BERSAMA</span>
          </div>
          <div className="text-base font-extrabold text-slate-900 mt-1 tracking-tight">
            OFFICE LIFE
          </div>
          <div className="text-[11px] text-slate-500">Excel Career Simulator</div>
        </div>

        <nav aria-label="Menu Utama" className="flex-1 overflow-y-auto p-3 space-y-1">
          {USER_MENUS.map((m) => {
            const Icon = m.icon;
            const active = route === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  if (m.id === 'whatsapp') {
                    handleOpenChatGroup(selectedGroupId);
                  } else {
                    setRoute(m.id);
                  }
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-[#107C41]'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#107C41]' : 'text-slate-500'}`} />
                  <span>{m.label}</span>
                </span>
                {m.id === 'whatsapp' && unreadTotal > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#008069] text-white text-[10px] font-bold tabular-nums">
                    {unreadTotal}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center gap-2.5 px-2 py-1.5">
            <Avatar
              src={currentUser.avatarUrl}
              alt={currentUser.fullName}
              initials={currentUser.fullName.slice(0, 2).toUpperCase()}
              sizeClass="w-8 h-8 text-xs"
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">{currentUser.fullName}</div>
              <div className="text-[11px] text-slate-500 truncate">{currentTier.title}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-2 px-3 rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative w-64 bg-white h-full flex flex-col z-10 shadow-xl">
            <div className="p-4 border-b border-slate-200 flex items-center justify-between">
              <span className="font-bold text-sm text-[#107C41]">OFFICE LIFE</span>
              <button
                type="button"
                aria-label="Tutup Menu"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {USER_MENUS.map((m) => {
                const Icon = m.icon;
                const active = route === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (m.id === 'whatsapp') handleOpenChatGroup(selectedGroupId);
                      else {
                        setRoute(m.id);
                        setMobileMenuOpen(false);
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold ${
                      active ? 'bg-emerald-50 text-[#107C41]' : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{m.label}</span>
                    </span>
                    {m.id === 'whatsapp' && unreadTotal > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#008069] text-white text-[10px]">
                        {unreadTotal}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-slate-200">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 px-3 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar Akun</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean 3-Zone Top Bar */}
        <header className="h-15 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Buka Menu Navigasi"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm font-bold text-slate-900 truncate">
              {USER_MENUS.find((m) => m.id === route)?.label}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            <div className="hidden sm:flex items-center gap-3 text-slate-600 tabular-nums">
              <span className="font-semibold text-emerald-800">{progress.xp} XP</span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-slate-800">
                Rp {progress.virtualBalance.toLocaleString('id-ID')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setRoute('excel')}
              className="px-3.5 py-1.5 rounded-lg bg-[#107C41] hover:bg-emerald-800 text-white text-xs font-semibold whitespace-nowrap transition-colors"
            >
              Simulator Excel
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 min-h-0 overflow-y-auto">
          {route === 'dashboard' && (
            <DashboardView
              user={currentUser}
              progress={progress}
              db={db}
              onNavigate={setRoute}
              onOpenTaskInExcel={handleOpenTaskInExcel}
              onOpenChatGroup={handleOpenChatGroup}
            />
          )}

          {route === 'whatsapp' && (
            <WhatsAppView
              user={currentUser}
              progress={progress}
              db={db}
              selectedGroupId={selectedGroupId}
              onSelectGroup={handleOpenChatGroup}
              onSendMessage={handleSendWhatsApp}
              onOpenTaskInExcel={handleOpenTaskInExcel}
            />
          )}

          {route === 'meja' && (
            <MejaKerjaView
              user={currentUser}
              progress={progress}
              db={db}
              onSaveNotes={(notes) => updateProgress((p) => ({ ...p, deskNotes: notes }))}
              onOpenTaskInExcel={handleOpenTaskInExcel}
              onNavigate={setRoute}
            />
          )}

          {route === 'excel' && (
            <ExcelSimulatorView
              task={currentTask}
              dataset={currentDataset}
              allTasks={activeTasks}
              npcs={db.npcs}
              workbook={currentWorkbook}
              hintsUnlocked={currentTask ? progress.taskHintsUsed[currentTask.id] || 0 : 0}
              onWorkbookChange={(nextWb) => {
                if (!currentTask) return;
                updateProgress((prev) => ({
                  ...prev,
                  taskWorkbooks: { ...prev.taskWorkbooks, [currentTask.id]: nextWb },
                }));
              }}
              onUnlockHint={(taskId, tier) => {
                updateProgress((prev) => ({
                  ...prev,
                  taskHintsUsed: {
                    ...prev.taskHintsUsed,
                    [taskId]: Math.max(prev.taskHintsUsed[taskId] || 0, tier),
                  },
                }));
              }}
              onSubmitTask={handleSubmitTask}
              onResetWorkbook={() => {
                if (!currentTask || !currentDataset) return;
                updateProgress((prev) => {
                  const nextWbs = { ...prev.taskWorkbooks };
                  delete nextWbs[currentTask.id];
                  return { ...prev, taskWorkbooks: nextWbs };
                });
                showToast('Dataset dikembalikan ke kondisi awal.');
              }}
              onSelectTask={handleOpenTaskInExcel}
              onOpenWhatsAppGroup={handleOpenChatGroup}
            />
          )}

          {route === 'tugas' && (
            <TasksView
              db={db}
              progress={progress}
              onOpenTaskInExcel={handleOpenTaskInExcel}
            />
          )}

          {route === 'akademi' && (
            <AcademyView
              db={db}
              progress={progress}
              onCompleteTopic={handleCompleteAcademyTopic}
            />
          )}

          {route === 'karier' && (
            <CareerView
              user={currentUser}
              progress={progress}
              db={db}
              onClaimMission={handleClaimMission}
            />
          )}

          {route === 'inventaris' && (
            <InventoryView
              db={db}
              progress={progress}
              onBuyItem={handleBuyItem}
            />
          )}

          {route === 'pengaturan' && (
            <SettingsView
              user={currentUser}
              progress={progress}
              db={db}
              onUpdateProfile={(fullName, departmentId) => {
                setDb((prevDb) => ({
                  ...prevDb,
                  users: prevDb.users.map((u) =>
                    u.id === currentUser.id ? { ...u, fullName, departmentId } : u
                  ),
                }));
              }}
              onResetAllProgress={() => {
                const fresh = resetDatabaseToSeed();
                setDb(fresh);
                showToast('Simulasi dikembalikan ke Hari Pertama!');
              }}
            />
          )}
        </main>
      </div>

      {/* Floating Celebration Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-start gap-3 max-w-sm animate-pop-in"
        >
          <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-bold">{toast.title}</div>
            {toast.subtitle && <div className="text-[11px] text-slate-300 mt-0.5">{toast.subtitle}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
