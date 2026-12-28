import {
  ACTIVITY_TYPES,
  type ActivityRecord,
  type ActivityType,
  type ChallengeConfig,
  type ChallengeMetric,
  MONTH_NAMES,
  MONTH_SHORT_NAMES,
} from '../types/challenge';

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function getDaysInYear(year: number): number {
  return isLeapYear(year) ? 366 : 365;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(dateStr: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1; // 0-indexed
  const day = Number(match[3]);
  if (month < 0 || month > 11 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function dateToUTC(dateStr: string): number {
  const parsed = parseISODate(dateStr);
  if (!parsed) return 0;
  return Date.UTC(parsed.year, parsed.month, parsed.day);
}

export function diffDaysInclusive(startISO: string, endISO: string): number {
  const diff = Math.round((dateToUTC(endISO) - dateToUTC(startISO)) / 86_400_000);
  return Math.max(0, diff + 1);
}

export function diffDaysExclusive(startISO: string, endISO: string): number {
  return Math.round((dateToUTC(endISO) - dateToUTC(startISO)) / 86_400_000);
}

export function makeMonthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
}

export function getMonthKeyFromDate(dateStr: string): string | null {
  const parsed = parseISODate(dateStr);
  if (!parsed) return null;
  return makeMonthKey(parsed.year, parsed.month);
}

export function getChallengeBounds(challenge: Pick<ChallengeConfig, 'year' | 'startDate' | 'endDate'>): {
  startDate: string;
  endDate: string;
} {
  const fallbackStart = `${challenge.year}-01-01`;
  const fallbackEnd = `${challenge.year}-12-31`;
  const startDate = parseISODate(challenge.startDate) ? challenge.startDate : fallbackStart;
  const endDate = parseISODate(challenge.endDate) ? challenge.endDate : fallbackEnd;
  if (endDate < startDate) {
    return { startDate, endDate: startDate };
  }
  return { startDate, endDate };
}

export function isDateInRange(dateStr: string, startDate: string, endDate: string): boolean {
  if (!parseISODate(dateStr)) return false;
  return dateStr >= startDate && dateStr <= endDate;
}

export function isFullCalendarYear(startDate: string, endDate: string): boolean {
  const s = parseISODate(startDate);
  const e = parseISODate(endDate);
  if (!s || !e) return false;
  return s.year === e.year && s.month === 0 && s.day === 1 && e.month === 11 && e.day === 31;
}

export function formatPeriodLabel(startDate: string, endDate: string): string {
  if (isFullCalendarYear(startDate, endDate)) {
    const s = parseISODate(startDate);
    return s ? `Temporada ${s.year}` : `${startDate} – ${endDate}`;
  }
  return `${formatDateShort(startDate)} – ${formatDateShort(endDate)}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export interface ChallengeMonthPeriod {
  key: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0..11
  name: string;
  shortName: string;
  activeDays: number;
  daysInMonth: number;
  monthWeight: number;
}

export function getChallengeMonths(startDate: string, endDate: string): ChallengeMonthPeriod[] {
  const s = parseISODate(startDate);
  const e = parseISODate(endDate);
  if (!s || !e || endDate < startDate) return [];

  const result: ChallengeMonthPeriod[] = [];
  let y = s.year;
  let m = s.month;
  let safety = 0;

  while ((y < e.year || (y === e.year && m <= e.month)) && safety < 120) {
    const dim = getDaysInMonth(y, m);
    const firstActiveDay = y === s.year && m === s.month ? s.day : 1;
    const lastActiveDay = y === e.year && m === e.month ? e.day : dim;
    const activeDays = Math.max(1, lastActiveDay - firstActiveDay + 1);

    result.push({
      key: makeMonthKey(y, m),
      year: y,
      monthIndex: m,
      name: MONTH_NAMES[m],
      shortName: MONTH_SHORT_NAMES[m],
      activeDays,
      daysInMonth: dim,
      monthWeight: activeDays / dim,
    });
    m += 1;
    if (m > 11) {
      m = 0;
      y += 1;
    }
    safety += 1;
  }

  return result;
}

export function getRemainingMonthWeight(
  startDate: string,
  endDate: string,
  todayISO: string
): number {
  const effectiveStart = todayISO > startDate ? todayISO : startDate;
  if (effectiveStart > endDate) return 0;
  return getChallengeMonths(effectiveStart, endDate).reduce(
    (acc, p) => acc + p.monthWeight,
    0
  );
}

export function formatNumber(value: number, decimals = 1): string {
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

export function formatMetricNumber(value: number, metric: ChallengeMetric): string {
  if (metric === 'kcal') {
    return new Intl.NumberFormat('es-ES', {
      maximumFractionDigits: 0,
    }).format(Math.round(value));
  }
  const rounded = Math.round(value * 100) / 100;
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(rounded) < 1e-9 ? 0 : rounded);
}

export function formatMetricCompact(value: number, metric: ChallengeMetric): string {
  if (metric === 'kcal') {
    return `${formatMetricNumber(value, 'kcal')} kcal`;
  }
  return formatKmCompact(value);
}

export function formatMetricPace(value: number, metric: ChallengeMetric): string {
  if (metric === 'kcal') {
    return new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(value));
  }
  return formatNumber(value, 1);
}

export function getMetricUnit(metric: ChallengeMetric): string {
  return metric === 'kcal' ? 'kcal' : 'km';
}

export function getActivityMetricValue(activity: ActivityRecord, metric: ChallengeMetric): number {
  return metric === 'kcal' ? activity.calories ?? 0 : activity.distanceKm;
}

export function formatKm(value: number, decimals = 1): string {
  const rounded = Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  return `${formatNumber(rounded, isWhole && decimals <= 1 && Math.abs(rounded) >= 100 ? 0 : decimals)} km`;
}

export function formatKmCompact(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  if (Math.abs(rounded) < 1e-9) return '0 km';
  return `${new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(rounded)} km`;
}

export function formatDateShort(dateStr: string): string {
  const parsed = parseISODate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.day} ${MONTH_SHORT_NAMES[parsed.month].toLowerCase()} ${parsed.year}`;
}

export function formatDateCompact(dateStr: string): string {
  const parsed = parseISODate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.day} ${MONTH_SHORT_NAMES[parsed.month].toLowerCase()}`;
}

export function parseKmInput(raw: string): number {
  let cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned) return NaN;
  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');
  if (lastComma !== -1 && lastDot !== -1) {
    // Whichever separator appears last is the decimal separator
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma !== -1) {
    cleaned = cleaned.replace(',', '.');
  }
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return NaN;
  return val;
}

export function parseKcalInput(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/\./g, '').replace(',', '.');
  if (!cleaned) return NaN;
  const val = Number(cleaned);
  if (!Number.isFinite(val)) return NaN;
  return val;
}

export function addMonthsToISO(dateStr: string, months: number): string {
  const parsed = parseISODate(dateStr);
  if (!parsed) return dateStr;
  const totalMonths = parsed.year * 12 + parsed.month + months;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = ((totalMonths % 12) + 12) % 12;
  const maxDay = getDaysInMonth(targetYear, targetMonth);
  const day = Math.min(parsed.day, maxDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function shiftDaysISO(dateStr: string, deltaDays: number): string {
  const ms = dateToUTC(dateStr) + deltaDays * 86_400_000;
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export type PacePhase = 'before' | 'during' | 'after';
export type PaceStatus = 'upcoming' | 'ahead' | 'on_track' | 'behind' | 'completed';

export interface ActivityBreakdownItem {
  type: ActivityType;
  /** Value in active metric (km or kcal) */
  km: number;
  value: number;
  sessions: number;
  percentageOfTotal: number;
  percentageOfTarget: number;
}

export interface DashboardStats {
  metric: ChallengeMetric;
  unit: string;
  /** Value in active metric (km or kcal) */
  totalKm: number;
  targetKm: number;
  remainingKm: number;
  totalValue: number;
  targetValue: number;
  remainingValue: number;
  progressPct: number;
  sessionCount: number;
  phase: PacePhase;
  status: PaceStatus;
  startDate: string;
  endDate: string;
  periodLabel: string;
  isFullYear: boolean;
  spansMultipleYears: boolean;
  daysTotal: number;
  daysElapsed: number;
  daysRemaining: number;
  daysUntilStart: number;
  totalMonths: number;
  equivalentMonths: number;
  monthsRemaining: number;
  idealKmToDate: number;
  deltaKm: number;
  dailyPaceNeeded: number;
  weeklyPaceNeeded: number;
  monthlyPaceNeeded: number;
  idealDailyPace: number;
  idealMonthlyAvg: number;
  breakdown: ActivityBreakdownItem[];
}

export function getActivitiesInRange(
  activities: ActivityRecord[],
  startDate: string,
  endDate: string
): ActivityRecord[] {
  return activities.filter((a) => isDateInRange(a.date, startDate, endDate));
}

export function computeDashboardStats(
  challenge: ChallengeConfig,
  activities: ActivityRecord[],
  now: Date = new Date()
): DashboardStats {
  const metric: ChallengeMetric = challenge.metric === 'kcal' ? 'kcal' : 'km';
  const unit = getMetricUnit(metric);
  const { startDate, endDate } = getChallengeBounds(challenge);
  const startParsed = parseISODate(startDate);
  const endParsed = parseISODate(endDate);
  const spansMultipleYears =
    startParsed !== null && endParsed !== null && startParsed.year !== endParsed.year;
  const fullYear = isFullCalendarYear(startDate, endDate);
  const periodLabel = formatPeriodLabel(startDate, endDate);

  const rangeActivities = getActivitiesInRange(activities, startDate, endDate);
  const targetVal = Math.max(1, challenge.targetKm);
  const daysTotal = Math.max(1, diffDaysInclusive(startDate, endDate));
  const months = getChallengeMonths(startDate, endDate);
  const totalMonths = Math.max(1, months.length);
  const equivalentMonths = Math.max(
    1 / 31,
    months.reduce((acc, p) => acc + p.monthWeight, 0)
  );
  const idealDailyPace = targetVal / daysTotal;
  const idealMonthlyAvg = targetVal / equivalentMonths;

  const totals: Record<ActivityType, number> = {
    bici: 0,
    caminata: 0,
    correr: 0,
    cinta: 0,
  };
  const counts: Record<ActivityType, number> = {
    bici: 0,
    caminata: 0,
    correr: 0,
    cinta: 0,
  };

  let totalVal = 0;
  let sessionCount = 0;
  for (const item of rangeActivities) {
    const val = getActivityMetricValue(item, metric);
    if (val > 0) {
      totals[item.type] += val;
      counts[item.type] += 1;
      totalVal += val;
      sessionCount += 1;
    }
  }

  const remainingVal = Math.max(0, targetVal - totalVal);
  const progressPct = (totalVal / targetVal) * 100;

  const todayISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;

  let phase: PacePhase;
  let daysElapsed = 0;
  let daysRemaining = daysTotal;
  let daysUntilStart = 0;
  let monthsRemaining = equivalentMonths;
  let idealToDate = 0;

  if (todayISO < startDate) {
    phase = 'before';
    daysElapsed = 0;
    daysRemaining = daysTotal;
    monthsRemaining = equivalentMonths;
    daysUntilStart = Math.max(1, diffDaysExclusive(todayISO, startDate));
    idealToDate = 0;
  } else if (todayISO > endDate) {
    phase = 'after';
    daysElapsed = daysTotal;
    daysRemaining = 0;
    monthsRemaining = 0;
    idealToDate = targetVal;
  } else {
    phase = 'during';
    daysElapsed = Math.max(1, diffDaysInclusive(startDate, todayISO));
    daysRemaining = Math.max(1, diffDaysInclusive(todayISO, endDate));
    monthsRemaining = getRemainingMonthWeight(startDate, endDate, todayISO);
    idealToDate = targetVal * (daysElapsed / daysTotal);
  }

  const deltaVal = totalVal - idealToDate;
  const dailyPaceNeeded = daysRemaining > 0 ? remainingVal / daysRemaining : 0;
  const weeklyPaceNeeded = dailyPaceNeeded * 7;
  const effectiveMonthlyDenom = Math.max(Math.min(1, equivalentMonths), monthsRemaining);
  const monthlyPaceNeeded =
    monthsRemaining > 0 && remainingVal > 0 ? remainingVal / effectiveMonthlyDenom : 0;

  let status: PaceStatus;
  if (totalVal >= targetVal) {
    status = 'completed';
  } else if (phase === 'before') {
    status = totalVal > 0 ? 'ahead' : 'upcoming';
  } else if (phase === 'after') {
    status = 'behind';
  } else {
    const tolerance = Math.max(metric === 'kcal' ? 10 : 0.5, idealDailyPace * 0.25);
    if (deltaVal > tolerance) status = 'ahead';
    else if (deltaVal < -tolerance) status = 'behind';
    else status = 'on_track';
  }

  const breakdown: ActivityBreakdownItem[] = ACTIVITY_TYPES.map((type) => ({
    type,
    km: totals[type],
    value: totals[type],
    sessions: counts[type],
    percentageOfTotal: totalVal > 0 ? (totals[type] / totalVal) * 100 : 0,
    percentageOfTarget: (totals[type] / targetVal) * 100,
  }));

  return {
    metric,
    unit,
    totalKm: totalVal,
    targetKm: targetVal,
    remainingKm: remainingVal,
    totalValue: totalVal,
    targetValue: targetVal,
    remainingValue: remainingVal,
    progressPct,
    sessionCount,
    phase,
    status,
    startDate,
    endDate,
    periodLabel,
    isFullYear: fullYear,
    spansMultipleYears,
    daysTotal,
    daysElapsed,
    daysRemaining,
    daysUntilStart,
    totalMonths,
    equivalentMonths,
    monthsRemaining,
    idealKmToDate: idealToDate,
    deltaKm: deltaVal,
    dailyPaceNeeded,
    weeklyPaceNeeded,
    monthlyPaceNeeded,
    idealDailyPace,
    idealMonthlyAvg,
    breakdown,
  };
}

export type MonthStatus = 'completed' | 'in_progress' | 'pending';

export interface MonthlySummaryItem {
  key: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0..11
  name: string;
  shortName: string;
  activeDays: number;
  daysInMonth: number;
  isPartialMonth: boolean;
  monthWeight: number;
  targetKm: number;
  baseTargetKm: number;
  isCustomTarget: boolean;
  isRecalculated: boolean;
  actualKm: number;
  sessions: number;
  progressPct: number;
  cumulativeActual: number;
  cumulativeIdeal: number;
  status: MonthStatus;
  isCurrentMonth: boolean;
  isFutureMonth: boolean;
}

function getMonthOverride(
  challenge: ChallengeConfig,
  period: ChallengeMonthPeriod,
  singleYear: boolean
): number | undefined {
  const targets = challenge.monthlyTargets;
  if (!targets) return undefined;
  const byKey = targets[period.key];
  if (typeof byKey === 'number' && Number.isFinite(byKey) && byKey >= 0) {
    return byKey;
  }
  if (singleYear) {
    const byLegacyIdx = targets[String(period.monthIndex)];
    if (typeof byLegacyIdx === 'number' && Number.isFinite(byLegacyIdx) && byLegacyIdx >= 0) {
      return byLegacyIdx;
    }
  }
  return undefined;
}

export function computeMonthlyData(
  challenge: ChallengeConfig,
  activities: ActivityRecord[],
  now: Date = new Date()
): MonthlySummaryItem[] {
  const metric: ChallengeMetric = challenge.metric === 'kcal' ? 'kcal' : 'km';
  const { startDate, endDate } = getChallengeBounds(challenge);
  const periods = getChallengeMonths(startDate, endDate);
  if (periods.length === 0) return [];

  const singleYear = periods[0].year === periods[periods.length - 1].year;
  const rangeActivities = getActivitiesInRange(activities, startDate, endDate);
  const totalWeight = Math.max(
    1 / 31,
    periods.reduce((acc, p) => acc + p.monthWeight, 0)
  );
  const fullMonthBaseTarget = challenge.targetKm / totalWeight;
  const useDynamic = challenge.dynamicMonthlyTargets !== false;

  const actualByKey = new Map<string, number>();
  const sessionsByKey = new Map<string, number>();

  for (const act of rangeActivities) {
    const val = getActivityMetricValue(act, metric);
    if (val <= 0) continue;
    const key = getMonthKeyFromDate(act.date);
    if (!key) continue;
    actualByKey.set(key, (actualByKey.get(key) ?? 0) + val);
    sessionsByKey.set(key, (sessionsByKey.get(key) ?? 0) + 1);
  }

  const currentMonthKey = makeMonthKey(now.getFullYear(), now.getMonth());
  const overrides = periods.map((period) => getMonthOverride(challenge, period, singleYear));
  const baseTargets = periods.map((p) => fullMonthBaseTarget * p.monthWeight);

  let dynamicFullMonthTarget = fullMonthBaseTarget;
  const isUnlocked = Array<boolean>(periods.length).fill(false);

  if (useDynamic) {
    let remainingPool = challenge.targetKm;
    let unlockedWeight = 0;

    for (let idx = 0; idx < periods.length; idx++) {
      const overrideVal = overrides[idx];
      if (overrideVal !== undefined) {
        remainingPool -= overrideVal;
        continue;
      }
      const period = periods[idx];
      const actualVal = actualByKey.get(period.key) ?? 0;
      const isPastClosed = period.key < currentMonthKey;
      const isSurpassed = actualVal >= baseTargets[idx];

      if (isPastClosed || isSurpassed) {
        remainingPool -= actualVal;
      } else {
        isUnlocked[idx] = true;
        unlockedWeight += period.monthWeight;
      }
    }

    if (unlockedWeight > 0) {
      dynamicFullMonthTarget = Math.max(0, remainingPool / unlockedWeight);
    }
  }

  let runningActual = 0;
  let runningWeight = 0;
  return periods.map((period, idx) => {
    const overrideVal = overrides[idx];
    const hasCustom = overrideVal !== undefined;
    const baseTargetKm = baseTargets[idx];
    let targetKm = baseTargetKm;
    let isRecalculated = false;

    if (hasCustom) {
      targetKm = overrideVal;
    } else if (useDynamic && isUnlocked[idx]) {
      targetKm = dynamicFullMonthTarget * period.monthWeight;
      isRecalculated = Math.abs(targetKm - baseTargetKm) > (metric === 'kcal' ? 1 : 0.1);
    }

    const actualKm = actualByKey.get(period.key) ?? 0;
    const sessions = sessionsByKey.get(period.key) ?? 0;
    runningActual += actualKm;
    runningWeight += period.monthWeight;
    const cumulativeIdeal = challenge.targetKm * (runningWeight / totalWeight);

    const progressPct = targetKm > 0 ? (actualKm / targetKm) * 100 : actualKm > 0 ? 100 : 0;

    const isCurrentMonth = period.key === currentMonthKey;
    const isFutureMonth = period.key > currentMonthKey;

    let status: MonthStatus;
    if (actualKm >= targetKm && (targetKm > 0 || actualKm > 0)) {
      status = 'completed';
    } else if (actualKm > 0 || isCurrentMonth) {
      status = 'in_progress';
    } else {
      status = 'pending';
    }

    return {
      key: period.key,
      year: period.year,
      monthIndex: period.monthIndex,
      name: period.name,
      shortName: period.shortName,
      activeDays: period.activeDays,
      daysInMonth: period.daysInMonth,
      isPartialMonth: period.activeDays < period.daysInMonth,
      monthWeight: period.monthWeight,
      targetKm,
      baseTargetKm,
      isCustomTarget: hasCustom,
      isRecalculated,
      actualKm,
      sessions,
      progressPct,
      cumulativeActual: runningActual,
      cumulativeIdeal,
      status,
      isCurrentMonth,
      isFutureMonth,
    };
  });
}

export interface CaloriesMonthlyBar {
  key: string;
  label: string;
  year: number;
  kcal: number;
  sessions: number;
}

export interface CaloriesOverview {
  totalKcal: number;
  sessionCount: number;
  avgPerSession: number;
  bestSession: ActivityRecord | null;
  breakdown: {
    type: ActivityType;
    kcal: number;
    sessions: number;
    percentage: number;
  }[];
  monthlyBars: CaloriesMonthlyBar[];
  sessions: ActivityRecord[];
}

export function computeCaloriesOverview(activities: ActivityRecord[]): CaloriesOverview {
  const withCalories = activities
    .filter((a) => typeof a.calories === 'number' && a.calories > 0)
    .sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.createdAt - a.createdAt;
    });

  const totals: Record<ActivityType, number> = {
    bici: 0,
    caminata: 0,
    correr: 0,
    cinta: 0,
  };
  const counts: Record<ActivityType, number> = {
    bici: 0,
    caminata: 0,
    correr: 0,
    cinta: 0,
  };

  let totalKcal = 0;
  let bestSession: ActivityRecord | null = null;
  const byMonth = new Map<string, { year: number; month: number; kcal: number; sessions: number }>();

  for (const act of withCalories) {
    const kcal = act.calories ?? 0;
    totalKcal += kcal;
    totals[act.type] += kcal;
    counts[act.type] += 1;
    if (!bestSession || kcal > (bestSession.calories ?? 0)) {
      bestSession = act;
    }
    const parsed = parseISODate(act.date);
    if (parsed) {
      const key = makeMonthKey(parsed.year, parsed.month);
      const existing = byMonth.get(key);
      if (existing) {
        existing.kcal += kcal;
        existing.sessions += 1;
      } else {
        byMonth.set(key, { year: parsed.year, month: parsed.month, kcal, sessions: 1 });
      }
    }
  }

  const sortedMonthKeys = [...byMonth.keys()].sort();
  const monthlyBars: CaloriesMonthlyBar[] = sortedMonthKeys.map((key) => {
    const entry = byMonth.get(key)!;
    return {
      key,
      label: `${MONTH_SHORT_NAMES[entry.month]} '${String(entry.year).slice(2)}`,
      year: entry.year,
      kcal: entry.kcal,
      sessions: entry.sessions,
    };
  });

  const breakdown = ACTIVITY_TYPES.map((type) => ({
    type,
    kcal: totals[type],
    sessions: counts[type],
    percentage: totalKcal > 0 ? (totals[type] / totalKcal) * 100 : 0,
  }));

  return {
    totalKcal,
    sessionCount: withCalories.length,
    avgPerSession: withCalories.length > 0 ? totalKcal / withCalories.length : 0,
    bestSession,
    breakdown,
    monthlyBars,
    sessions: withCalories,
  };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

export function getDefaultTitle(
  targetValue: number,
  startDate: string,
  endDate: string,
  metric: ChallengeMetric = 'km'
): string {
  const unit = getMetricUnit(metric);
  const formattedTarget =
    metric === 'kcal'
      ? new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(Math.round(targetValue))
      : new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, useGrouping: false }).format(targetValue);
  const s = parseISODate(startDate);
  const e = parseISODate(endDate);
  if (s && e && isFullCalendarYear(startDate, endDate)) {
    return `${formattedTarget} ${unit} en ${s.year}`;
  }
  if (s && e) {
    if (s.year === e.year) {
      return `${formattedTarget} ${unit} (${MONTH_SHORT_NAMES[s.month].toLowerCase()}–${MONTH_SHORT_NAMES[e.month].toLowerCase()} ${s.year})`;
    }
    return `${formattedTarget} ${unit} (${s.year}–${e.year})`;
  }
  return `${formattedTarget} ${unit}`;
}
