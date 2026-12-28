import {
  CalendarRange,
  Flame,
  LayoutDashboard,
  ListChecks,
  Plus,
  Settings2,
  Target,
} from 'lucide-react';
import type { NavTab } from '../types/challenge';

interface NavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  onOpenAdd: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; mobileLabel: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Resumen', mobileLabel: 'Resumen', icon: LayoutDashboard },
  { id: 'calories', label: 'Calorías', mobileLabel: 'Calorías', icon: Flame },
  { id: 'challenges', label: 'Retos', mobileLabel: 'Retos', icon: Target },
  { id: 'milestones', label: 'Meses', mobileLabel: 'Meses', icon: CalendarRange },
  { id: 'history', label: 'Sesiones', mobileLabel: 'Sesiones', icon: ListChecks },
];

export function HeaderNav({ activeTab, onSelectTab, onOpenAdd }: NavigationProps) {
  return (
    <>
      {/* Desktop Top Bar (3-zone contract: wordmark — 5 links — 1 primary CTA) */}
      <header className="hidden md:block sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0D11]/90 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => onSelectTab('dashboard')}
            className="inline-flex items-center gap-2.5 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 hover:text-sky-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md"
          >
            <img
              src="/pwa-192x192.png"
              alt=""
              width={28}
              height={28}
              className="w-7 h-7 rounded-lg object-cover ring-1 ring-white/15 shrink-0"
            />
            <span>Reto Deportivo</span>
          </button>

          <nav className="flex items-center gap-6" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const isCalories = item.id === 'calories';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-1.5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-md ${
                    isActive
                      ? 'text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 -bottom-[17px] h-[2px] ${
                        isCalories ? 'bg-amber-400' : 'bg-sky-400'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0 flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenAdd}
              className="inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold hover:bg-sky-300 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0B0D11]"
            >
              <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
              Registrar
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Top Bar (non-fixed so fixed/sticky mobile chrome stays well under 15% of viewport) */}
      <header className="md:hidden px-4 pt-4 pb-2 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="inline-flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
        >
          <img
            src="/pwa-192x192.png"
            alt=""
            width={28}
            height={28}
            className="w-7 h-7 rounded-lg object-cover ring-1 ring-white/15 shrink-0"
          />
          <span>Reto Deportivo</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-label="Ajustes"
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-sky-400/15 border-sky-400/40 text-sky-300'
                : 'bg-[#12151C] border-white/[0.08] text-zinc-300 hover:text-white'
            }`}
          >
            <Settings2 className="w-4 h-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onOpenAdd}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[40px] rounded-xl bg-sky-400 text-[#0B0D11] text-sm font-semibold active:scale-[0.97] transition-transform whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" strokeWidth={2.5} aria-hidden="true" />
            Añadir
          </button>
        </div>
      </header>

      {/* Mobile Floating Action Button for quick logging */}
      {activeTab !== 'settings' && (
        <button
          type="button"
          onClick={onOpenAdd}
          aria-label="Registrar nueva actividad"
          className="md:hidden fixed right-4 bottom-[72px] z-30 w-13 h-13 rounded-2xl bg-sky-400 text-[#0B0D11] shadow-lg shadow-black/50 flex items-center justify-center active:scale-95 transition-transform cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
        >
          <Plus className="w-6 h-6" strokeWidth={2.5} aria-hidden="true" />
        </button>
      )}

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navegación móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-white/[0.08] bg-[#0E1117]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-14">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const isCalories = item.id === 'calories';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] transition-colors cursor-pointer ${
                  isActive
                    ? isCalories
                      ? 'text-amber-400'
                      : 'text-sky-400'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={isActive ? 2.2 : 1.75} aria-hidden="true" />
                <span className="text-[10px] font-medium leading-none">{item.mobileLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
