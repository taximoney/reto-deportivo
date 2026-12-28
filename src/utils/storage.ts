import {
  ACTIVITY_TYPES,
  type ActivityRecord,
  type ActivityType,
  type AppDataState,
  type ChallengeConfig,
  type ChallengeMetric,
  DEFAULT_APP_STATE,
  DEFAULT_CHALLENGE,
  DEFAULT_CHALLENGE_ID,
} from '../types/challenge';
import { getDefaultTitle, parseISODate } from './dateAndStats';

const STORAGE_KEY = 'reto_deportivo_anual_v1';

function isValidActivityType(value: unknown): value is ActivityType {
  return typeof value === 'string' && (ACTIVITY_TYPES as string[]).includes(value);
}

function isValidMetric(value: unknown): value is ChallengeMetric {
  return value === 'km' || value === 'kcal';
}

function validateChallenge(raw: unknown, fallbackId: string): ChallengeConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const ch = raw as Record<string, unknown>;

  const metric: ChallengeMetric = isValidMetric(ch.metric) ? ch.metric : 'km';
  const rawTarget = ch.targetKm ?? ch.targetValue;
  const targetKm = Number(rawTarget);
  const maxTarget = metric === 'kcal' ? 10_000_000 : 100_000;
  if (!Number.isFinite(targetKm) || targetKm <= 0 || targetKm > maxTarget) return null;

  const rawStart = typeof ch.startDate === 'string' && parseISODate(ch.startDate) ? ch.startDate : null;
  const rawEnd = typeof ch.endDate === 'string' && parseISODate(ch.endDate) ? ch.endDate : null;

  let year = Number(ch.year);
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    if (rawStart) {
      year = parseISODate(rawStart)!.year;
    } else if (rawEnd) {
      year = parseISODate(rawEnd)!.year;
    } else {
      return null;
    }
  }

  const startDate = rawStart ?? `${year}-01-01`;
  const endDate =
    rawEnd && rawEnd >= startDate
      ? rawEnd
      : `${year}-12-31` >= startDate
      ? `${year}-12-31`
      : startDate;

  year = parseISODate(endDate)?.year ?? year;

  const monthlyTargets: Partial<Record<string, number>> = {};
  if (ch.monthlyTargets && typeof ch.monthlyTargets === 'object') {
    const rawTargets = ch.monthlyTargets as Record<string, unknown>;
    for (const [k, val] of Object.entries(rawTargets)) {
      if (val === undefined || val === null) continue;
      if (!/^(?:[0-9]|1[0-1]|\d{4}-\d{2})$/.test(k)) continue;
      const num = Number(val);
      if (Number.isFinite(num) && num >= 0 && num <= maxTarget) {
        monthlyTargets[k] = num;
      }
    }
  }

  const id =
    typeof ch.id === 'string' && ch.id.trim().length > 0 ? ch.id.trim() : fallbackId;

  const title =
    typeof ch.title === 'string' && ch.title.trim().length > 0
      ? ch.title.trim().slice(0, 80)
      : getDefaultTitle(targetKm, startDate, endDate, metric);

  const dynamicMonthlyTargets =
    typeof ch.dynamicMonthlyTargets === 'boolean' ? ch.dynamicMonthlyTargets : true;

  return {
    id,
    title,
    metric,
    targetKm,
    year,
    startDate,
    endDate,
    monthlyTargets,
    dynamicMonthlyTargets,
  };
}

export function validateAppData(raw: unknown): AppDataState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  let challenges: ChallengeConfig[] = [];
  if (Array.isArray(obj.challenges) && obj.challenges.length > 0) {
    const seenIds = new Set<string>();
    obj.challenges.forEach((entry, idx) => {
      const validated = validateChallenge(entry, `reto_${idx + 1}`);
      if (validated && !seenIds.has(validated.id)) {
        seenIds.add(validated.id);
        challenges.push(validated);
      }
    });
  }

  if (challenges.length === 0 && obj.challenge && typeof obj.challenge === 'object') {
    const single = validateChallenge(obj.challenge, DEFAULT_CHALLENGE_ID);
    if (single) challenges = [single];
  }

  if (challenges.length === 0) return null;

  const requestedActiveId =
    typeof obj.activeChallengeId === 'string' ? obj.activeChallengeId : challenges[0].id;
  const activeChallenge =
    challenges.find((c) => c.id === requestedActiveId) ?? challenges[0];

  if (!Array.isArray(obj.activities)) return null;

  const activities: ActivityRecord[] = [];
  for (const item of obj.activities) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.id !== 'string' || !rec.id.trim()) continue;
    if (typeof rec.date !== 'string' || !parseISODate(rec.date)) continue;
    if (!isValidActivityType(rec.type)) continue;

    const distanceKm = Number(rec.distanceKm ?? 0);
    const rawCalories = rec.calories !== undefined && rec.calories !== null ? Number(rec.calories) : undefined;
    const calories =
      rawCalories !== undefined && Number.isFinite(rawCalories) && rawCalories > 0 && rawCalories <= 100_000
        ? Math.round(rawCalories)
        : undefined;

    const validDistance = Number.isFinite(distanceKm) && distanceKm >= 0 && distanceKm <= 5000 ? Math.round(distanceKm * 100) / 100 : 0;
    if (validDistance <= 0 && !calories) continue;

    activities.push({
      id: rec.id,
      date: rec.date,
      type: rec.type,
      distanceKm: validDistance,
      calories,
      notes: typeof rec.notes === 'string' && rec.notes.trim() ? rec.notes.trim().slice(0, 240) : undefined,
      createdAt:
        typeof rec.createdAt === 'number' && Number.isFinite(rec.createdAt)
          ? rec.createdAt
          : Date.now(),
    });
  }

  return {
    version: 2,
    activeChallengeId: activeChallenge.id,
    challenges,
    challenge: activeChallenge,
    activities,
  };
}

export function loadAppData(): AppDataState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_APP_STATE,
        challenges: [{ ...DEFAULT_CHALLENGE, monthlyTargets: {} }],
        challenge: { ...DEFAULT_CHALLENGE, monthlyTargets: {} },
        activities: [],
      };
    }
    const parsed = JSON.parse(raw);
    const validated = validateAppData(parsed);
    if (validated) {
      // Seamless upgrade if the sole challenge is still the untouched legacy Jan-1 default
      if (validated.challenges.length === 1) {
        const ch = validated.challenges[0];
        const hasCustomMonths =
          ch.monthlyTargets !== undefined && Object.keys(ch.monthlyTargets).length > 0;
        const isUntouchedOldDefault =
          !hasCustomMonths &&
          ch.metric === 'km' &&
          ch.title === '2000 km en 2027' &&
          ch.targetKm === 2000 &&
          ch.startDate === '2027-01-01' &&
          ch.endDate === '2027-12-31';

        if (isUntouchedOldDefault) {
          const upgradedChallenge = { ...DEFAULT_CHALLENGE, id: ch.id, monthlyTargets: {} };
          const upgraded: AppDataState = {
            ...validated,
            activeChallengeId: upgradedChallenge.id,
            challenges: [upgradedChallenge],
            challenge: upgradedChallenge,
          };
          saveAppData(upgraded);
          return upgraded;
        }
      }
      return validated;
    }
  } catch {
    // Fallback cleanly if storage is unavailable or corrupted
  }
  return {
    ...DEFAULT_APP_STATE,
    challenges: [{ ...DEFAULT_CHALLENGE, monthlyTargets: {} }],
    challenge: { ...DEFAULT_CHALLENGE, monthlyTargets: {} },
    activities: [],
  };
}

export function saveAppData(state: AppDataState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private mode storage errors
  }
}

export function exportAppDataJSON(state: AppDataState): void {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const today = new Date();
  const stamp = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const link = document.createElement('a');
  link.href = url;
  link.download = `reto-deportivo-backup-${stamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
