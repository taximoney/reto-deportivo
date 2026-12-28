import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Pencil,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  type ActivityRecord,
  type ChallengeConfig,
  type NavTab,
  SPORT_META,
} from '../types/challenge';
import {
  type DashboardStats,
  type MonthlySummaryItem,
  formatDateShort,
  formatMetricCompact,
  formatMetricNumber,
  formatMetricPace,
  formatNumber,
} from '../utils/dateAndStats';
import { ActivityIcon } from './ActivityIcon';
import { CumulativeChart } from './CumulativeChart';

interface DashboardViewProps {
  challenge: ChallengeConfig;
  stats: DashboardStats;
  monthlyData: MonthlySummaryItem[];
  recentActivities: ActivityRecord[];
  onOpenAdd: () => void;
  onEditActivity: (activity: ActivityRecord) => void;
  onDeleteActivity: (id: string) => void;
  onEditChallenge: (challenge: ChallengeConfig) => void;
  onNavigate: (tab: NavTab) => void;
}

export function DashboardView({
  challenge,
  stats,
  monthlyData,
  recentActivities,
  onOpenAdd,
  onEditActivity,
  onDeleteActivity,
  onEditChallenge,
  onNavigate,
}: DashboardViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const cappedPct = Math.min(100, Math.max(0, stats.progressPct));
  const isKcal = stats.metric === 'kcal';

  const renderPaceStatus = () => {
    if (stats.status === 'completed') {
      return {
        label: 'Objetivo completado',
        detail: `Has alcanzado los ${formatMetricCompact(stats.targetValue, stats.metric)} del reto.`,
        icon: CheckCircle2,
        textClass: 'text-emerald-300',
        bgClass: 'bg-emerald-500/10 border-emerald-500/25',
      };
    }

    if (stats.status === 'upcoming') {
      return {
        label: `Comienza en ${stats.daysUntilStart} ${stats.daysUntilStart === 1 ? 'día' : 'días'}`,
        detail: `Objetivo lineal: ${formatMetricPace(stats.idealDailyPace, stats.metric)}/día desde el ${formatDateShort(stats.startDate)}.`,
        icon: CalendarClock,
        textClass: isKcal ? 'text-amber-300' : 'text-sky-300',
        bgClass: isKcal
          ? 'bg-amber-500/10 border-amber-500/25'
          : 'bg-sky-500/10 border-sky-500/25',
      };
    }

    if (stats.status === 'ahead') {
      return {
        label: 'Por delante del ritmo ideal',
        detail: `+${formatMetricCompact(stats.deltaKm, stats.metric)} sobre la línea ideal.`,
        icon: TrendingUp,
        textClass: 'text-emerald-300',
        bgClass: 'bg-emerald-500/10 border-emerald-500/25',
      };
    }

    if (stats.status === 'on_track') {
      return {
        label: 'En el ritmo ideal',
        detail: `Vas clavando la media prevista (${formatMetricCompact(stats.idealKmToDate, stats.metric)}).`,
        icon: CheckCircle2,
        textClass: isKcal ? 'text-amber-300' : 'text-sky-300',
        bgClass: isKcal
          ? 'bg-amber-500/10 border-amber-500/25'
          : 'bg-sky-500/10 border-sky-500/25',
      };
    }

    return {
      label: stats.phase === 'after' ? 'Reto finalizado' : 'Por detrás del ritmo ideal',
      detail: `${formatMetricCompact(Math.abs(stats.deltaKm), stats.metric)} por debajo de lo previsto.`,
      icon: TrendingDown,
      textClass: 'text-amber-300',
      bgClass: 'bg-amber-500/10 border-amber-500/25',
    };
  };

  const paceBadge = renderPaceStatus();
  const PaceIcon = paceBadge.icon;

  return (
    <div className="space-y-6">
      {/* Dominant Focal Anchor: Challenge Hero & Stacked Progress Bar */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-zinc-400">
              <span className={isKcal ? 'text-amber-300' : 'text-sky-300'}>
                {isKcal ? 'Reto de calorías' : 'Reto de distancia'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{stats.periodLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {stats.sessionCount} {stats.sessionCount === 1 ? 'sesión' : 'sesiones'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1 text-balance">
              {challenge.title}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('challenges')}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-white/[0.09] text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cambiar reto
            </button>
            <button
              type="button"
              onClick={() => onEditChallenge(challenge)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-white/[0.09] text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              Editar
            </button>
          </div>
        </div>

        {/* Big Progress Number */}
        <div className="mt-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <span className="font-display font-bold text-4xl sm:text-5xl text-white tracking-tight tabular-nums leading-none">
              {formatMetricNumber(stats.totalValue, stats.metric)}
            </span>
            <span className="text-lg sm:text-xl text-zinc-400 font-medium tabular-nums">
              / {formatMetricCompact(stats.targetValue, stats.metric)}
            </span>
          </div>

          <div className="flex items-center gap-4 text-sm tabular-nums">
            <span className="font-mono font-semibold text-white">
              {formatNumber(stats.progressPct, 1)}% completado
            </span>
            <span className="text-zinc-600" aria-hidden="true">·</span>
            <span className="text-zinc-400">
              {stats.remainingValue > 0
                ? `Faltan ${formatMetricCompact(stats.remainingValue, stats.metric)}`
                : 'Meta alcanzada'}
            </span>
          </div>
        </div>

        {/* Stacked Multi-Sport Progress Bar */}
        <div
          className="mt-4 h-3.5 w-full rounded-full bg-[#0B0D11] border border-white/[0.06] overflow-hidden flex"
          role="progressbar"
          aria-valuenow={Math.round(cappedPct)}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Progreso total del reto: ${formatNumber(stats.progressPct, 1)}%`}
        >
          {stats.breakdown.map((item) => {
            if (item.value <= 0) return null;
            const meta = SPORT_META[item.type];
            return (
              <div
                key={item.type}
                style={{
                  width: `${Math.min(100, item.percentageOfTarget)}%`,
                  backgroundColor: meta.color,
                }}
                title={`${meta.label}: ${formatMetricCompact(item.value, stats.metric)}`}
                className="h-full transition-all duration-300 first:rounded-l-full last:rounded-r-full"
              />
            );
          })}
        </div>

        {/* Compact Pace Indicator Strip */}
        <div className="mt-6 pt-5 border-t border-white/[0.07] grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          <div
            className={`lg:col-span-5 flex items-center gap-3 px-4 py-3 rounded-xl border ${paceBadge.bgClass}`}
          >
            <PaceIcon className={`w-5 h-5 shrink-0 ${paceBadge.textClass}`} aria-hidden="true" />
            <div className="min-w-0">
              <p className={`text-sm font-semibold leading-tight ${paceBadge.textClass}`}>
                {paceBadge.label}
              </p>
              <p className="text-xs text-zinc-300/90 mt-0.5 leading-snug">
                {paceBadge.detail}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 grid grid-cols-3 gap-2 sm:gap-3">
            <div className="px-2.5 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06] min-w-0">
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Diario</p>
              <p className="font-mono text-sm sm:text-lg font-semibold text-white tabular-nums mt-0.5 whitespace-nowrap">
                {stats.phase === 'after' || stats.remainingValue <= 0
                  ? isKcal
                    ? '0'
                    : '0,0'
                  : formatMetricNumber(stats.dailyPaceNeeded, stats.metric)}
                <span className="text-[11px] sm:text-xs font-sans font-normal text-zinc-400 ml-0.5">
                  {stats.unit}
                </span>
              </p>
            </div>
            <div className="px-2.5 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06] min-w-0">
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Semanal</p>
              <p className="font-mono text-sm sm:text-lg font-semibold text-white tabular-nums mt-0.5 whitespace-nowrap">
                {stats.phase === 'after' || stats.remainingValue <= 0
                  ? isKcal
                    ? '0'
                    : '0,0'
                  : formatMetricNumber(stats.weeklyPaceNeeded, stats.metric)}
                <span className="text-[11px] sm:text-xs font-sans font-normal text-zinc-400 ml-0.5">
                  {stats.unit}
                </span>
              </p>
            </div>
            <div className="px-2.5 sm:px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06] min-w-0">
              <p className="text-[11px] sm:text-xs text-zinc-400 truncate">Mensual</p>
              <p className="font-mono text-sm sm:text-lg font-semibold text-white tabular-nums mt-0.5 whitespace-nowrap">
                {stats.phase === 'after' || stats.remainingValue <= 0
                  ? isKcal
                    ? '0'
                    : '0,0'
                  : formatMetricNumber(stats.monthlyPaceNeeded, stats.metric)}
                <span className="text-[11px] sm:text-xs font-sans font-normal text-zinc-400 ml-0.5">
                  {stats.unit}
                </span>
              </p>
              {stats.phase !== 'after' && stats.remainingValue > 0 && (() => {
                const diff = stats.monthlyPaceNeeded - stats.idealMonthlyAvg;
                const threshold = isKcal ? 1 : 0.1;
                if (Math.abs(diff) < threshold) {
                  return (
                    <p className="text-[10px] sm:text-[11px] text-zinc-500 mt-0.5 tabular-nums truncate">
                      Inicial: {formatMetricNumber(stats.idealMonthlyAvg, stats.metric)}
                    </p>
                  );
                }
                const isLower = diff < 0;
                return (
                  <p
                    className={`text-[10px] sm:text-[11px] mt-0.5 tabular-nums truncate ${
                      isLower ? 'text-emerald-300/90' : 'text-amber-300/90'
                    }`}
                  >
                    {isLower ? '' : '+'}
                    {formatMetricNumber(diff, stats.metric)} vs inicial
                  </p>
                );
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* Breakdown by the 4 Allowed Activities */}
      <section aria-label="Desglose por actividad">
        <div className="flex items-center justify-between mb-3 px-0.5">
          <h2 className="font-display text-lg font-semibold text-white">Por actividad</h2>
          <span className="text-xs text-zinc-400 tabular-nums">
            {formatMetricCompact(stats.totalValue, stats.metric)} registrados en el reto
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.breakdown.map((item) => {
            const meta = SPORT_META[item.type];
            const barWidth = stats.totalValue > 0 ? Math.min(100, item.percentageOfTotal) : 0;

            return (
              <div
                key={item.type}
                className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-4 sm:p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: `${meta.color}18`,
                        color: meta.color,
                      }}
                    >
                      <ActivityIcon type={item.type} className="w-5 h-5" />
                    </span>
                    <span className="text-sm font-semibold text-zinc-100 truncate">
                      {meta.label}
                    </span>
                  </div>
                </div>

                <div>
                  <p className="font-mono text-2xl font-semibold text-white tabular-nums leading-none">
                    {formatMetricNumber(item.value, stats.metric)}
                    <span className="text-xs font-sans font-normal text-zinc-400 ml-1">
                      {stats.unit}
                    </span>
                  </p>
                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                    <span>
                      {item.sessions} {item.sessions === 1 ? 'sesión' : 'sesiones'}
                    </span>
                    <span>{formatNumber(item.percentageOfTotal, 0)}%</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-[#0B0D11] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${barWidth}%`,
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

      {/* Annual Cumulative Line Chart */}
      <CumulativeChart
        metric={stats.metric}
        periodLabel={stats.periodLabel}
        spansMultipleYears={stats.spansMultipleYears}
        targetKm={challenge.targetKm}
        monthlyData={monthlyData}
      />

      {/* Recent Sessions Preview */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg font-semibold text-white">Últimas sesiones</h2>
          {recentActivities.length > 0 && (
            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors cursor-pointer"
            >
              Ver todo
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        {recentActivities.length === 0 ? (
          <div className="py-8 px-4 text-center rounded-xl bg-[#0B0D11] border border-dashed border-white/[0.1]">
            <p className="text-sm font-medium text-zinc-200">
              Aún no hay sesiones registradas
            </p>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              Añade tu primera actividad de bici, caminata, correr o cinta para empezar a mover las barras y el gráfico anual.
            </p>
            <button
              type="button"
              onClick={onOpenAdd}
              className="mt-4 inline-flex items-center gap-2 px-4 min-h-[42px] rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold hover:bg-sky-300 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              Registrar primera sesión
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {recentActivities.map((act) => {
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
                      style={{
                        backgroundColor: `${meta.color}18`,
                        color: meta.color,
                      }}
                    >
                      <ActivityIcon type={act.type} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm">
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
                    <div className="flex items-center gap-2 font-mono text-sm tabular-nums mr-1">
                      {act.distanceKm > 0 && (
                        <span
                          className={
                            isKcal
                              ? 'text-zinc-300 font-medium'
                              : 'text-white font-semibold'
                          }
                        >
                          {formatMetricCompact(act.distanceKm, 'km')}
                        </span>
                      )}
                      {act.distanceKm > 0 && act.calories && act.calories > 0 && (
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                      )}
                      {act.calories && act.calories > 0 && (
                        <span
                          className={
                            isKcal
                              ? 'text-amber-300 font-semibold'
                              : 'text-amber-300/90 font-medium'
                          }
                        >
                          {formatMetricCompact(act.calories, 'kcal')}
                        </span>
                      )}
                    </div>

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

      {/* Discreet Guides & Gear Entry Card */}
      <button
        type="button"
        onClick={() => onNavigate('gear')}
        className="w-full text-left rounded-2xl bg-[#12151C]/80 hover:bg-[#161A23] border border-white/[0.07] hover:border-white/[0.14] px-5 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-10 h-10 rounded-xl bg-sky-400/10 text-sky-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-5 h-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white">Guías y equipo recomendado</p>
            <p className="text-xs text-zinc-400 mt-0.5 truncate">
              Consejos prácticos para cumplir tu reto y selección por deporte.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 whitespace-nowrap shrink-0">
          Ver
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </span>
      </button>
    </div>
  );
}
