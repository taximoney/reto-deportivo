import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Pencil,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import type { ChallengeConfig } from '../types/challenge';
import {
  type DashboardStats,
  type MonthlySummaryItem,
  formatMetricCompact,
  formatMetricNumber,
  formatNumber,
  parseKcalInput,
  parseKmInput,
} from '../utils/dateAndStats';

interface MilestonesViewProps {
  challenge: ChallengeConfig;
  stats: DashboardStats;
  monthlyData: MonthlySummaryItem[];
  onUpdateMonthTarget: (monthKey: string, targetKm: number | null) => void;
  onResetMonthlyTargets: () => void;
  onToggleDynamicMode: (enabled: boolean) => void;
}

export function MilestonesView({
  challenge,
  stats,
  monthlyData,
  onUpdateMonthTarget,
  onResetMonthlyTargets,
  onToggleDynamicMode,
}: MilestonesViewProps) {
  const [editingMonthKey, setEditingMonthKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [editError, setEditError] = useState<string | null>(null);

  const monthCount = Math.max(1, monthlyData.length);
  const isKcal = stats.metric === 'kcal';
  const eqMonthsLabel =
    Math.abs(stats.equivalentMonths - Math.round(stats.equivalentMonths)) < 0.05
      ? String(Math.round(stats.equivalentMonths))
      : formatNumber(stats.equivalentMonths, 1);
  const autoTarget = stats.idealMonthlyAvg;
  const isDynamic = challenge.dynamicMonthlyTargets !== false;
  const customCount = monthlyData.filter((m) => m.isCustomTarget).length;
  const sumMonthlyTargets = monthlyData.reduce((acc, m) => acc + m.targetKm, 0);
  const targetDiff = sumMonthlyTargets - challenge.targetKm;
  const completedCount = monthlyData.filter((m) => m.status === 'completed').length;
  const monthlyDiff = stats.monthlyPaceNeeded - stats.idealMonthlyAvg;

  const startEdit = (item: MonthlySummaryItem) => {
    setEditingMonthKey(item.key);
    setEditValue(
      isKcal
        ? String(Math.round(item.targetKm))
        : new Intl.NumberFormat('es-ES', {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
            useGrouping: false,
          }).format(Math.round(item.targetKm * 100) / 100)
    );
    setEditError(null);
  };

  const cancelEdit = () => {
    setEditingMonthKey(null);
    setEditValue('');
    setEditError(null);
  };

  const saveEdit = (monthKey: string) => {
    const val = isKcal ? parseKcalInput(editValue) : parseKmInput(editValue);
    const maxAllowed = isKcal ? 5_000_000 : 50_000;
    if (!Number.isFinite(val) || val < 0 || val > maxAllowed) {
      setEditError('Valor inválido');
      return;
    }
    onUpdateMonthTarget(monthKey, isKcal ? Math.round(val) : Math.round(val * 100) / 100);
    cancelEdit();
  };

  return (
    <div className="space-y-6">
      {/* Header summary */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Objetivos por mes
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              {challenge.title} · {stats.periodLabel} ·{' '}
              {isDynamic
                ? `La media y los meses pendientes se recalculan según tus ${stats.unit} registrados.`
                : `Objetivo fijo de ${formatMetricCompact(autoTarget, stats.metric)}/mes salvo los meses que edites.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {/* Segmented toggle: Dinámico vs Fijo */}
            <div
              role="group"
              aria-label="Modo de cálculo mensual"
              className="inline-flex items-center p-1 rounded-xl bg-[#0B0D11] border border-white/[0.08]"
            >
              <button
                type="button"
                onClick={() => onToggleDynamicMode(true)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  isDynamic
                    ? isKcal
                      ? 'bg-amber-400 text-[#0B0D11] font-semibold'
                      : 'bg-sky-400 text-[#0B0D11] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Recalculado
              </button>
              <button
                type="button"
                onClick={() => onToggleDynamicMode(false)}
                className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  !isDynamic
                    ? 'bg-white text-[#0B0D11] font-semibold'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                Proporcional
              </button>
            </div>

            {customCount > 0 && (
              <button
                type="button"
                onClick={onResetMonthlyTargets}
                className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl border border-white/[0.1] text-xs font-medium text-zinc-200 hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Restaurar meses
              </button>
            )}
          </div>
        </div>

        {/* Live Recalculated Monthly Summary Strip */}
        <div className="mt-5 pt-4 border-t border-white/[0.07] grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06]">
            <p className="text-xs text-zinc-400">
              Media inicial ({eqMonthsLabel} {Math.abs(stats.equivalentMonths - 1) < 0.05 ? 'mes' : 'meses'})
            </p>
            <p className="font-mono text-lg font-semibold text-zinc-200 tabular-nums mt-0.5">
              {formatMetricCompact(stats.idealMonthlyAvg, stats.metric)}/mes
            </p>
          </div>

          <div
            className={`px-4 py-3 rounded-xl bg-[#0B0D11] border ${
              isKcal ? 'border-amber-400/25' : 'border-sky-400/25'
            }`}
          >
            <p className="text-xs text-zinc-400">
              Media mensual necesaria
              {stats.monthsRemaining > 0 && stats.remainingValue > 0
                ? ` (${
                    Math.abs(stats.monthsRemaining - Math.round(stats.monthsRemaining)) < 0.05
                      ? Math.round(stats.monthsRemaining)
                      : formatNumber(stats.monthsRemaining, 1)
                  } ${Math.abs(stats.monthsRemaining - 1) < 0.05 ? 'mes' : 'meses'})`
                : ''}
            </p>
            <div className="flex items-baseline gap-2 flex-wrap mt-0.5">
              <p className="font-mono text-lg font-semibold text-white tabular-nums">
                {stats.phase === 'after' || stats.remainingValue <= 0
                  ? `0 ${stats.unit}/mes`
                  : `${formatMetricCompact(stats.monthlyPaceNeeded, stats.metric)}/mes`}
              </p>
              {stats.phase !== 'after' &&
                stats.remainingValue > 0 &&
                Math.abs(monthlyDiff) >= (isKcal ? 1 : 0.1) && (
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      monthlyDiff < 0 ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    ({monthlyDiff < 0 ? '' : '+'}
                    {formatMetricNumber(monthlyDiff, stats.metric)})
                  </span>
                )}
            </div>
          </div>

          <div className="px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06]">
            <p className="text-xs text-zinc-400">Meses completados</p>
            <p className="font-mono text-lg font-semibold text-white tabular-nums mt-0.5">
              {completedCount} / {monthCount}
            </p>
          </div>
        </div>

        {!isDynamic && Math.abs(targetDiff) > (isKcal ? 5 : 0.5) && (
          <p className="mt-3 text-xs text-amber-300 tabular-nums">
            La suma de tus objetivos mensuales ({formatMetricCompact(sumMonthlyTargets, stats.metric)}) difiere en{' '}
            {targetDiff > 0
              ? `+${formatMetricCompact(targetDiff, stats.metric)}`
              : formatMetricCompact(targetDiff, stats.metric)}{' '}
            del objetivo del reto ({formatMetricCompact(challenge.targetKm, stats.metric)}).
          </p>
        )}
      </section>

      {/* Months Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {monthlyData.map((item) => {
          const isEditing = editingMonthKey === item.key;
          const clampedPct = Math.min(100, Math.max(0, item.progressPct));

          const statusMeta =
            item.status === 'completed'
              ? { label: 'Completado', textClass: 'text-emerald-300', barColor: '#34D399', icon: CheckCircle2 }
              : item.status === 'in_progress'
              ? {
                  label: 'En curso',
                  textClass: isKcal ? 'text-amber-300' : 'text-sky-300',
                  barColor: isKcal ? '#FBBF24' : '#38BDF8',
                  icon: Timer,
                }
              : { label: 'Pendiente', textClass: 'text-zinc-400', barColor: '#3F3F46', icon: Clock };

          const StatusIcon = statusMeta.icon;

          return (
            <article
              key={item.key}
              className={`rounded-2xl bg-[#12151C] border p-4 sm:p-5 flex flex-col justify-between gap-4 transition-colors ${
                item.isCurrentMonth
                  ? isKcal
                    ? 'border-amber-400/40'
                    : 'border-sky-400/40'
                  : item.status === 'completed'
                  ? 'border-emerald-400/25'
                  : 'border-white/[0.08]'
              }`}
            >
              {/* Top Row */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-semibold text-white">
                    {item.name}
                    {stats.spansMultipleYears && (
                      <span className="ml-1.5 text-xs font-sans font-normal text-zinc-400 tabular-nums">
                        {item.year}
                      </span>
                    )}
                    {item.isCurrentMonth && (
                      <span
                        className={`ml-2 text-[11px] font-sans font-medium ${
                          isKcal ? 'text-amber-400' : 'text-sky-400'
                        }`}
                      >
                        Actual
                      </span>
                    )}
                  </h2>
                  <div className={`mt-1 flex items-center gap-1.5 text-xs font-medium ${statusMeta.textClass}`}>
                    <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>{statusMeta.label}</span>
                  </div>
                </div>

                {!isEditing && (
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    aria-label={`Editar objetivo de ${item.name}`}
                    className="min-h-[36px] min-w-[36px] -mr-1.5 -mt-1 flex items-center justify-center rounded-lg text-zinc-500 hover:text-zinc-100 hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Inline Target Editor */}
              {isEditing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    saveEdit(item.key);
                  }}
                  className="space-y-2"
                >
                  <label className="block text-xs text-zinc-400">
                    Objetivo mensual ({stats.unit})
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      inputMode={isKcal ? 'numeric' : 'decimal'}
                      autoFocus
                      value={editValue}
                      onChange={(e) => {
                        setEditValue(e.target.value);
                        setEditError(null);
                      }}
                      className={`flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#0B0D11] border text-white font-mono text-sm tabular-nums focus:outline-none ${
                        isKcal ? 'border-amber-400/60' : 'border-sky-400/60'
                      }`}
                    />
                    <button
                      type="submit"
                      aria-label="Guardar objetivo mensual"
                      className={`h-10 w-10 rounded-lg text-[#0B0D11] flex items-center justify-center cursor-pointer shrink-0 ${
                        isKcal
                          ? 'bg-amber-400 hover:bg-amber-300'
                          : 'bg-sky-400 hover:bg-sky-300'
                      }`}
                    >
                      <Check className="w-4 h-4" strokeWidth={2.5} />
                    </button>
                    <button
                      type="button"
                      onClick={cancelEdit}
                      aria-label="Cancelar"
                      className="h-10 w-10 rounded-lg border border-white/[0.1] text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {editError && <p className="text-xs text-rose-300">{editError}</p>}
                  {item.isCustomTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateMonthTarget(item.key, null);
                        cancelEdit();
                      }}
                      className="text-[11px] text-zinc-400 hover:text-zinc-200 underline underline-offset-2 cursor-pointer"
                    >
                      Volver al cálculo automático ({formatMetricCompact(item.baseTargetKm, stats.metric)})
                    </button>
                  )}
                </form>
              ) : (
                <div>
                  <div className="flex items-baseline justify-between gap-2 tabular-nums">
                    <span className="font-mono text-xl font-semibold text-white">
                      {formatMetricNumber(item.actualKm, stats.metric)}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono">
                      / {formatMetricCompact(item.targetKm, stats.metric)}
                    </span>
                  </div>

                  {/* Mini progress bar */}
                  <div className="mt-2.5 h-2 w-full rounded-full bg-[#0B0D11] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${clampedPct}%`,
                        backgroundColor: statusMeta.barColor,
                      }}
                    />
                  </div>

                  <div className="mt-2 flex items-center justify-between text-xs text-zinc-400 tabular-nums">
                    <span>
                      {item.sessions} {item.sessions === 1 ? 'sesión' : 'sesiones'}
                      {item.isPartialMonth ? ` · ${item.activeDays}/${item.daysInMonth} días` : ''}
                      {item.isCustomTarget
                        ? ' · Manual'
                        : item.isRecalculated
                        ? ' · Recalculado'
                        : ''}
                    </span>
                    <span className="font-mono font-medium text-zinc-300">
                      {formatNumber(item.progressPct, 0)}%
                    </span>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </section>
    </div>
  );
}
