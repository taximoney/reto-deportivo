import { useEffect, useMemo, useState } from 'react';
import { Flame, Route, X } from 'lucide-react';
import type { ChallengeConfig, ChallengeMetric } from '../types/challenge';
import {
  addMonthsToISO,
  diffDaysInclusive,
  formatMetricPace,
  getChallengeMonths,
  getDefaultTitle,
  getTodayISO,
  parseISODate,
  parseKcalInput,
  parseKmInput,
  shiftDaysISO,
} from '../utils/dateAndStats';

interface ChallengeModalProps {
  isOpen: boolean;
  editingChallenge: ChallengeConfig | null;
  defaultMetric?: ChallengeMetric;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    title: string;
    metric: ChallengeMetric;
    targetValue: number;
    startDate: string;
    endDate: string;
  }) => void;
}

export function ChallengeModal({
  isOpen,
  editingChallenge,
  defaultMetric = 'km',
  onClose,
  onSave,
}: ChallengeModalProps) {
  const [metric, setMetric] = useState<ChallengeMetric>(defaultMetric);
  const [title, setTitle] = useState('');
  const [targetRaw, setTargetRaw] = useState('');
  const [startDate, setStartDate] = useState(getTodayISO());
  const [endDate, setEndDate] = useState(`${new Date().getFullYear() + 1}-12-31`);
  const [error, setError] = useState<string | null>(null);

  const todayISO = getTodayISO();
  const nextYear = new Date().getFullYear() + 1;

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingChallenge) {
      setMetric(editingChallenge.metric);
      setTitle(editingChallenge.title);
      setTargetRaw(
        editingChallenge.metric === 'kcal'
          ? String(Math.round(editingChallenge.targetKm))
          : String(editingChallenge.targetKm).replace('.', ',')
      );
      setStartDate(editingChallenge.startDate);
      setEndDate(editingChallenge.endDate);
    } else {
      setMetric(defaultMetric);
      setTitle('');
      setTargetRaw(defaultMetric === 'kcal' ? '100000' : '1000');
      setStartDate(todayISO);
      setEndDate(`${nextYear}-12-31`);
    }
  }, [isOpen, editingChallenge, defaultMetric, todayISO, nextYear]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const preview = useMemo(() => {
    const val = metric === 'kcal' ? parseKcalInput(targetRaw) : parseKmInput(targetRaw);
    if (!parseISODate(startDate) || !parseISODate(endDate) || endDate < startDate) {
      return null;
    }
    const days = diffDaysInclusive(startDate, endDate);
    const monthsList = getChallengeMonths(startDate, endDate);
    const eqMonths = Math.max(
      1 / 31,
      monthsList.reduce((acc, m) => acc + m.monthWeight, 0)
    );
    const valid = Number.isFinite(val) && val > 0;
    return {
      days,
      eqMonths,
      daily: valid ? val / days : null,
      monthly: valid ? val / eqMonths : null,
    };
  }, [metric, targetRaw, startDate, endDate]);

  if (!isOpen) return null;

  const handleSwitchMetric = (next: ChallengeMetric) => {
    if (next === metric) return;
    setMetric(next);
    setError(null);
    if (!editingChallenge) {
      setTargetRaw(next === 'kcal' ? '100000' : '1000');
    }
  };

  const applyPreset = (s: string, e: string) => {
    setStartDate(s);
    setEndDate(e);
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = metric === 'kcal' ? parseKcalInput(targetRaw) : parseKmInput(targetRaw);
    const maxVal = metric === 'kcal' ? 10_000_000 : 100_000;

    if (!Number.isFinite(val) || val <= 0 || val > maxVal) {
      setError(
        metric === 'kcal'
          ? 'Introduce un objetivo de calorías mayor que 0 kcal.'
          : 'Introduce una distancia objetivo mayor que 0 km.'
      );
      return;
    }
    if (!parseISODate(startDate) || !parseISODate(endDate)) {
      setError('Selecciona fechas de inicio y fin válidas.');
      return;
    }
    if (endDate < startDate) {
      setError('La fecha de fin debe ser igual o posterior a la de inicio.');
      return;
    }
    if (getChallengeMonths(startDate, endDate).length > 60) {
      setError('La duración máxima de un reto es de 60 meses.');
      return;
    }

    const cleanVal = metric === 'kcal' ? Math.round(val) : Math.round(val * 100) / 100;
    const cleanTitle = title.trim() || getDefaultTitle(cleanVal, startDate, endDate, metric);

    onSave({
      id: editingChallenge?.id,
      title: cleanTitle,
      metric,
      targetValue: cleanVal,
      startDate,
      endDate,
    });
    onClose();
  };

  const accentColor = metric === 'kcal' ? '#FBBF24' : '#38BDF8';
  const unit = metric === 'kcal' ? 'kcal' : 'km';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/70 backdrop-blur-xs animate-fade-in p-0 md:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full md:max-w-lg rounded-t-3xl md:rounded-2xl bg-[#12151C] border border-white/[0.09] shadow-2xl shadow-black/60 animate-sheet-up max-h-[92dvh] flex flex-col">
        <div className="md:hidden pt-3 pb-1 flex justify-center shrink-0">
          <span className="w-10 h-1 rounded-full bg-white/20" aria-hidden="true" />
        </div>

        <div className="px-6 pt-3 md:pt-5 pb-4 flex items-center justify-between border-b border-white/[0.07] shrink-0">
          <h2 id="challenge-modal-title" className="font-display text-lg font-semibold text-white">
            {editingChallenge ? 'Editar reto' : 'Crear nuevo reto'}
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

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {/* Metric Selector: km or kcal */}
          <div>
            <span className="block text-xs font-medium text-zinc-400 mb-2.5">Tipo de reto</span>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleSwitchMetric('km')}
                className={`min-h-[52px] px-4 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-medium transition-all cursor-pointer ${
                  metric === 'km'
                    ? 'bg-[#1B202B] text-white border-sky-400/70'
                    : 'bg-[#0E1117] text-zinc-400 border-white/[0.07] hover:text-zinc-200 hover:border-white/15'
                }`}
              >
                <Route
                  className="w-4 h-4"
                  style={{ color: metric === 'km' ? '#38BDF8' : undefined }}
                  aria-hidden="true"
                />
                <span>Kilómetros (km)</span>
              </button>

              <button
                type="button"
                onClick={() => handleSwitchMetric('kcal')}
                className={`min-h-[52px] px-4 py-2.5 rounded-xl border flex items-center justify-center gap-2 text-sm font-medium transition-all cursor-pointer ${
                  metric === 'kcal'
                    ? 'bg-[#1B202B] text-white border-amber-400/70'
                    : 'bg-[#0E1117] text-zinc-400 border-white/[0.07] hover:text-zinc-200 hover:border-white/15'
                }`}
              >
                <Flame
                  className="w-4 h-4"
                  style={{ color: metric === 'kcal' ? '#FBBF24' : undefined }}
                  aria-hidden="true"
                />
                <span>Calorías (kcal)</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-challenge-target" className="block text-xs font-medium text-zinc-400 mb-2">
                Objetivo ({unit})
              </label>
              <div className="relative">
                <input
                  id="new-challenge-target"
                  type="text"
                  inputMode={metric === 'kcal' ? 'numeric' : 'decimal'}
                  placeholder={metric === 'kcal' ? 'Ej. 100000' : 'Ej. 1500'}
                  value={targetRaw}
                  onChange={(e) => {
                    setTargetRaw(e.target.value);
                    setError(null);
                  }}
                  className="w-full h-12 pl-4 pr-14 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white font-mono text-base tabular-nums placeholder:text-zinc-600 focus:outline-none focus:border-sky-400 transition-colors"
                />
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xs font-medium text-zinc-500">
                  {unit}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="new-challenge-title" className="block text-xs font-medium text-zinc-400 mb-2">
                Nombre <span className="text-zinc-500">(opcional)</span>
              </label>
              <input
                id="new-challenge-title"
                type="text"
                maxLength={80}
                placeholder={metric === 'kcal' ? 'Ej. Quemar 100k kcal' : 'Ej. Verano activo'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-12 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="new-challenge-start" className="block text-xs font-medium text-zinc-400 mb-2">
                Fecha de inicio
              </label>
              <input
                id="new-challenge-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>
            <div>
              <label htmlFor="new-challenge-end" className="block text-xs font-medium text-zinc-400 mb-2">
                Fecha de fin
              </label>
              <input
                id="new-challenge-end"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setError(null);
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>
          </div>

          {/* Quick presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 mr-0.5">Atajos:</span>
            <button
              type="button"
              onClick={() => applyPreset(todayISO, shiftDaysISO(todayISO, 29))}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              30 días
            </button>
            <button
              type="button"
              onClick={() => applyPreset(todayISO, `${nextYear}-12-31`)}
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              Hoy – fin {nextYear}
            </button>
            <button
              type="button"
              onClick={() =>
                applyPreset(todayISO, shiftDaysISO(addMonthsToISO(todayISO, 12), -1))
              }
              className="px-2.5 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              12 meses
            </button>
          </div>

          {preview && (
            <div className="px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06] flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-400 tabular-nums">
              <span>
                {preview.days} {preview.days === 1 ? 'día' : 'días'}
              </span>
              {preview.daily !== null && preview.monthly !== null && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span>
                    Media inicial:{' '}
                    <strong className="font-mono font-medium text-zinc-200">
                      {formatMetricPace(preview.daily, metric)} {unit}/día
                    </strong>{' '}
                    ·{' '}
                    <strong className="font-mono font-medium text-zinc-200">
                      {formatMetricPace(preview.monthly, metric)} {unit}/mes
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}

          {error && (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="pt-2 pb-2 md:pb-0 flex items-center gap-3">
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
              style={{ backgroundColor: accentColor }}
            >
              {editingChallenge ? 'Guardar reto' : 'Crear reto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
