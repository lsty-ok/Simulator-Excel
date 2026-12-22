export type UserRole = 'user' | 'admin';

export type CareerTitle =
  | 'Intern / Anak Magang'
  | 'Junior Admin'
  | 'Staff Administrasi'
  | 'Data Entry Specialist'
  | 'Finance Staff'
  | 'Data Analyst'
  | 'Senior Analyst'
  | 'Office Manager';

export interface CareerTier {
  level: number;
  title: CareerTitle;
  minXp: number;
  baseSalary: number;
  department: string;
  description: string;
}

export interface Company {
  id: string;
  name: string;
  industry: string;
  location: string;
  description: string;
}

export interface Department {
  id: string;
  companyId: string;
  name: string;
  headNpcId: string;
  description: string;
}

export interface NPC {
  id: string;
  name: string;
  role: string;
  departmentId: string;
  avatarUrl?: string;
  initials: string;
  accentColor: string;
  personality: string;
  greetingHint: string;
}

export interface ChatAttachment {
  type: 'task' | 'dataset';
  taskId: string;
  fileName: string;
  subtitle: string;
}

export interface ChatMessage {
  id: string;
  groupId: string;
  senderId: string; // NPC id, 'player', or 'system'
  senderName: string;
  text: string;
  timestamp: string;
  attachment?: ChatAttachment;
  unlockConditionTaskId?: string;
}

export interface ChatGroup {
  id: string;
  name: string;
  type: 'group' | 'dm';
  description: string;
  memberIds: string[];
  avatarUrl?: string;
  initials: string;
  unreadCount: number;
}

export type CellNumberFormat = 'general' | 'currency' | 'number' | 'percent' | 'date';

export interface CellStyle {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: 'left' | 'center' | 'right';
  bgColor?: string;
  textColor?: string;
  border?: boolean;
  numberFormat?: CellNumberFormat;
}

export interface CellData {
  raw: string; // User input (either literal or starts with '=')
  style?: CellStyle;
}

export interface MergeRange {
  startRow: number;
  startCol: number;
  endRow: number;
  endCol: number;
}

export interface SheetData {
  id: string;
  name: string;
  cells: Record<string, CellData>; // Key: "R:C" (0-indexed row:col)
  colWidths?: Record<number, number>;
  merges?: MergeRange[];
  sortState?: { col: number; direction: 'asc' | 'desc' } | null;
  filterActive?: boolean;
}

export interface WorkbookState {
  sheets: SheetData[];
  activeSheetId: string;
}

export interface DatasetDefinition {
  id: string;
  fileName: string;
  title: string;
  department: string;
  description: string;
  sheets: SheetData[];
}

export type TaskDifficulty = 'Pemula' | 'Menengah' | 'Mahir' | 'Profesional';
export type TaskStatus = 'Belum Dimulai' | 'Sedang Dikerjakan' | 'Selesai' | 'Terlambat';

export interface EvaluationCriterion {
  id: string;
  label: string;
  sheetName: string;
  cellAddress: string; // e.g., "C4"
  expectedType: 'number' | 'text' | 'nonEmpty';
  expectedValue?: number | string;
  tolerance?: number;
  requiredFormulaKeywords?: string[]; // e.g., ["SUMIF"]
  requireFormatted?: boolean;
  points: number;
}

export interface TaskHints {
  hint1Concept: string;
  hint2Steps: string[];
  hint3FormulaExample: string;
}

export interface TaskDefinition {
  id: string;
  order: number;
  title: string;
  description: string;
  department: string;
  difficulty: TaskDifficulty;
  senderNpcId: string;
  triggerGroupId: string;
  deadlineLabel: string;
  datasetId: string;
  skills: string[];
  instructions: string[];
  hints: TaskHints;
  criteria: EvaluationCriterion[];
  xpReward: number;
  salaryReward: number;
  reputationReward: number;
  unlocksTaskId?: string;
  completionNpcMessage: string;
  isActive: boolean;
}

export interface CriterionCheckResult {
  criterionId: string;
  label: string;
  cellAddress: string;
  passed: boolean;
  formulaOk: boolean;
  valueOk: boolean;
  actualFormula: string;
  actualValue: string | number | boolean | null;
  message: string;
  pointsEarned: number;
  maxPoints: number;
}

export interface TaskEvaluationResult {
  passed: boolean;
  totalScore: number; // 0..100
  grade: 'S' | 'A' | 'B' | 'C';
  breakdown: {
    accuracy: number;
    completeness: number;
    efficiency: number;
    tidiness: number;
    timeliness: number;
  };
  criteriaResults: CriterionCheckResult[];
  xpEarned: number;
  salaryEarned: number;
  reputationEarned: number;
  feedbackSummary: string;
}

export interface TaskSubmission {
  id: string;
  userId: string;
  taskId: string;
  submittedAt: string;
  result: TaskEvaluationResult;
}

export interface LessonTopic {
  id: string;
  title: string;
  summary: string;
  syntax: string;
  exampleFormula: string;
  exampleExplanation: string;
  practicePrompt: string;
  practiceInitialGrid: Record<string, string>;
  practiceTargetCell: string;
  practiceExpectedValue: number | string;
  practiceRequiredFormula?: string;
}

export interface LessonLevel {
  id: string;
  levelNumber: number;
  title: string;
  subtitle: string;
  isEnabled: boolean;
  xpReward: number;
  topics: LessonTopic[];
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  iconName: string;
  xpBonus: number;
  conditionType: 'tasks_completed' | 'perfect_score' | 'xp_reached' | 'lessons_completed' | 'streak';
  threshold: number;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  targetCount: number;
  xpReward: number;
  cashReward: number;
  type: 'complete_task' | 'use_formula' | 'finish_lesson' | 'reply_chat';
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'Peralatan Kantor' | 'Upgrade Meja' | 'Sertifikat' | 'Lifestyle';
  description: string;
  price: number;
  reputationBonus: number;
  iconName: string;
}

export interface ActivityLog {
  id: string;
  timestamp: string;
  title: string;
  detail: string;
  type: 'task' | 'salary' | 'promotion' | 'academy' | 'chat';
}

export interface UserAccount {
  id: string;
  username: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  fullName: string;
  employeeId: string;
  avatarUrl: string;
  companyId: string;
  departmentId: string;
  createdAt: string;
}

export interface UserProgress {
  userId: string;
  xp: number;
  virtualBalance: number;
  reputation: number; // 0..100
  streakDays: number;
  careerLevel: number; // 1..8
  completedTaskIds: string[];
  activeTaskId: string | null;
  taskStatuses: Record<string, TaskStatus>;
  taskWorkbooks: Record<string, WorkbookState>;
  taskHintsUsed: Record<string, number>; // taskId -> max tier unlocked (0..3)
  completedTopicIds: string[];
  unlockedAchievementIds: string[];
  ownedItemIds: string[];
  missionProgress: Record<string, number>;
  claimedMissionIds: string[];
  unreadGroupIds: string[];
  deskNotes: string;
  activityLogs: ActivityLog[];
  submissions: TaskSubmission[];
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  employeeId: string;
  title: CareerTitle;
  department: string;
  xp: number;
  reputation: number;
  tasksCompleted: number;
  isCurrentUser?: boolean;
}

export interface AppDatabase {
  users: UserAccount[];
  companies: Company[];
  departments: Department[];
  npcs: NPC[];
  chatGroups: ChatGroup[];
  messages: ChatMessage[];
  datasets: DatasetDefinition[];
  tasks: TaskDefinition[];
  lessons: LessonLevel[];
  achievements: Achievement[];
  dailyMissions: DailyMission[];
  inventoryItems: InventoryItem[];
  progressByUser: Record<string, UserProgress>;
  appSettings: {
    allowRegistration: boolean;
    globalXpMultiplier: number;
    companyAnnouncement: string;
  };
}
