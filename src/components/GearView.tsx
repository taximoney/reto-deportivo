import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  ShieldCheck,
  ShoppingBag,
} from 'lucide-react';
import {
  ACTIVITY_TYPES,
  type NavTab,
} from '../types/challenge';
import {
  EQUIPMENT_ITEMS,
  GEAR_CATEGORY_META,
  GUIDE_ARTICLES,
  type GearCategory,
} from '../data/equipment';
import { ActivityIcon } from './ActivityIcon';

interface GearViewProps {
  onNavigate: (tab: NavTab) => void;
}

const FILTER_CATEGORIES: GearCategory[] = [...ACTIVITY_TYPES, 'relojes'];

function CategoryIcon({ category, className }: { category: GearCategory; className?: string }) {
  if (category === 'relojes') {
    return <Flame className={className} aria-hidden="true" />;
  }
  return <ActivityIcon type={category} className={className} />;
}

export function GearView({ onNavigate }: GearViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | GearCategory>('all');
  const [openGuideId, setOpenGuideId] = useState<string | null>(GUIDE_ARTICLES[0]?.id ?? null);

  const filteredItems = useMemo(() => {
    if (categoryFilter === 'all') return EQUIPMENT_ITEMS;
    return EQUIPMENT_ITEMS.filter((item) => item.category === categoryFilter);
  }, [categoryFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6">
        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-zinc-100 transition-colors cursor-pointer mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Volver al resumen
        </button>

        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Guías y equipo
        </h1>
        <p className="text-sm text-zinc-400 mt-1.5 max-w-2xl">
          Consejos sencillos para cumplir tu reto sin complicarte y una selección pensada para bici, caminata, correr, cinta y medición de calorías.
        </p>
      </section>

      {/* Practical Guides (always useful, zero clutter) */}
      <section aria-label="Guías rápidas" className="space-y-3">
        <div className="flex items-center gap-2 px-0.5">
          <BookOpen className="w-4 h-4 text-sky-400" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-white">Guías rápidas</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GUIDE_ARTICLES.map((guide) => {
            const isOpen = openGuideId === guide.id;
            const accent =
              guide.category === 'general'
                ? '#38BDF8'
                : GEAR_CATEGORY_META[guide.category].color;

            return (
              <article
                key={guide.id}
                className="rounded-2xl bg-[#12151C] border border-white/[0.08] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenGuideId(isOpen ? null : guide.id)}
                  aria-expanded={isOpen}
                  className="w-full text-left p-5 flex items-start justify-between gap-4 hover:bg-white/[0.02] transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: accent }}
                        aria-hidden="true"
                      />
                      <span>
                        {guide.category === 'general'
                          ? 'General'
                          : GEAR_CATEGORY_META[guide.category].label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{guide.readTime}</span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-white mt-1.5 leading-snug">
                      {guide.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                      {guide.summary}
                    </p>
                  </div>

                  <span className="mt-1 text-zinc-400 shrink-0">
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="w-4 h-4" aria-hidden="true" />
                    )}
                  </span>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-1 border-t border-white/[0.06]">
                    <ul className="space-y-2 mt-3">
                      {guide.points.map((point, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2.5 text-sm text-zinc-300 leading-relaxed"
                        >
                          <span
                            className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                            style={{ backgroundColor: accent }}
                            aria-hidden="true"
                          />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Equipment Recommendations */}
      <section aria-label="Equipo recomendado" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-0.5">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-amber-400" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-white">Equipo recomendado</h2>
          </div>

          {/* Category Filters */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 -mx-1 px-1">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-white text-[#0B0D11]'
                  : 'bg-[#12151C] text-zinc-400 hover:text-zinc-100 border border-white/[0.07]'
              }`}
            >
              Todo
            </button>
            {FILTER_CATEGORIES.map((cat) => {
              const meta = GEAR_CATEGORY_META[cat];
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                    active
                      ? 'bg-[#1D2330] text-white'
                      : 'bg-[#12151C] text-zinc-400 hover:text-zinc-100 border-white/[0.07]'
                  }`}
                  style={active ? { borderColor: `${meta.color}88` } : undefined}
                >
                  <span style={{ color: meta.color }}>
                    <CategoryIcon category={cat} className="w-3.5 h-3.5" />
                  </span>
                  <span>{meta.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {filteredItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredItems.map((item) => {
              const meta = GEAR_CATEGORY_META[item.category];
              return (
                <article
                  key={item.id}
                  className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-4 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-16 h-16 rounded-xl object-cover bg-[#0B0D11] border border-white/[0.07] shrink-0"
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${meta.color}18`,
                          color: meta.color,
                        }}
                      >
                        <CategoryIcon category={item.category} className="w-6 h-6" />
                      </span>
                    )}

                    <div className="min-w-0">
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: meta.color }}
                      >
                        {meta.label}
                      </span>
                      <h3 className="font-display text-base font-semibold text-white leading-snug mt-0.5">
                        {item.title}
                      </h3>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        {item.reason}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.06] flex items-center justify-between gap-3">
                    <span className="font-mono text-sm font-medium text-zinc-200 tabular-nums">
                      {item.priceHint}
                    </span>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="sponsored noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      Ver en {item.storeLabel}
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-sm font-semibold text-white">Selección en preparación</p>
              <p className="text-xs text-zinc-400 mt-1 max-w-2xl leading-relaxed">
                Aquí iremos añadiendo productos útiles y probados para cada deporte, sin anuncios invasivos ni relleno. De momento puedes usar estas categorías como referencia de lo que vendrá.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(categoryFilter === 'all' ? FILTER_CATEGORIES : [categoryFilter]).map((cat) => {
                const meta = GEAR_CATEGORY_META[cat];
                return (
                  <div
                    key={cat}
                    className="rounded-xl bg-[#0B0D11] border border-white/[0.06] p-4 flex items-start gap-3"
                  >
                    <span
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      style={{
                        backgroundColor: `${meta.color}18`,
                        color: meta.color,
                      }}
                    >
                      <CategoryIcon category={cat} className="w-5 h-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-100">{meta.label}</p>
                      <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                        {meta.hint}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Transparent Affiliate Disclosure */}
      <section className="rounded-2xl bg-[#0E1117] border border-white/[0.06] px-5 py-4 flex items-start gap-3">
        <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" aria-hidden="true" />
        <p className="text-xs text-zinc-400 leading-relaxed">
          <strong className="text-zinc-200 font-medium">Transparencia:</strong> cuando publiquemos recomendaciones de equipo, algunos enlaces podrán ser de afiliado. Si decides comprar a través de ellos, ayudas a mantener RetosFit gratis y sin anuncios, sin ningún coste extra para ti. La app nunca pide registro ni comparte tus datos.
        </p>
      </section>
    </div>
  );
}
