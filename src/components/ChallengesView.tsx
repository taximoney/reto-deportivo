import { useState } from 'react';
import {
  ArrowUpRight,
  Flame,
  Pencil,
  Plus,
  Route,
  Settings2,
  Trash2,
} from 'lucide-react';
import {
  type ActivityRecord,
  CALORIE_ACCENT,
  type ChallengeConfig,
} from '../types/challenge';
import {
  computeDashboardStats,
  formatMetricNumber,
  formatMetricPace,
  formatNumber,
} from '../utils/dateAndStats';

interface ChallengesViewProps {
  challenges: ChallengeConfig[];
  activeChallengeId: string;
  activities: ActivityRecord[];
  onSelectChallenge: (challengeId: string) => void;
  onOpenCreate: (defaultMetric?: 'km' | 'kcal') => void;
  onOpenEdit: (challenge: ChallengeConfig) => void;
  onDeleteChallenge: (challengeId: string) => void;
  onOpenSettings: () => void;
}

export function ChallengesView({
  challenges,
  activeChallengeId,
  activities,
  onSelectChallenge,
  onOpenCreate,
  onOpenEdit,
  onDeleteChallenge,
  onOpenSettings,
}: ChallengesViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Tus retos
            </h1>
            <p className="text-sm text-zinc-400 mt-1">
              Crea tantos retos como quieras en kilómetros (km) o en calorías (kcal) y elige cuál ver en el panel principal.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenSettings}
              className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl border border-white/[0.1] text-xs font-medium text-zinc-200 hover:bg-white/[0.05] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Settings2 className="w-4 h-4 text-zinc-400" aria-hidden="true" />
              Ajustes
            </button>
            <button
              type="button"
              onClick={() => onOpenCreate('km')}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold hover:bg-sky-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              Crear reto
            </button>
          </div>
        </div>
      </section>

      {/* Challenges Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {challenges.map((ch) => {
          const chStats = computeDashboardStats(ch, activities);
          const isActive = ch.id === activeChallengeId;
          const isKcal = ch.metric === 'kcal';
          const accent = isKcal ? CALORIE_ACCENT : '#38BDF8';
          const pct = Math.min(100, Math.max(0, chStats.progressPct));
          const isConfirming = confirmDeleteId === ch.id;
          const canDelete = challenges.length > 1;

          return (
            <article
              key={ch.id}
              className={`rounded-2xl bg-[#12151C] border p-5 sm:p-6 flex flex-col justify-between gap-5 transition-colors ${
                isActive ? 'border-white/25' : 'border-white/[0.08]'
              }`}
              style={isActive ? { borderColor: `${accent}80` } : undefined}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs font-medium">
                      <span
                        className="inline-flex items-center gap-1"
                        style={{ color: accent }}
                      >
                        {isKcal ? (
                          <Flame className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <Route className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                        {isKcal ? 'Calorías' : 'Kilómetros'}
                      </span>
                      <span className="text-zinc-600" aria-hidden="true">·</span>
                      <span className="text-zinc-400 truncate">{chStats.periodLabel}</span>
                      {isActive && (
                        <>
                          <span className="text-zinc-600" aria-hidden="true">·</span>
                          <span className="text-white font-semibold">Activo</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-semibold text-white mt-1 truncate">
                      {ch.title}
                    </h2>
                  </div>

                  <span className="font-mono text-sm font-semibold text-white tabular-nums shrink-0">
                    {formatNumber(chStats.progressPct, 1)}%
                  </span>
                </div>

                {/* Progress Bar */}
                <div className="mt-4 h-2.5 w-full rounded-full bg-[#0B0D11] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${pct}%`, backgroundColor: accent }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 tabular-nums">
                  <span className="font-mono text-base font-semibold text-white">
                    {formatMetricNumber(chStats.totalValue, ch.metric)}{' '}
                    <span className="text-xs font-sans font-normal text-zinc-400">
                      / {formatMetricNumber(chStats.targetValue, ch.metric)} {chStats.unit}
                    </span>
                  </span>
                  <span className="text-xs text-zinc-400">
                    {chStats.phase === 'after' || chStats.remainingValue <= 0
                      ? chStats.remainingValue <= 0
                        ? 'Completado'
                        : 'Finalizado'
                      : `${formatMetricPace(chStats.monthlyPaceNeeded, ch.metric)} ${chStats.unit}/mes`}
                  </span>
                </div>
              </div>

              {/* Card Actions */}
              <div className="pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                {isConfirming ? (
                  <div className="w-full flex items-center justify-between gap-2">
                    <span className="text-xs text-rose-200">¿Eliminar este reto?</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteChallenge(ch.id);
                          setConfirmDeleteId(null);
                        }}
                        className="min-h-[36px] px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400 cursor-pointer"
                      >
                        Eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="min-h-[36px] px-2.5 rounded-lg border border-white/[0.1] text-zinc-300 text-xs hover:bg-white/[0.05] cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectChallenge(ch.id)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium transition-colors cursor-pointer"
                    >
                      {isActive ? 'Ver resumen' : 'Activar reto'}
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onOpenEdit(ch)}
                        aria-label={`Editar reto ${ch.title}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(ch.id)}
                          aria-label={`Eliminar reto ${ch.title}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </section>

      {/* Quick shortcut card for Calorie challenge if none exists yet */}
      {!challenges.some((c) => c.metric === 'kcal') && (
        <section className="rounded-2xl bg-[#12151C] border border-dashed border-amber-400/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-400/15 text-amber-300 flex items-center justify-center shrink-0">
              <Flame className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-white">
                ¿Quieres un reto basado en calorías?
              </p>
              <p className="text-xs text-zinc-400 mt-0.5">
                Define un objetivo en kcal con sus propias fechas y hitos mensuales.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenCreate('kcal')}
            className="min-h-[40px] px-4 rounded-xl bg-amber-400 text-[#0B0D11] text-xs font-semibold hover:bg-amber-300 transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
          >
            Crear reto de calorías
          </button>
        </section>
      )}
    </div>
  );
}
