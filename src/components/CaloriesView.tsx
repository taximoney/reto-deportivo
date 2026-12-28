import { useMemo, useState } from 'react';
import { Flame, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  type ActivityRecord,
  CALORIE_ACCENT,
  type ChallengeConfig,
  SPORT_META,
} from '../types/challenge';
import {
  computeCaloriesOverview,
  computeDashboardStats,
  formatDateShort,
  formatMetricNumber,
  formatNumber,
  getActivitiesInRange,
  getMonthKeyFromDate,
  makeMonthKey,
} from '../utils/dateAndStats';
import { ActivityIcon } from './ActivityIcon';

interface CaloriesViewProps {
  activities: ActivityRecord[];
  challenges: ChallengeConfig[];
  activeChallenge: ChallengeConfig;
  onOpenAdd: () => void;
  onOpenCreateCalorieChallenge: () => void;
  onSelectChallenge: (challengeId: string) => void;
  onEditActivity: (activity: ActivityRecord) => void;
  onDeleteActivity: (id: string) => void;
}

type PeriodScope = 'all' | 'challenge' | 'month';

export function CaloriesView({
  activities,
  challenges,
  activeChallenge,
  onOpenAdd,
  onOpenCreateCalorieChallenge,
  onSelectChallenge,
  onEditActivity,
  onDeleteActivity,
}: CaloriesViewProps) {
  const [scope, setScope] = useState<PeriodScope>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const calorieChallenges = useMemo(
    () => challenges.filter((c) => c.metric === 'kcal'),
    [challenges]
  );

  const scopedActivities = useMemo(() => {
    if (scope === 'challenge') {
      return getActivitiesInRange(
        activities,
        activeChallenge.startDate,
        activeChallenge.endDate
      );
    }
    if (scope === 'month') {
      const now = new Date();
      const key = makeMonthKey(now.getFullYear(), now.getMonth());
      return activities.filter((a) => getMonthKeyFromDate(a.date) === key);
    }
    return activities;
  }, [activities, scope, activeChallenge.startDate, activeChallenge.endDate]);

  const overview = useMemo(
    () => computeCaloriesOverview(scopedActivities),
    [scopedActivities]
  );

  const maxBarKcal = useMemo(
    () => overview.monthlyBars.reduce((m, b) => Math.max(m, b.kcal), 0),
    [overview.monthlyBars]
  );

  return (
    <div className="space-y-6">
      {/* Hero Summary */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-amber-300">
              <Flame className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Solo calorías</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1">
              Seguimiento de calorías
            </h1>
          </div>

          <div
            role="group"
            aria-label="Periodo de calorías"
            className="inline-flex items-center p-1 rounded-xl bg-[#0B0D11] border border-white/[0.08] self-start shrink-0"
          >
            {(
              [
                { id: 'all', label: 'Todo' },
                { id: 'challenge', label: 'Reto activo' },
                { id: 'month', label: 'Este mes' },
              ] as { id: PeriodScope; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setScope(opt.id)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  scope === opt.id
                    ? 'bg-amber-400 text-[#0B0D11] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-display font-bold text-4xl sm:text-5xl text-white tracking-tight tabular-nums leading-none">
              {formatMetricNumber(overview.totalKcal, 'kcal')}
            </span>
            <span className="text-lg sm:text-xl text-amber-300 font-medium">kcal</span>
          </div>

          <button
            type="button"
            onClick={onOpenCreateCalorieChallenge}
            className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl bg-amber-400/15 border border-amber-400/35 text-amber-200 text-xs font-semibold hover:bg-amber-400/25 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.5} aria-hidden="true" />
            Crear reto de calorías
          </button>
        </div>

        {/* 3 Compact Calorie Metrics */}
        <div className="mt-6 pt-5 border-t border-white/[0.07] grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="px-3 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06]">
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Sesiones</p>
            <p className="font-mono text-base sm:text-lg font-semibold text-white tabular-nums mt-0.5">
              {overview.sessionCount}
            </p>
          </div>
          <div className="px-3 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06]">
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Media / sesión</p>
            <p className="font-mono text-base sm:text-lg font-semibold text-white tabular-nums mt-0.5 whitespace-nowrap">
              {formatMetricNumber(overview.avgPerSession, 'kcal')}
              <span className="text-[11px] font-sans font-normal text-zinc-400 ml-1">kcal</span>
            </p>
          </div>
          <div className="px-3 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06]">
            <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Mejor sesión</p>
            <p className="font-mono text-base sm:text-lg font-semibold text-white tabular-nums mt-0.5 whitespace-nowrap">
              {overview.bestSession?.calories
                ? formatMetricNumber(overview.bestSession.calories, 'kcal')
                : '0'}
              <span className="text-[11px] font-sans font-normal text-zinc-400 ml-1">kcal</span>
            </p>
          </div>
        </div>
      </section>

      {/* Active Calorie Challenges (if any) */}
      {calorieChallenges.length > 0 && (
        <section aria-label="Retos de calorías" className="space-y-3">
          <h2 className="font-display text-lg font-semibold text-white px-0.5">
            Tus retos de calorías
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {calorieChallenges.map((ch) => {
              const chStats = computeDashboardStats(ch, activities);
              const pct = Math.min(100, Math.max(0, chStats.progressPct));
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChallenge(ch.id)}
                  className="text-left rounded-2xl bg-[#12151C] border border-amber-400/25 hover:border-amber-400/50 p-5 transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-zinc-400">{chStats.periodLabel}</p>
                      <h3 className="font-display text-base font-semibold text-white truncate mt-0.5">
                        {ch.title}
                      </h3>
                    </div>
                    <span className="font-mono text-xs font-semibold text-amber-300 tabular-nums shrink-0">
                      {formatNumber(chStats.progressPct, 1)}%
                    </span>
                  </div>

                  <div className="mt-3 h-2 w-full rounded-full bg-[#0B0D11] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: CALORIE_ACCENT }}
                    />
                  </div>

                  <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                    <span className="font-mono text-zinc-200">
                      {formatMetricNumber(chStats.totalValue, 'kcal')} /{' '}
                      {formatMetricNumber(chStats.targetValue, 'kcal')} kcal
                    </span>
                    <span>
                      {chStats.remainingValue > 0
                        ? `Faltan ${formatMetricNumber(chStats.remainingValue, 'kcal')} kcal`
                        : 'Completado'}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Breakdown by Sport (kcal) */}
      <section aria-label="Calorías por actividad">
        <h2 className="font-display text-lg font-semibold text-white mb-3 px-0.5">
          Calorías por actividad
        </h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {overview.breakdown.map((item) => {
            const meta = SPORT_META[item.type];
            return (
              <div
                key={item.type}
                className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
                  >
                    <ActivityIcon type={item.type} className="w-5 h-5" />
                  </span>
                  <span className="text-sm font-semibold text-zinc-100 truncate">
                    {meta.label}
                  </span>
                </div>

                <div>
                  <p className="font-mono text-xl sm:text-2xl font-semibold text-white tabular-nums leading-none">
                    {formatMetricNumber(item.kcal, 'kcal')}
                    <span className="text-xs font-sans font-normal text-zinc-400 ml-1">kcal</span>
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                    <span>
                      {item.sessions} {item.sessions === 1 ? 'sesión' : 'sesiones'}
                    </span>
                    <span>{formatNumber(item.percentage, 0)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#0B0D11] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${overview.totalKcal > 0 ? Math.min(100, item.percentage) : 0}%`,
                        backgroundColor: meta.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Monthly Calories Bars */}
      {overview.monthlyBars.length > 0 && (
        <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-white">
            Calorías por mes
          </h2>
          <p className="text-sm text-zinc-400 mt-0.5 mb-5">
            Total acumulado en cada mes con sesiones registradas.
          </p>

          <div className="flex items-end gap-3 overflow-x-auto pb-2 min-h-[180px]">
            {overview.monthlyBars.map((bar) => {
              const heightPct = maxBarKcal > 0 ? Math.max(6, (bar.kcal / maxBarKcal) * 100) : 0;
              return (
                <div
                  key={bar.key}
                  className="flex-1 min-w-[54px] flex flex-col items-center justify-end gap-2"
                >
                  <span className="font-mono text-[11px] text-zinc-300 tabular-nums whitespace-nowrap">
                    {formatMetricNumber(bar.kcal, 'kcal')}
                  </span>
                  <div className="w-full h-32 rounded-xl bg-[#0B0D11] border border-white/[0.05] flex items-end overflow-hidden p-1">
                    <div
                      className="w-full rounded-lg transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor: CALORIE_ACCENT,
                      }}
                    />
                  </div>
                  <span className="text-xs text-zinc-400 whitespace-nowrap">{bar.label}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Sessions with Calories */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-semibold text-white">
            Sesiones con calorías
          </h2>
          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-1 text-xs font-medium text-amber-300 hover:text-amber-200 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Registrar
          </button>
        </div>

        {overview.sessions.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-xl bg-[#0B0D11] border border-dashed border-white/[0.1]">
            <p className="text-sm font-medium text-zinc-200">
              Aún no hay calorías registradas
            </p>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              Al añadir o editar una sesión, rellena el campo de calorías (kcal) para seguirlas aquí por separado.
            </p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-amber-400 text-[#0B0D11] text-sm font-semibold hover:bg-amber-300 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              Registrar calorías
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {overview.sessions.map((act) => {
              const meta = SPORT_META[act.type];
              const isConfirming = confirmDeleteId === act.id;
              return (
                <li
                  key={act.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start sm:items-center gap-3 min-w-0">
                    <span
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 sm:mt-0"
                      style={{ backgroundColor: `${meta.color}18`, color: meta.color }}
                    >
                      <ActivityIcon type={act.type} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-semibold text-white">{meta.label}</span>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-xs text-zinc-400 tabular-nums">
                          {formatDateShort(act.date)}
                        </span>
                      </div>
                      {act.notes && (
                        <p className="text-xs text-zinc-400 truncate mt-0.5">{act.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 pl-[52px] sm:pl-0 shrink-0">
                    <span className="font-mono text-sm font-semibold text-amber-300 tabular-nums mr-1">
                      {formatMetricNumber(act.calories ?? 0, 'kcal')} kcal
                    </span>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteActivity(act.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[36px] px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400 transition-colors cursor-pointer"
                        >
                          Eliminar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[36px] px-2.5 rounded-lg border border-white/[0.1] text-zinc-300 text-xs hover:bg-white/[0.05] transition-colors cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onEditActivity(act)}
                          aria-label={`Editar sesión de ${meta.label}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(act.id)}
                          aria-label={`Eliminar sesión de ${meta.label}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
