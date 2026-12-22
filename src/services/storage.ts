import { createSeedDatabase } from '../data/seedData';
import { hashPassword } from '../engine/crypto';
import type { AppDatabase, UserAccount, UserProgress } from '../types/game';

const DB_STORAGE_KEY = 'office_life_excel_sim_db_v1';
const SESSION_KEY = 'office_life_session_user_id_v1';

export function loadDatabase(): AppDatabase {
  try {
    const raw = localStorage.getItem(DB_STORAGE_KEY);
    if (!raw) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    const parsed = JSON.parse(raw) as AppDatabase;
    if (!parsed.users || !parsed.tasks || !parsed.datasets) {
      const seed = createSeedDatabase();
      saveDatabase(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedDatabase();
    return seed;
  }
}

export function saveDatabase(db: AppDatabase): void {
  try {
    localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in constrained contexts
  }
}

export function resetDatabaseToSeed(): AppDatabase {
  const seed = createSeedDatabase();
  saveDatabase(seed);
  return seed;
}

export function getSavedSessionUserId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveSessionUserId(userId: string | null): void {
  try {
    if (userId) localStorage.setItem(SESSION_KEY, userId);
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    // noop
  }
}

export function createInitialProgressForUser(userId: string): UserProgress {
  return {
    userId,
    xp: 120,
    virtualBalance: 3500000,
    reputation: 75,
    streakDays: 1,
    careerLevel: 2,
    completedTaskIds: [],
    activeTaskId: 'task_nov_sales',
    taskStatuses: {
      task_nov_sales: 'Sedang Dikerjakan',
    },
    taskWorkbooks: {},
    taskHintsUsed: {},
    completedTopicIds: [],
    unlockedAchievementIds: [],
    ownedItemIds: ['item_coffee'],
    missionProgress: {},
    claimedMissionIds: [],
    unreadGroupIds: ['grp_general', 'dm_dimas'],
    deskNotes: 'Selamat hari pertama bekerja di PT Maju Bersama!',
    activityLogs: [
      {
        id: `act_${Date.now()}`,
        timestamp: 'Hari Ini',
        title: 'Mulai Bekerja',
        detail: 'Bergabung sebagai Junior Admin di PT Maju Bersama.',
        type: 'promotion',
      },
    ],
    submissions: [],
  };
}

export async function registerUserAccount(
  db: AppDatabase,
  payload: { fullName: string; username: string; email: string; password: string }
): Promise<{ db: AppDatabase; user: UserAccount } | { error: string }> {
  const cleanUsername = payload.username.trim().toLowerCase();
  if (!cleanUsername || !payload.password || !payload.fullName.trim()) {
    return { error: 'Semua kolom wajib diisi.' };
  }
  if (db.users.some((u) => u.username.toLowerCase() === cleanUsername)) {
    return { error: 'Username sudah terdaftar.' };
  }

  const passwordHash = await hashPassword(payload.password);
  const id = `usr_${Date.now()}`;
  const empNum = String(db.users.length + 43).padStart(3, '0');
  const newUser: UserAccount = {
    id,
    username: cleanUsername,
    email: payload.email.trim() || `${cleanUsername}@majubersama.co.id`,
    passwordHash,
    role: 'user',
    fullName: payload.fullName.trim(),
    employeeId: `MB-2026-${empNum}`,
    avatarUrl: '/src/assets/images/avatar_player_1797915869681.jpg',
    companyId: 'comp_maju',
    departmentId: 'dept_admin',
    createdAt: new Date().toISOString().slice(0, 10),
  };

  const nextDb: AppDatabase = {
    ...db,
    users: [...db.users, newUser],
    progressByUser: {
      ...db.progressByUser,
      [id]: createInitialProgressForUser(id),
    },
  };
  saveDatabase(nextDb);
  return { db: nextDb, user: newUser };
}
