import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Download, RotateCcw, Target, Upload } from 'lucide-react';
import type {
  AppDataState,
  ChallengeConfig,
  ChallengeMetric,
  NavTab,
} from '../types/challenge';
import {
  addMonthsToISO,
  diffDaysInclusive,
  formatMetricCompact,
  formatMetricPace,
  formatNumber,
  getChallengeMonths,
  getDefaultTitle,
  getMetricUnit,
  getTodayISO,
  parseISODate,
  parseKcalInput,
  parseKmInput,
  shiftDaysISO,
} from '../utils/dateAndStats';
import { exportAppDataJSON, validateAppData } from '../utils/storage';

interface SettingsViewProps {
  data: AppDataState;
  onUpdateChallenge: (challenge: ChallengeConfig) => void;
  onImportData: (newData: AppDataState) => void;
  onResetAll: () => void;
  onNotify: (text: string, tone?: 'success' | 'info') => void;
  onNavigate: (tab: NavTab) => void;
}

export function SettingsView({
  data,
  onUpdateChallenge,
  onImportData,
  onResetAll,
  onNotify,
  onNavigate,
}: SettingsViewProps) {
  const [title, setTitle] = useState(data.challenge.title);
  const [metric, setMetric] = useState<ChallengeMetric>(data.challenge.metric);
  const [targetRaw, setTargetRaw] = useState(
    data.challenge.metric === 'kcal'
      ? String(Math.round(data.challenge.targetKm))
      : String(data.challenge.targetKm).replace('.', ',')
  );
  const [startDate, setStartDate] = useState(data.challenge.startDate);
  const [endDate, setEndDate] = useState(data.challenge.endDate);
  const [formError, setFormError] = useState<string | null>(null);

  const [pendingImport, setPendingImport] = useState<AppDataState | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTitle(data.challenge.title);
    setMetric(data.challenge.metric);
    setTargetRaw(
      data.challenge.metric === 'kcal'
        ? String(Math.round(data.challenge.targetKm))
        : String(data.challenge.targetKm).replace('.', ',')
    );
    setStartDate(data.challenge.startDate);
    setEndDate(data.challenge.endDate);
  }, [
    data.challenge.id,
    data.challenge.title,
    data.challenge.metric,
    data.challenge.targetKm,
    data.challenge.startDate,
    data.challenge.endDate,
  ]);

  const unit = getMetricUnit(metric);
  const isKcal = metric === 'kcal';

  const previewSummary = useMemo(() => {
    const targetValue = isKcal ? parseKcalInput(targetRaw) : parseKmInput(targetRaw);
    if (!parseISODate(startDate) || !parseISODate(endDate) || endDate < startDate) {
      return null;
    }
    const days = diffDaysInclusive(startDate, endDate);
    const monthsList = getChallengeMonths(startDate, endDate);
    const equivalentMonths = Math.max(
      1 / 31,
      monthsList.reduce((acc, m) => acc + m.monthWeight, 0)
    );
    const validTarget = Number.isFinite(targetValue) && targetValue > 0;
    return {
      days,
      months: equivalentMonths,
      daily: validTarget ? targetValue / days : null,
      monthly: validTarget ? targetValue / equivalentMonths : null,
    };
  }, [startDate, endDate, targetRaw, isKcal]);

  const applyPresetRange = (nextStart: string, nextEnd: string) => {
    setStartDate(nextStart);
    setEndDate(nextEnd);
    setFormError(null);
  };

  const todayISO = getTodayISO();
  const nextYear = new Date().getFullYear() + 1;

  const handleSaveChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    const targetValue = isKcal ? parseKcalInput(targetRaw) : parseKmInput(targetRaw);
    const maxAllowed = isKcal ? 10_000_000 : 100_000;

    if (!Number.isFinite(targetValue) || targetValue <= 0 || targetValue > maxAllowed) {
      setFormError(
        isKcal
          ? 'Introduce un objetivo válido entre 1 y 10.000.000 kcal.'
          : 'Introduce una distancia objetivo válida entre 1 y 100.000 km.'
      );
      return;
    }
    if (!parseISODate(startDate) || !parseISODate(endDate)) {
      setFormError('Selecciona fechas de inicio y fin válidas.');
      return;
    }
    if (endDate < startDate) {
      setFormError('La fecha de fin debe ser igual o posterior a la fecha de inicio.');
      return;
    }
    const monthCount = getChallengeMonths(startDate, endDate).length;
    if (monthCount > 60) {
      setFormError('La duración máxima del reto es de 60 meses (5 años).');
      return;
    }

    const previousAuto = getDefaultTitle(
      data.challenge.targetKm,
      data.challenge.startDate,
      data.challenge.endDate,
      data.challenge.metric
    );
    const cleanTitle = title.trim();
    const roundedTarget = isKcal ? Math.round(targetValue) : Math.round(targetValue * 100) / 100;
    const nextTitle =
      !cleanTitle || cleanTitle === previousAuto
        ? getDefaultTitle(roundedTarget, startDate, endDate, metric)
        : cleanTitle;
    const derivedYear = parseISODate(endDate)?.year ?? data.challenge.year;
    const metricChanged = metric !== data.challenge.metric;

    setFormError(null);
    onUpdateChallenge({
      ...data.challenge,
      metric,
      title: nextTitle,
      targetKm: roundedTarget,
      year: derivedYear,
      startDate,
      endDate,
      monthlyTargets: metricChanged ? {} : data.challenge.monthlyTargets,
    });
  };

  const handleExport = () => {
    exportAppDataJSON(data);
    onNotify('Copia de seguridad descargada en JSON');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportError(null);
    setPendingImport(null);

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const validated = validateAppData(parsed);
        if (!validated) {
          setImportError('El archivo JSON no tiene el formato válido de Reto Deportivo.');
          return;
        }
        setPendingImport(validated);
      } catch {
        setImportError('No se pudo leer el archivo. Asegúrate de que sea un JSON válido.');
      }
    };
    reader.onerror = () => {
      setImportError('Error al abrir el archivo seleccionado.');
    };
    reader.readAsText(file, 'utf-8');
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    onImportData(pendingImport);
    setPendingImport(null);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white tracking-tight">Ajustes</h1>
        <p className="text-sm text-zinc-400 mt-1">
          Configura tu reto anual y gestiona tus copias de seguridad en local.
        </p>
      </div>

      {/* Challenge Configuration */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold text-white">Reto activo</h2>
            <p className="text-xs text-zinc-400 mt-1">
              Ajusta el objetivo, unidad y fechas del reto que estás viendo. Para crear o gestionar varios retos, ve a la sección Retos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('challenges')}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-xl border border-white/[0.1] text-xs font-medium text-zinc-200 hover:bg-white/[0.05] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Target className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            Gestionar retos ({data.challenges.length})
          </button>
        </div>

        <form onSubmit={handleSaveChallenge} className="mt-5 space-y-4">
          <div className="inline-flex items-center p-1 rounded-xl bg-[#0B0D11] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => {
                setMetric('km');
                setFormError(null);
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                metric === 'km'
                  ? 'bg-sky-400 text-[#0B0D11] font-semibold'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Kilómetros (km)
            </button>
            <button
              type="button"
              onClick={() => {
                setMetric('kcal');
                setFormError(null);
              }}
              className={`min-h-[34px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                metric === 'kcal'
                  ? 'bg-amber-400 text-[#0B0D11] font-semibold'
                  : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              Calorías (kcal)
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="challenge-title" className="block text-xs font-medium text-zinc-400 mb-2">
                Nombre del reto
              </label>
              <input
                id="challenge-title"
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={isKcal ? 'Ej. 150.000 kcal en 2027' : 'Ej. 2000 km en 2027'}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm placeholder:text-zinc-600 focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="challenge-target" className="block text-xs font-medium text-zinc-400 mb-2">
                Objetivo ({unit})
              </label>
              <input
                id="challenge-target"
                type="text"
                inputMode={isKcal ? 'numeric' : 'decimal'}
                value={targetRaw}
                onChange={(e) => {
                  setTargetRaw(e.target.value);
                  setFormError(null);
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white font-mono text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="challenge-start-date" className="block text-xs font-medium text-zinc-400 mb-2">
                Fecha de inicio
              </label>
              <input
                id="challenge-start-date"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>

            <div>
              <label htmlFor="challenge-end-date" className="block text-xs font-medium text-zinc-400 mb-2">
                Fecha de fin
              </label>
              <input
                id="challenge-end-date"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setFormError(null);
                }}
                className="w-full h-11 px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-white text-sm tabular-nums focus:outline-none focus:border-sky-400 transition-colors"
              />
            </div>
          </div>

          {/* Quick Date Range Presets */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500 mr-1">Atajos:</span>
            <button
              type="button"
              onClick={() => applyPresetRange(`${nextYear}-01-01`, `${nextYear}-12-31`)}
              className="px-3 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              Año {nextYear}
            </button>
            <button
              type="button"
              onClick={() => applyPresetRange(todayISO, `${nextYear}-12-31`)}
              className="px-3 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              Desde hoy – fin {nextYear}
            </button>
            <button
              type="button"
              onClick={() =>
                applyPresetRange(todayISO, shiftDaysISO(addMonthsToISO(todayISO, 12), -1))
              }
              className="px-3 py-1.5 rounded-lg bg-[#0B0D11] border border-white/[0.08] text-xs text-zinc-300 hover:text-white hover:border-white/20 transition-colors cursor-pointer"
            >
              Próximos 12 meses
            </button>
          </div>

          {/* Live Duration & Initial Pace Preview */}
          {previewSummary && (
            <div className="px-4 py-3 rounded-xl bg-[#0B0D11] border border-white/[0.06] flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-400 tabular-nums">
              <span>
                Duración:{' '}
                <strong className="font-mono font-medium text-zinc-200">
                  {previewSummary.days} {previewSummary.days === 1 ? 'día' : 'días'}
                </strong>{' '}
                ({Math.abs(previewSummary.months - Math.round(previewSummary.months)) < 0.05
                  ? Math.round(previewSummary.months)
                  : formatNumber(previewSummary.months, 1)}{' '}
                {Math.abs(previewSummary.months - 1) < 0.05 ? 'mes' : 'meses'})
              </span>
              {previewSummary.daily !== null && previewSummary.monthly !== null && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span>
                    Media inicial:{' '}
                    <strong className="font-mono font-medium text-zinc-200">
                      {formatMetricPace(previewSummary.daily, metric)}/día
                    </strong>{' '}
                    ·{' '}
                    <strong className="font-mono font-medium text-zinc-200">
                      {formatMetricPace(previewSummary.monthly, metric)}/mes
                    </strong>
                  </span>
                </>
              )}
            </div>
          )}

          {formError && (
            <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
              {formError}
            </p>
          )}

          <div className="pt-1">
            <button
              type="submit"
              className={`min-h-[44px] px-5 rounded-xl text-[#0B0D11] text-sm font-semibold active:scale-[0.98] transition-all cursor-pointer ${
                isKcal ? 'bg-amber-400 hover:bg-amber-300' : 'bg-sky-400 hover:bg-sky-300'
              }`}
            >
              Guardar configuración
            </button>
          </div>
        </form>
      </section>

      {/* Backup JSON Export / Import */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Copia de seguridad</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Todos tus datos se guardan automáticamente en este navegador ({data.challenges.length}{' '}
            {data.challenges.length === 1 ? 'reto' : 'retos'} · {data.activities.length}{' '}
            {data.activities.length === 1 ? 'sesión' : 'sesiones'}). Exporta un archivo JSON para conservar o trasladar tu historial.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#1B202B] border border-white/[0.1] text-sm font-medium text-white hover:bg-[#232937] transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-sky-400" aria-hidden="true" />
            Exportar JSON
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#0B0D11] border border-white/[0.1] text-sm font-medium text-zinc-200 hover:bg-white/[0.05] transition-colors cursor-pointer"
          >
            <Upload className="w-4 h-4 text-zinc-400" aria-hidden="true" />
            Importar JSON
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {importError && (
          <p className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/25 rounded-xl px-3.5 py-2.5">
            {importError}
          </p>
        )}

        {pendingImport && (
          <div className="rounded-xl bg-[#0B0D11] border border-sky-400/35 p-4 space-y-3">
            <p className="text-sm text-white font-medium">
              ¿Reemplazar tus datos actuales con esta copia?
            </p>
            <p className="text-xs text-zinc-400 tabular-nums">
              {pendingImport.challenges.length}{' '}
              {pendingImport.challenges.length === 1 ? 'reto' : 'retos'} · Activo:{' '}
              <span className="text-zinc-200">{pendingImport.challenge.title}</span> (
              {formatMetricCompact(pendingImport.challenge.targetKm, pendingImport.challenge.metric)}
              ) · {pendingImport.activities.length}{' '}
              {pendingImport.activities.length === 1 ? 'sesión' : 'sesiones'}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={confirmImport}
                className="min-h-[38px] px-4 rounded-lg bg-sky-400 text-[#0B0D11] text-xs font-semibold hover:bg-sky-300 cursor-pointer"
              >
                Confirmar importación
              </button>
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="min-h-[38px] px-3 rounded-lg border border-white/[0.1] text-zinc-300 text-xs hover:bg-white/[0.05] cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Guides & Gear Section */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">Guías y equipo</h2>
          <p className="text-xs text-zinc-400 mt-1">
            Consejos breves para tu reto y el espacio preparado para añadir recomendaciones de equipo por deporte.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('gear')}
          className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-[#1B202B] border border-white/[0.1] text-sm font-medium text-white hover:bg-[#232937] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BookOpen className="w-4 h-4 text-sky-400" aria-hidden="true" />
          Abrir guías
        </button>
      </section>

      {/* Reset Section */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white">Restablecer aplicación</h2>
        <p className="text-xs text-zinc-400 mt-1">
          Borra todas las actividades registradas y devuelve el reto al estado inicial (2.027,4 km del 27 dic 2026 al 31 dic 2027 con 0 km).
        </p>

        <div className="mt-4">
          {confirmReset ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onResetAll();
                  setConfirmReset(false);
                }}
                className="min-h-[42px] px-4 rounded-xl bg-rose-500 text-white text-sm font-semibold hover:bg-rose-400 transition-colors cursor-pointer"
              >
                Sí, borrar todo y empezar de cero
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[42px] px-4 rounded-xl border border-white/[0.1] text-zinc-300 text-sm hover:bg-white/[0.05] transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-xl border border-rose-500/30 text-rose-300 text-sm font-medium hover:bg-rose-500/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Restablecer datos
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
