import { useMemo, useState } from 'react';
import { CALORIE_ACCENT, type ChallengeMetric } from '../types/challenge';
import {
  type MonthlySummaryItem,
  formatMetricCompact,
  formatNumber,
  getMetricUnit,
} from '../utils/dateAndStats';

interface CumulativeChartProps {
  metric?: ChallengeMetric;
  periodLabel: string;
  spansMultipleYears: boolean;
  targetKm: number;
  monthlyData: MonthlySummaryItem[];
}

const CHART_WIDTH = 720;
const CHART_HEIGHT = 270;
const PADDING = { top: 20, right: 20, bottom: 38, left: 58 };

export function CumulativeChart({
  metric = 'km',
  periodLabel,
  spansMultipleYears,
  targetKm,
  monthlyData,
}: CumulativeChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const innerWidth = CHART_WIDTH - PADDING.left - PADDING.right;
  const innerHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
  const monthCount = Math.max(1, monthlyData.length);

  const unit = getMetricUnit(metric);
  const accentColor = metric === 'kcal' ? CALORIE_ACCENT : '#38BDF8';
  const gradientId = metric === 'kcal' ? 'actualAreaGradientKcal' : 'actualAreaGradientKm';
  const decimals = metric === 'kcal' ? 0 : 1;

  const { maxY, yTicks, points, idealPath, actualPath, actualAreaPath, lastActiveIndex } =
    useMemo(() => {
      const maxActual = monthlyData.reduce((m, d) => Math.max(m, d.cumulativeActual), 0);
      const rawMax = Math.max(targetKm, maxActual, metric === 'kcal' ? 1000 : 100);
      // Nice round ceiling for clean y-axis labels
      const stepBase =
        rawMax <= 500
          ? 100
          : rawMax <= 1200
          ? 250
          : rawMax <= 3000
          ? 500
          : rawMax <= 12000
          ? 2500
          : rawMax <= 50000
          ? 10000
          : rawMax <= 150000
          ? 25000
          : 50000;
      const niceMax = Math.ceil((rawMax * 1.05) / stepBase) * stepBase;

      const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(niceMax * t));

      // Points index 0 = Inicio (0 km), indices 1..N = fin de cada mes del reto
      const xForStep = (step: number) => PADDING.left + (step / monthCount) * innerWidth;
      const yForVal = (val: number) => PADDING.top + innerHeight - (val / niceMax) * innerHeight;

      const idealLine = [
        `M ${xForStep(0).toFixed(1)} ${yForVal(0).toFixed(1)}`,
        ...monthlyData.map(
          (d, idx) => `L ${xForStep(idx + 1).toFixed(1)} ${yForVal(d.cumulativeIdeal).toFixed(1)}`
        ),
      ].join(' ');

      // Determine the last month that should draw the real line
      let lastIdx = -1;
      for (let i = 0; i < monthlyData.length; i++) {
        if (!monthlyData[i].isFutureMonth || monthlyData[i].actualKm > 0) {
          lastIdx = i;
        }
      }

      const pts = monthlyData.map((d, idx) => ({
        idx,
        x: xForStep(idx + 1),
        yActual: yForVal(d.cumulativeActual),
        yIdeal: yForVal(d.cumulativeIdeal),
        data: d,
      }));

      let actPath = '';
      let areaPath = '';
      if (lastIdx >= 0) {
        const activePts = pts.slice(0, lastIdx + 1);
        actPath = [
          `M ${xForStep(0).toFixed(1)} ${yForVal(0).toFixed(1)}`,
          ...activePts.map((p) => `L ${p.x.toFixed(1)} ${p.yActual.toFixed(1)}`),
        ].join(' ');
        const lastPt = activePts[activePts.length - 1];
        areaPath = `${actPath} L ${lastPt.x.toFixed(1)} ${yForVal(0).toFixed(1)} L ${xForStep(
          0
        ).toFixed(1)} ${yForVal(0).toFixed(1)} Z`;
      } else {
        // Show crisp origin marker at 1 Ene when challenge hasn't started and has 0 km
        actPath = `M ${xForStep(0).toFixed(1)} ${yForVal(0).toFixed(1)}`;
      }

      return {
        maxY: niceMax,
        yTicks: ticks,
        points: pts,
        idealPath: idealLine,
        actualPath: actPath,
        actualAreaPath: areaPath,
        lastActiveIndex: lastIdx,
      };
    }, [monthlyData, monthCount, targetKm, metric, innerWidth, innerHeight]);

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : null;
  const originX = PADDING.left;
  const originY = PADDING.top + innerHeight;

  const formatTick = (v: number) =>
    new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 }).format(v);

  return (
    <section
      aria-label="Gráfico de evolución acumulada"
      className="rounded-2xl bg-[#12151C] border border-white/[0.08] p-5 sm:p-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display text-lg font-semibold text-white">
            Evolución acumulada
          </h2>
          <p className="text-sm text-zinc-400 mt-0.5">
            {periodLabel} · progreso real frente al ritmo ideal.
          </p>
        </div>

        <div className="flex items-center gap-5 text-xs text-zinc-300 shrink-0">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span
              className="w-4 h-0.5 inline-block rounded-full"
              style={{ backgroundColor: accentColor }}
              aria-hidden="true"
            />
            <span>Progreso real</span>
          </div>
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span
              className="w-4 h-0 border-t-2 border-dashed border-zinc-400 inline-block"
              aria-hidden="true"
            />
            <span>Ritmo ideal</span>
          </div>
        </div>
      </div>

      {/* Selected month readout bar (avoids cramped overlapping tooltips on mobile) */}
      <div className="min-h-[36px] mb-3 px-3.5 py-2 rounded-xl bg-[#0B0D11] border border-white/[0.06] flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs">
        {activePoint ? (
          <>
            <span className="font-medium text-white">
              {activePoint.data.name} {activePoint.data.year}
            </span>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 tabular-nums font-mono">
              <span className={metric === 'kcal' ? 'text-amber-300' : 'text-sky-300'}>
                Real: {formatMetricCompact(activePoint.data.cumulativeActual, metric)}
              </span>
              <span className="text-zinc-400">
                Ideal: {formatMetricCompact(activePoint.data.cumulativeIdeal, metric)}
              </span>
              {(() => {
                const diff = activePoint.data.cumulativeActual - activePoint.data.cumulativeIdeal;
                const sign = diff > 0.05 ? '+' : '';
                const colorClass =
                  diff > 0.05
                    ? 'text-emerald-300'
                    : diff < -0.05
                    ? 'text-amber-300'
                    : 'text-zinc-300';
                return (
                  <span className={colorClass}>
                    Dif.: {sign}
                    {formatNumber(diff, decimals)} {unit}
                  </span>
                );
              })()}
            </div>
          </>
        ) : (
          <span className="text-zinc-500">
            Toca o pasa el cursor sobre un mes para comparar tu acumulado real frente al objetivo ideal.
          </span>
        )}
      </div>

      <div className="w-full overflow-x-auto -mx-1 px-1">
        <svg
          viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label={`Gráfico de evolución acumulada para ${formatMetricCompact(targetKm, metric)} (${periodLabel})`}
          onMouseLeave={() => setHoveredIdx(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={accentColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={accentColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Horizontal grid lines & Y-axis labels */}
          {yTicks.map((tick) => {
            const y = PADDING.top + innerHeight - (tick / maxY) * innerHeight;
            return (
              <g key={tick}>
                <line
                  x1={PADDING.left}
                  y1={y}
                  x2={CHART_WIDTH - PADDING.right}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
                <text
                  x={PADDING.left - 10}
                  y={y + 4}
                  textAnchor="end"
                  fill="#71717A"
                  fontSize="11"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatTick(tick)}
                </text>
              </g>
            );
          })}

          {/* Origin label */}
          <text
            x={originX}
            y={CHART_HEIGHT - 12}
            textAnchor="middle"
            fill="#71717A"
            fontSize="10.5"
            fontFamily="DM Sans, sans-serif"
          >
            Inicio
          </text>

          {/* Hover vertical guide */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={PADDING.top}
              x2={activePoint.x}
              y2={originY}
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          )}

          {/* Area under actual progress */}
          {actualAreaPath && (
            <path d={actualAreaPath} fill={`url(#${gradientId})`} />
          )}

          {/* Dashed linear ideal pace line */}
          <path
            d={idealPath}
            fill="none"
            stroke="#9CA3AF"
            strokeWidth="2"
            strokeDasharray="6 6"
            strokeLinecap="round"
            opacity="0.75"
          />

          {/* Solid actual progress line */}
          {lastActiveIndex >= 0 && (
            <path
              d={actualPath}
              fill="none"
              stroke={accentColor}
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Origin dot */}
          <circle cx={originX} cy={originY} r="3.5" fill={accentColor} />

          {/* Month nodes & interactive hit zones */}
          {points.map((pt) => {
            const isActiveMonth = pt.idx <= lastActiveIndex;
            const isHovered = hoveredIdx === pt.idx;
            const columnWidth = innerWidth / monthCount;
            const labelStride = monthCount > 24 ? 3 : monthCount > 14 ? 2 : 1;
            const showLabel =
              isHovered ||
              pt.idx === 0 ||
              pt.idx === monthCount - 1 ||
              pt.idx % labelStride === 0;
            const tickLabel = spansMultipleYears
              ? `${pt.data.shortName} '${String(pt.data.year).slice(2)}`
              : pt.data.shortName;

            return (
              <g key={pt.data.key}>
                {/* X-axis label */}
                {showLabel && (
                  <text
                    x={pt.x}
                    y={CHART_HEIGHT - 12}
                    textAnchor="middle"
                    fill={isHovered || pt.data.isCurrentMonth ? '#F3F4F6' : '#71717A'}
                    fontSize={spansMultipleYears ? '10' : '11'}
                    fontWeight={isHovered || pt.data.isCurrentMonth ? 600 : 400}
                    fontFamily="DM Sans, sans-serif"
                  >
                    {tickLabel}
                  </text>
                )}

                {/* Ideal point highlight on hover */}
                {isHovered && (
                  <circle
                    cx={pt.x}
                    cy={pt.yIdeal}
                    r="4"
                    fill="#12151C"
                    stroke="#A1A1AA"
                    strokeWidth="2"
                  />
                )}

                {/* Actual point marker */}
                {(isActiveMonth || isHovered) && (
                  <circle
                    cx={pt.x}
                    cy={pt.yActual}
                    r={isHovered ? 5.5 : 3.5}
                    fill={isHovered ? accentColor : '#12151C'}
                    stroke={accentColor}
                    strokeWidth="2"
                  />
                )}

                {/* Invisible wide hit target for easy hover & touch */}
                <rect
                  x={pt.x - columnWidth / 2}
                  y={PADDING.top - 6}
                  width={columnWidth}
                  height={innerHeight + 32}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIdx(pt.idx)}
                  onFocus={() => setHoveredIdx(pt.idx)}
                  onClick={() =>
                    setHoveredIdx((prev) => (prev === pt.idx ? null : pt.idx))
                  }
                  tabIndex={0}
                  role="button"
                  aria-label={`${pt.data.name}: real ${formatMetricCompact(
                    pt.data.cumulativeActual,
                    metric
                  )}, ideal ${formatMetricCompact(pt.data.cumulativeIdeal, metric)}`}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
