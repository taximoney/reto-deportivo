import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  type ActivityRecord,
  type ActivityType,
  type AppDataState,
  type ChallengeConfig,
  type ChallengeMetric,
  DEFAULT_APP_STATE,
  DEFAULT_CHALLENGE,
  DEFAULT_CHALLENGE_ID,
  type NavTab,
} from './types/challenge';
import {
  computeDashboardStats,
  computeMonthlyData,
  generateId,
  parseISODate,
} from './utils/dateAndStats';
import { loadAppData, saveAppData } from './utils/storage';
import { HeaderNav } from './components/HeaderNav';
import { DashboardView } from './components/DashboardView';
import { CaloriesView } from './components/CaloriesView';
import { ChallengesView } from './components/ChallengesView';
import { MilestonesView } from './components/MilestonesView';
import { HistoryView } from './components/HistoryView';
import { GearView } from './components/GearView';
import { SettingsView } from './components/SettingsView';
import { ActivityModal } from './components/ActivityModal';
import { ChallengeModal } from './components/ChallengeModal';
import { Toast, type ToastMessage } from './components/Toast';

export default function App() {
  const [data, setData] = useState<AppDataState>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingActivity, setEditingActivity] = useState<ActivityRecord | null>(null);
  const [isChallengeModalOpen, setIsChallengeModalOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<ChallengeConfig | null>(null);
  const [defaultChallengeMetric, setDefaultChallengeMetric] = useState<ChallengeMetric>('km');
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist automatically to localStorage on every change
  useEffect(() => {
    saveAppData(data);
  }, [data]);

  const showToast = useCallback((text: string, tone: 'success' | 'info' = 'success') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const navigateTo = useCallback((tab: NavTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeChallenge = useMemo(() => {
    return (
      data.challenges.find((c) => c.id === data.activeChallengeId) ??
      data.challenges[0] ??
      data.challenge
    );
  }, [data.challenges, data.activeChallengeId, data.challenge]);

  const stats = useMemo(
    () => computeDashboardStats(activeChallenge, data.activities),
    [activeChallenge, data.activities]
  );

  const monthlyData = useMemo(
    () => computeMonthlyData(activeChallenge, data.activities),
    [activeChallenge, data.activities]
  );

  const recentActivities = useMemo(
    () =>
      [...data.activities]
        .sort((a, b) => {
          if (b.date !== a.date) return b.date.localeCompare(a.date);
          return b.createdAt - a.createdAt;
        })
        .slice(0, 5),
    [data.activities]
  );

  const handleOpenAdd = () => {
    setEditingActivity(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (activity: ActivityRecord) => {
    setEditingActivity(activity);
    setIsModalOpen(true);
  };

  const handleOpenCreateChallenge = (metric: ChallengeMetric = 'km') => {
    setEditingChallenge(null);
    setDefaultChallengeMetric(metric);
    setIsChallengeModalOpen(true);
  };

  const handleOpenEditChallenge = (challenge: ChallengeConfig) => {
    setEditingChallenge(challenge);
    setDefaultChallengeMetric(challenge.metric);
    setIsChallengeModalOpen(true);
  };

  const handleSaveActivity = (payload: {
    id?: string;
    date: string;
    type: ActivityType;
    distanceKm: number;
    calories?: number;
    notes?: string;
  }) => {
    if (payload.id) {
      setData((prev) => ({
        ...prev,
        activities: prev.activities.map((item) =>
          item.id === payload.id
            ? {
                ...item,
                date: payload.date,
                type: payload.type,
                distanceKm: payload.distanceKm,
                calories: payload.calories,
                notes: payload.notes,
              }
            : item
        ),
      }));
      showToast('Sesión actualizada');
    } else {
      const nextRecord: ActivityRecord = {
        id: generateId('act'),
        date: payload.date,
        type: payload.type,
        distanceKm: payload.distanceKm,
        calories: payload.calories,
        notes: payload.notes,
        createdAt: Date.now(),
      };
      setData((prev) => ({
        ...prev,
        activities: [nextRecord, ...prev.activities],
      }));
      showToast('Actividad registrada');
    }
  };

  const handleDeleteActivity = (id: string) => {
    setData((prev) => ({
      ...prev,
      activities: prev.activities.filter((item) => item.id !== id),
    }));
    showToast('Sesión eliminada', 'info');
  };

  const updateActiveChallengeInState = (
    updater: (current: ChallengeConfig) => ChallengeConfig
  ) => {
    setData((prev) => {
      const currentActive =
        prev.challenges.find((c) => c.id === prev.activeChallengeId) ??
        prev.challenges[0] ??
        prev.challenge;
      const updated = updater(currentActive);
      const nextChallenges = prev.challenges.map((c) =>
        c.id === updated.id ? updated : c
      );
      return {
        ...prev,
        activeChallengeId: updated.id,
        challenges: nextChallenges.length > 0 ? nextChallenges : [updated],
        challenge: updated,
      };
    });
  };

  const handleUpdateChallenge = (nextChallenge: ChallengeConfig) => {
    updateActiveChallengeInState(() => nextChallenge);
    showToast('Reto actualizado');
  };

  const handleSaveChallengeModal = (payload: {
    id?: string;
    title: string;
    metric: ChallengeMetric;
    targetValue: number;
    startDate: string;
    endDate: string;
  }) => {
    const derivedYear = parseISODate(payload.endDate)?.year ?? new Date().getFullYear();

    if (payload.id) {
      setData((prev) => {
        const nextChallenges = prev.challenges.map((item) => {
          if (item.id !== payload.id) return item;
          const metricChanged = item.metric !== payload.metric;
          return {
            ...item,
            title: payload.title,
            metric: payload.metric,
            targetKm: payload.targetValue,
            year: derivedYear,
            startDate: payload.startDate,
            endDate: payload.endDate,
            monthlyTargets: metricChanged ? {} : item.monthlyTargets,
          };
        });
        const nextActive =
          nextChallenges.find((c) => c.id === prev.activeChallengeId) ??
          nextChallenges[0];
        return {
          ...prev,
          challenges: nextChallenges,
          activeChallengeId: nextActive.id,
          challenge: nextActive,
        };
      });
      showToast('Reto actualizado');
    } else {
      const created: ChallengeConfig = {
        id: generateId('reto'),
        title: payload.title,
        metric: payload.metric,
        targetKm: payload.targetValue,
        year: derivedYear,
        startDate: payload.startDate,
        endDate: payload.endDate,
        monthlyTargets: {},
        dynamicMonthlyTargets: true,
      };
      setData((prev) => ({
        ...prev,
        activeChallengeId: created.id,
        challenges: [created, ...prev.challenges],
        challenge: created,
      }));
      navigateTo('dashboard');
      showToast(
        payload.metric === 'kcal'
          ? 'Reto de calorías creado y activado'
          : 'Reto de km creado y activado'
      );
    }
  };

  const handleSelectChallenge = (challengeId: string) => {
    setData((prev) => {
      const target = prev.challenges.find((c) => c.id === challengeId);
      if (!target) return prev;
      return {
        ...prev,
        activeChallengeId: target.id,
        challenge: target,
      };
    });
    navigateTo('dashboard');
  };

  const handleDeleteChallenge = (challengeId: string) => {
    setData((prev) => {
      if (prev.challenges.length <= 1) return prev;
      const nextChallenges = prev.challenges.filter((c) => c.id !== challengeId);
      const nextActive =
        prev.activeChallengeId === challengeId
          ? nextChallenges[0]
          : nextChallenges.find((c) => c.id === prev.activeChallengeId) ??
            nextChallenges[0];
      return {
        ...prev,
        activeChallengeId: nextActive.id,
        challenges: nextChallenges,
        challenge: nextActive,
      };
    });
    showToast('Reto eliminado', 'info');
  };

  const handleUpdateMonthTarget = (monthKey: string, targetKm: number | null) => {
    updateActiveChallengeInState((current) => {
      const nextMonthly = { ...(current.monthlyTargets ?? {}) };
      if (targetKm === null) {
        delete nextMonthly[monthKey];
        if (!stats.spansMultipleYears) {
          const legacyIdx = String(Number(monthKey.slice(5)) - 1);
          delete nextMonthly[legacyIdx];
        }
      } else {
        nextMonthly[monthKey] = targetKm;
      }
      return {
        ...current,
        monthlyTargets: nextMonthly,
      };
    });
    showToast(targetKm === null ? 'Objetivo mensual restaurado' : 'Objetivo mensual guardado');
  };

  const handleResetMonthlyTargets = () => {
    updateActiveChallengeInState((current) => ({
      ...current,
      monthlyTargets: {},
    }));
    showToast('Objetivos mensuales restaurados');
  };

  const handleToggleDynamicMode = (enabled: boolean) => {
    updateActiveChallengeInState((current) => ({
      ...current,
      dynamicMonthlyTargets: enabled,
    }));
    showToast(
      enabled
        ? 'Recálculo automático activado'
        : 'Objetivos proporcionales fijos activados',
      'info'
    );
  };

  const handleImportData = (newData: AppDataState) => {
    setData(newData);
    navigateTo('dashboard');
    showToast(`Copia importada (${newData.activities.length} sesiones)`);
  };

  const handleResetAll = () => {
    const freshDefault: ChallengeConfig = { ...DEFAULT_CHALLENGE, monthlyTargets: {} };
    setData({
      ...DEFAULT_APP_STATE,
      activeChallengeId: DEFAULT_CHALLENGE_ID,
      challenges: [freshDefault],
      challenge: freshDefault,
      activities: [],
    });
    navigateTo('dashboard');
    showToast('Datos restablecidos', 'info');
  };

  return (
    <div className="min-h-dvh bg-[#0B0D11] text-[#F3F4F6] flex flex-col">
      <HeaderNav
        activeTab={activeTab}
        onSelectTab={navigateTo}
        onOpenAdd={handleOpenAdd}
      />

      <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-24 md:py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            challenge={activeChallenge}
            stats={stats}
            monthlyData={monthlyData}
            recentActivities={recentActivities}
            onOpenAdd={handleOpenAdd}
            onEditActivity={handleOpenEdit}
            onDeleteActivity={handleDeleteActivity}
            onEditChallenge={handleOpenEditChallenge}
            onNavigate={navigateTo}
          />
        )}

        {activeTab === 'calories' && (
          <CaloriesView
            activities={data.activities}
            challenges={data.challenges}
            activeChallenge={activeChallenge}
            onOpenAdd={handleOpenAdd}
            onOpenCreateCalorieChallenge={() => handleOpenCreateChallenge('kcal')}
            onSelectChallenge={handleSelectChallenge}
            onEditActivity={handleOpenEdit}
            onDeleteActivity={handleDeleteActivity}
          />
        )}

        {activeTab === 'challenges' && (
          <ChallengesView
            challenges={data.challenges}
            activeChallengeId={activeChallenge.id}
            activities={data.activities}
            onSelectChallenge={handleSelectChallenge}
            onOpenCreate={handleOpenCreateChallenge}
            onOpenEdit={handleOpenEditChallenge}
            onDeleteChallenge={handleDeleteChallenge}
            onOpenSettings={() => navigateTo('settings')}
          />
        )}

        {activeTab === 'milestones' && (
          <MilestonesView
            challenge={activeChallenge}
            stats={stats}
            monthlyData={monthlyData}
            onUpdateMonthTarget={handleUpdateMonthTarget}
            onResetMonthlyTargets={handleResetMonthlyTargets}
            onToggleDynamicMode={handleToggleDynamicMode}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            startDate={stats.startDate}
            endDate={stats.endDate}
            periodLabel={stats.periodLabel}
            activities={data.activities}
            onOpenAdd={handleOpenAdd}
            onEditActivity={handleOpenEdit}
            onDeleteActivity={handleDeleteActivity}
          />
        )}

        {activeTab === 'gear' && <GearView onNavigate={navigateTo} />}

        {activeTab === 'settings' && (
          <SettingsView
            data={{ ...data, challenge: activeChallenge }}
            onUpdateChallenge={handleUpdateChallenge}
            onImportData={handleImportData}
            onResetAll={handleResetAll}
            onNotify={showToast}
            onNavigate={navigateTo}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-white/[0.06] py-5">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-zinc-500">
          <span>{activeChallenge.title} · Guardado automáticamente en tu navegador</span>
          <div className="flex items-center gap-4">
            <span className="tabular-nums">
              {data.challenges.length}{' '}
              {data.challenges.length === 1 ? 'reto' : 'retos'} · {data.activities.length}{' '}
              {data.activities.length === 1 ? 'sesión' : 'sesiones'}
            </span>
            <button
              type="button"
              onClick={() => navigateTo('gear')}
              className="text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Guías y equipo
            </button>
            <button
              type="button"
              onClick={() => navigateTo('settings')}
              className="text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              Ajustes y copia
            </button>
          </div>
        </div>
      </footer>

      <ActivityModal
        isOpen={isModalOpen}
        startDate={stats.startDate}
        endDate={stats.endDate}
        editingActivity={editingActivity}
        onClose={() => {
          setIsModalOpen(false);
          setEditingActivity(null);
        }}
        onSave={handleSaveActivity}
        onDelete={handleDeleteActivity}
      />

      <ChallengeModal
        isOpen={isChallengeModalOpen}
        editingChallenge={editingChallenge}
        defaultMetric={defaultChallengeMetric}
        onClose={() => {
          setIsChallengeModalOpen(false);
          setEditingChallenge(null);
        }}
        onSave={handleSaveChallengeModal}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
