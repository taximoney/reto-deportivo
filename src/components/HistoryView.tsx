import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import {
  ACTIVITY_TYPES,
  type ActivityRecord,
  type ActivityType,
  MONTH_NAMES,
  SPORT_META,
} from '../types/challenge';
import {
  formatDateShort,
  formatKmCompact,
  formatMetricCompact,
  isDateInRange,
  parseISODate,
} from '../utils/dateAndStats';
import { ActivityIcon } from './ActivityIcon';

interface HistoryViewProps {
  startDate: string;
  endDate: string;
  periodLabel: string;
  activities: ActivityRecord[];
  onOpenAdd: () => void;
  onEditActivity: (activity: ActivityRecord) => void;
  onDeleteActivity: (id: string) => void;
}

export function HistoryView({
  startDate,
  endDate,
  periodLabel,
  activities,
  onOpenAdd,
  onEditActivity,
  onDeleteActivity,
}: HistoryViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | ActivityType>('all');
  const [monthFilter, setMonthFilter] = useState<string>('all'); // 'all' | '0'..'11'
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const sortedAndFiltered = useMemo(() => {
    return [...activities]
      .sort((a, b) => {
        if (b.date !== a.date) return b.date.localeCompare(a.date);
        return b.createdAt - a.createdAt;
      })
      .filter((act) => {
        if (typeFilter !== 'all' && act.type !== typeFilter) return false;
        if (monthFilter !== 'all') {
          const parsed = parseISODate(act.date);
          if (!parsed || parsed.month !== Number(monthFilter)) return false;
        }
        return true;
      });
  }, [activities, typeFilter, monthFilter]);

  const filteredKm = useMemo(
    () => sortedAndFiltered.reduce((acc, item) => acc + item.distanceKm, 0),
    [sortedAndFiltered]
  );

  const filteredKcal = useMemo(
    () => sortedAndFiltered.reduce((acc, item) => acc + (item.calories ?? 0), 0),
    [sortedAndFiltered]
  );

  const hasFilters = typeFilter !== 'all' || monthFilter !== 'all';

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white tracking-tight">
              Historial de sesiones
            </h1>
            <p className="text-sm text-zinc-400 mt-1 tabular-nums">
              {sortedAndFiltered.length}{' '}
              {sortedAndFiltered.length === 1 ? 'sesión' : 'sesiones'} ·{' '}
              <span className="font-mono text-zinc-200">{formatKmCompact(filteredKm)}</span>
              {filteredKcal > 0 && (
                <>
                  {' '}·{' '}
                  <span className="font-mono text-amber-300">
                    {formatMetricCompact(filteredKcal, 'kcal')}
                  </span>
                </>
              )}
              {hasFilters ? ' con los filtros aplicados' : ` en total (reto: ${periodLabel})`}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold hover:bg-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            Nueva sesión
          </button>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-4 border-t border-white/[0.07]">
          {/* Segmented activity filter buttons */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 -mx-1 px-1">
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === 'all'
                  ? 'bg-white text-[#0B0D11]'
                  : 'bg-[#0B0D11] text-zinc-400 hover:text-zinc-100 border border-white/[0.06]'
              }`}
            >
              Todas
            </button>
            {ACTIVITY_TYPES.map((actType) => {
              const meta = SPORT_META[actType];
              const active = typeFilter === actType;
              return (
                <button
                  key={actType}
                  type="button"
                  onClick={() => setTypeFilter(actType)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#1D2330] text-white'
                      : 'bg-[#0B0D11] text-zinc-400 hover:text-zinc-100 border-white/[0.06]'
                  }`}
                  style={active ? { borderColor: `${meta.color}88` } : undefined}
                >
                  <span style={{ color: meta.color }}>
                    <ActivityIcon type={actType} className="w-3.5 h-3.5" />
                  </span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>

          {/* Month selector */}
          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="history-month-filter" className="text-xs text-zinc-400 whitespace-nowrap">
              Mes:
            </label>
            <select
              id="history-month-filter"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="h-9 px-3 rounded-lg bg-[#0B0D11] border border-white/[0.1] text-xs font-medium text-zinc-200 focus:outline-none focus:border-sky-400 cursor-pointer"
            >
              <option value="all">Todos los meses</option>
              {MONTH_NAMES.map((name, idx) => (
                <option key={name} value={String(idx)}>
                  {name}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setMonthFilter('all');
                }}
                className="text-xs text-sky-400 hover:text-sky-300 px-2 py-1 whitespace-nowrap cursor-pointer"
              >
                Limpiar
              </button>
            )}
          </div>
        </div>
      </section>

      {/* List */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] overflow-hidden">
        {sortedAndFiltered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-sm font-medium text-zinc-200">
              {activities.length === 0
                ? 'Todavía no has registrado ninguna sesión'
                : 'No hay sesiones que coincidan con este filtro'}
            </p>
            <p className="text-xs text-zinc-400 mt-1 max-w-sm mx-auto">
              {activities.length === 0
                ? 'Pulsa «Nueva sesión» para anotar tu primera distancia en bici, caminata, correr o cinta.'
                : 'Prueba seleccionando otro tipo de actividad o volviendo a «Todos los meses».'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setMonthFilter('all');
                }}
                className="mt-4 inline-flex items-center min-h-[40px] px-4 rounded-xl border border-white/[0.12] text-xs font-medium text-white hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                Ver todas las sesiones
              </button>
            ) : (
              <button
                type="button"
                onClick={onOpenAdd}
                className="mt-4 inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold hover:bg-sky-300 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
                Añadir actividad
              </button>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {sortedAndFiltered.map((act) => {
              const meta = SPORT_META[act.type];
              const isConfirming = confirmDeleteId === act.id;
              const outsideChallengeRange = !isDateInRange(act.date, startDate, endDate);

              return (
                <li
                  key={act.id}
                  className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.015] transition-colors"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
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
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                        <span className="font-semibold text-white">{meta.label}</span>
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                        <span className="text-xs text-zinc-400 tabular-nums">
                          {formatDateShort(act.date)}
                        </span>
                        {outsideChallengeRange && (
                          <>
                            <span className="text-zinc-600" aria-hidden="true">·</span>
                            <span className="text-xs text-amber-300/90">
                              Fuera del reto
                            </span>
                          </>
                        )}
                      </div>
                      {act.notes && (
                        <p className="text-xs text-zinc-400 mt-1 break-words">{act.notes}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 pl-[54px] sm:pl-0 shrink-0">
                    <div className="flex items-center gap-2 font-mono text-sm sm:text-base tabular-nums mr-1">
                      {act.distanceKm > 0 && (
                        <span className="font-semibold text-white">
                          {formatMetricCompact(act.distanceKm, 'km')}
                        </span>
                      )}
                      {act.distanceKm > 0 && act.calories && act.calories > 0 && (
                        <span className="text-zinc-600" aria-hidden="true">·</span>
                      )}
                      {act.calories && act.calories > 0 && (
                        <span className="font-semibold text-amber-300">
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
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(act.id)}
                          aria-label={`Eliminar sesión de ${meta.label}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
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
