import { useEffect, useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  ACTIVITY_TYPES,
  type ActivityRecord,
  type ActivityType,
  SPORT_META,
} from '../types/challenge';
import {
  formatDateShort,
  formatNumber,
  getTodayISO,
  isDateInRange,
  parseISODate,
  parseKcalInput,
  parseKmInput,
} from '../utils/dateAndStats';
import { ActivityIcon } from './ActivityIcon';

interface ActivityModalProps {
  isOpen: boolean;
  startDate: string;
  endDate: string;
  editingActivity: ActivityRecord | null;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    date: string;
    type: ActivityType;
    distanceKm: number;
    calories?: number;
    notes?: string;
  }) => void;
  onDelete?: (id: string) => void;
}

const QUICK_ADD_PRESETS: Record<ActivityType, number[]> = {
  bici: [10, 25, 40, 60],
  caminata: [3, 5, 8, 12],
  correr: [5, 10, 15, 21.1],
  cinta: [3, 5, 8, 10],
};

export function ActivityModal({
  isOpen,
  startDate,
  endDate,
  editingActivity,
  onClose,
  onSave,
  onDelete,
}: ActivityModalProps) {
  const [date, setDate] = useState(getTodayISO());
  const [type, setType] = useState<ActivityType>('correr');
  const [distanceRaw, setDistanceRaw] = useState('');
  const [caloriesRaw, setCaloriesRaw] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const distanceRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    setConfirmDelete(false);
    if (editingActivity) {
      setDate(editingActivity.date);
      setType(editingActivity.type);
      setDistanceRaw(
        editingActivity.distanceKm > 0
          ? String(editingActivity.distanceKm).replace('.', ',')
          : ''
      );
      setCaloriesRaw(
        editingActivity.calories && editingActivity.calories > 0
          ? String(Math.round(editingActivity.calories))
          : ''
      );
      setNotes(editingActivity.notes ?? '');
    } else {
      setDate(getTodayISO());
      setType('correr');
      setDistanceRaw('');
      setCaloriesRaw('');
      setNotes('');
    }
    const timer = window.setTimeout(() => {
      distanceRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timer);
  }, [isOpen, editingActivity]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parsedDate = parseISODate(date);
  const isOutsideRange = parsedDate !== null && !isDateInRange(date, startDate, endDate);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parseISODate(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    const hasDistance = distanceRaw.trim().length > 0;
    const hasCalories = caloriesRaw.trim().length > 0;

    const km = hasDistance ? parseKmInput(distanceRaw) : 0;
    const kcal = hasCalories ? parseKcalInput(caloriesRaw) : 0;

    if (hasDistance && (!Number.isFinite(km) || km < 0)) {
      setError('Introduce una distancia válida en km.');
      return;
    }
    if (km > 1000) {
      setError('La distancia parece demasiado alta (máximo 1.000 km por sesión).');
      return;
    }
    if (hasCalories && (!Number.isFinite(kcal) || kcal < 0)) {
      setError('Introduce unas calorías válidas en kcal.');
      return;
    }
    if (kcal > 100_000) {
      setError('Las calorías parecen demasiado altas (máximo 100.000 kcal por sesión).');
      return;
    }
    if (km <= 0 && kcal <= 0) {
      setError('Introduce la distancia (km) o las calorías (kcal) de la sesión.');
      return;
    }

    onSave({
      id: editingActivity?.id,
      date,
      type,
      distanceKm: km > 0 ? Math.round(km * 100) / 100 : 0,
      calories: kcal > 0 ? Math.round(kcal) : undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  const activeMeta = SPORT_META[type];
  const presets = QUICK_ADD_PRESETS[type];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-xs animate-fade-in p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="activity-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-lg rounded-t-3xl md:rounded-2xl bg-[#12151C] border border-white/[0.09] shadow-2xl shadow-black/60 animate-sheet-up max-h-[92dvh] flex flex-col">
        {/* Mobile grab handle */}
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        {/* Header */}
        <div className="px-6 pt-3 md:pt-5 pb-4 flex items-center justify-between border-b border-white/[0.07] shrink-0">
          <h2 id="activity-modal-title" className="font-display text-lg font-semibold text-white">
            {editingActivity ? 'Editar sesión' : 'Registrar actividad'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Sport Selector */}
          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-2.5">
              Tipo de actividad
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ACTIVITY_TYPES.map((actType) => {
                const meta = SPORT_META[actType];
                const selected = type === actType;
                return (
                  <button
                    key={actType}
                    type="button"
                    onClick={() => {
                      setType(actType);
                      setError(null);
                    }}
                    className={`min-h-[52px] px-3 py-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-sm font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                      selected
                        ? 'bg-[#1B202B] text-white border-white/25'
                        : 'bg-[#0E1117] text-zinc-400 border-white/[0.07] hover:text-zinc-200 hover:border-white/15'
                    }`}
                    style={
                      selected
                        ? {
                            borderColor: `${meta.color}99`,
                            boxShadow: `inset 0 0 0 1px ${meta.color}33`,
                          }
                        : undefined
                    }
                  >
                    <span style={{ color: selected ? meta.color : undefined }}>
                      <ActivityIcon type={actType} className="w-5 h-5" />
                    </span>
                    <span className="text-xs leading-none">{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Distance + Calories */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="activity-distance" className="block text-xs font-medium text-zinc-400 mb-2">
                Distancia (km) <span className="text-zinc-500">(opcional si pones kcal)</span>
              </label>
              <div className="relative">
                <input
                  ref={distanceRef}
                  id="activity-distance"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ej. 8,5"
                  value={distanceRaw}
                  onChange={(e) => {
                    setDistanceRaw(e.target.value);
                    setError(null);
                  }}
                  className="w-full h-12 pl-4 pr-12 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white font-mono text-lg tabular-nums placeholder:text-zinc-600 focus:outline-none focus:border-sky-400 transition-colors"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500">
                  km
                </span>
              </div>
              {/* Quick distance presets */}
              <div className="flex items-center gap-1.5 mt-2">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setDistanceRaw(String(val).replace('.', ','));
                      setError(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] text-zinc-300 font-mono text-xs tabular-nums transition-colors cursor-pointer"
                  >
                    {val % 1 === 0 ? val : formatNumber(val, 1)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="activity-calories" className="block text-xs font-medium text-zinc-400 mb-2">
                Calorías <span className="text-zinc-500">(opcional)</span>
              </label>
              <div className="relative">
                <input
                  id="activity-calories"
                  type="text"
                  inputMode="numeric"
                  placeholder="Ej. 450"
                  value={caloriesRaw}
                  onChange={(e) => {
                    setCaloriesRaw(e.target.value);
                    setError(null);
                  }}
                  className="w-full h-12 pl-4 pr-14 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white font-mono text-lg tabular-nums placeholder:text-zinc-600 focus:outline-none focus:border-amber-400 transition-colors"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-amber-400/80">
                  kcal
                </span>
              </div>
              {/* Quick kcal presets */}
              <div className="flex items-center gap-1.5 mt-2">
                {[250, 400, 600, 850].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => {
                      setCaloriesRaw(String(val));
                      setError(null);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-amber-400/15 text-zinc-300 hover:text-amber-200 font-mono text-xs tabular-nums transition-colors cursor-pointer"
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Date */}
          <div>
            <label htmlFor="activity-date" className="block text-xs font-medium text-zinc-400 mb-2">
              Fecha
            </label>
            <input
              id="activity-date"
              type="date"
              value={date}
              onChange={(e) => {
                setDate(e.target.value);
                setError(null);
              }}
              className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
            />
            {isOutsideRange && (
              <p className="mt-2 text-xs text-amber-300/90 leading-snug">
                Fuera del reto activo ({formatDateShort(startDate)} – {formatDateShort(endDate)}). Se guardará igualmente en el historial y en Calorías.
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="activity-notes" className="block text-xs font-medium text-zinc-400 mb-2">
              Notas breves <span className="text-zinc-500">(opcional)</span>
            </label>
            <input
              id="activity-notes"
              type="text"
              maxLength={180}
              placeholder="Ej. Ruta por el parque, buenas sensaciones"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-sky-400 transition-colors"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          {/* Actions */}
          <div className="pt-2 pb-2 md:pb-0 space-y-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 sm:flex-none sm:px-5 h-12 rounded-xl border border-white/[0.1] text-zinc-300 hover:text-white hover:bg-white/[0.04] text-sm font-medium transition-colors cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="flex-1 h-12 rounded-xl text-[#0B0D11] text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer"
                style={{ backgroundColor: activeMeta.color }}
              >
                {editingActivity ? 'Guardar cambios' : 'Guardar actividad'}
              </button>
            </div>

            {editingActivity && onDelete && (
              <div className="pt-3 border-t border-white/[0.07]">
                {confirmDelete ? (
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5">
                    <span className="text-xs text-rose-200">
                      ¿Eliminar esta sesión?
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onDelete(editingActivity.id);
                          onClose();
                        }}
                        className="min-h-[34px] px-3 rounded-lg bg-rose-500 text-white text-xs font-semibold hover:bg-rose-400 transition-colors cursor-pointer"
                      >
                        Eliminar
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="min-h-[34px] px-2.5 rounded-lg border border-white/[0.12] text-zinc-200 text-xs hover:bg-white/[0.05] transition-colors cursor-pointer"
                      >
                        No
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 rounded-xl text-rose-300 hover:bg-rose-500/10 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                    Eliminar esta sesión
                  </button>
                )}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
