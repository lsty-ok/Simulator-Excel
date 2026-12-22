import type { Achievement, CareerTier, UserProgress } from '../types/game';

export const CAREER_TIERS: CareerTier[] = [
  {
    level: 1,
    title: 'Intern / Anak Magang',
    minXp: 0,
    baseSalary: 1500000,
    department: 'Umum & Administrasi',
    description: 'Mengenal lingkungan kerja kantor, worksheet Excel, dan input data dasar.',
  },
  {
    level: 2,
    title: 'Junior Admin',
    minXp: 100,
    baseSalary: 3500000,
    department: 'Administrasi',
    description: 'Mengolah rekap transaksi harian, SUM, SUMIF, dan merapikan laporan kantor.',
  },
  {
    level: 3,
    title: 'Staff Administrasi',
    minXp: 350,
    baseSalary: 5000000,
    department: 'Administrasi & HR',
    description: 'Mengelola rekap absensi, logika IF/COUNTIF, dan validasi operasional.',
  },
  {
    level: 4,
    title: 'Data Entry Specialist',
    minXp: 700,
    baseSalary: 6200000,
    department: 'Operasional Data',
    description: 'Pembersihan database pelanggan massal dengan TRIM, LEFT, MID, RIGHT.',
  },
  {
    level: 5,
    title: 'Finance Staff',
    minXp: 1150,
    baseSalary: 7800000,
    department: 'Keuangan & Pajak',
    description: 'Menyusun penggajian dan laporan kas dengan VLOOKUP, XLOOKUP, dan ROUND.',
  },
  {
    level: 6,
    title: 'Data Analyst',
    minXp: 1700,
    baseSalary: 9500000,
    department: 'Business Intelligence',
    description: 'Analisis kinerja penjualan Q4, tren kategori, dan ringkasan eksekutif.',
  },
  {
    level: 7,
    title: 'Senior Analyst',
    minXp: 2400,
    baseSalary: 12500000,
    department: 'Strategi & Analitik',
    description: 'Merancang dashboard KPI, otomatisasi laporan kompleks, dan audit data.',
  },
  {
    level: 8,
    title: 'Office Manager',
    minXp: 3200,
    baseSalary: 16500000,
    department: 'Manajemen Eksekutif',
    description: 'Memimpin tim lintas departemen dengan penguasaan Excel tingkat lanjut.',
  },
];

export function getCareerTierForXp(xp: number): CareerTier {
  let current = CAREER_TIERS[0];
  for (const tier of CAREER_TIERS) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  return current;
}

export function getNextCareerTier(currentLevel: number): CareerTier | null {
  return CAREER_TIERS.find((t) => t.level === currentLevel + 1) ?? null;
}

export function getXpProgressToNextTier(xp: number): {
  currentTier: CareerTier;
  nextTier: CareerTier | null;
  percent: number;
  remainingXp: number;
} {
  const currentTier = getCareerTierForXp(xp);
  const nextTier = getNextCareerTier(currentTier.level);
  if (!nextTier) {
    return { currentTier, nextTier: null, percent: 100, remainingXp: 0 };
  }
  const span = Math.max(1, nextTier.minXp - currentTier.minXp);
  const gained = Math.max(0, xp - currentTier.minXp);
  const percent = Math.min(100, Math.round((gained / span) * 100));
  return {
    currentTier,
    nextTier,
    percent,
    remainingXp: Math.max(0, nextTier.minXp - xp),
  };
}

export function checkNewAchievements(
  progress: UserProgress,
  allAchievements: Achievement[],
  latestScore = 0
): Achievement[] {
  const newlyUnlocked: Achievement[] = [];
  for (const ach of allAchievements) {
    if (progress.unlockedAchievementIds.includes(ach.id)) continue;
    let unlocked = false;
    switch (ach.conditionType) {
      case 'tasks_completed':
        unlocked = progress.completedTaskIds.length >= ach.threshold;
        break;
      case 'perfect_score':
        unlocked = latestScore >= ach.threshold;
        break;
      case 'xp_reached':
        unlocked = progress.xp >= ach.threshold;
        break;
      case 'lessons_completed':
        unlocked = progress.completedTopicIds.length >= ach.threshold;
        break;
      case 'streak':
        unlocked = progress.streakDays >= ach.threshold;
        break;
    }
    if (unlocked) newlyUnlocked.push(ach);
  }
  return newlyUnlocked;
}
