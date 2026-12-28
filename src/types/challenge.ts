export type ActivityType = 'bici' | 'caminata' | 'correr' | 'cinta';

export type ChallengeMetric = 'km' | 'kcal';

export type NavTab =
  | 'dashboard'
  | 'calories'
  | 'challenges'
  | 'milestones'
  | 'history'
  | 'gear'
  | 'settings';

export interface ActivityRecord {
  id: string;
  /** YYYY-MM-DD in local calendar time */
  date: string;
  type: ActivityType;
  /** Distance in kilometers (0 allowed when logging a calories-only session) */
  distanceKm: number;
  /** Optional energy expenditure in kilocalories (kcal) */
  calories?: number;
  notes?: string;
  createdAt: number;
}

export interface ChallengeConfig {
  id: string;
  title: string;
  /** Measurement unit for the challenge goal */
  metric: ChallengeMetric;
  targetKm: number;
  year: number;
  /** Inclusive start date YYYY-MM-DD */
  startDate: string;
  /** Inclusive end date YYYY-MM-DD */
  endDate: string;
  /**
   * Optional overrides keyed by "YYYY-MM" (or legacy numeric index "0".."11").
   */
  monthlyTargets?: Partial<Record<string, number>>;
  /**
   * When true (default), remaining monthly targets recalculate automatically
   * as progress is logged or months close.
   */
  dynamicMonthlyTargets?: boolean;
}

export interface AppDataState {
  version: number;
  activeChallengeId: string;
  challenges: ChallengeConfig[];
  /** Active challenge alias kept in sync for clarity in exports/helpers */
  challenge: ChallengeConfig;
  activities: ActivityRecord[];
}

export interface SportMeta {
  id: ActivityType;
  label: string;
  color: string;
  softBg: string;
  softBorder: string;
  textClass: string;
}

export const ACTIVITY_TYPES: ActivityType[] = ['bici', 'caminata', 'correr', 'cinta'];

export const CALORIE_ACCENT = '#FBBF24';

export const SPORT_META: Record<ActivityType, SportMeta> = {
  bici: {
    id: 'bici',
    label: 'Bici',
    color: '#38BDF8',
    softBg: 'bg-sky-400/10',
    softBorder: 'border-sky-400/30',
    textClass: 'text-sky-300',
  },
  caminata: {
    id: 'caminata',
    label: 'Caminata',
    color: '#34D399',
    softBg: 'bg-emerald-400/10',
    softBorder: 'border-emerald-400/30',
    textClass: 'text-emerald-300',
  },
  correr: {
    id: 'correr',
    label: 'Correr',
    color: '#FB923C',
    softBg: 'bg-orange-400/10',
    softBorder: 'border-orange-400/30',
    textClass: 'text-orange-300',
  },
  cinta: {
    id: 'cinta',
    label: 'Cinta',
    color: '#A78BFA',
    softBg: 'bg-violet-400/10',
    softBorder: 'border-violet-400/30',
    textClass: 'text-violet-300',
  },
};

export const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

export const MONTH_SHORT_NAMES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

export const DEFAULT_CHALLENGE_ID = 'reto_default_2027';

export const DEFAULT_CHALLENGE: ChallengeConfig = {
  id: DEFAULT_CHALLENGE_ID,
  title: 'Reto 2027 (desde 27 dic 2026)',
  metric: 'km',
  targetKm: 2027.4,
  year: 2027,
  startDate: '2026-12-27',
  endDate: '2027-12-31',
  monthlyTargets: {},
  dynamicMonthlyTargets: true,
};

export const DEFAULT_APP_STATE: AppDataState = {
  version: 2,
  activeChallengeId: DEFAULT_CHALLENGE_ID,
  challenges: [DEFAULT_CHALLENGE],
  challenge: DEFAULT_CHALLENGE,
  activities: [],
};
