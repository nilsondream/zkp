export interface LinePoint {
  x: number;
  y: number;
}

export interface LineSeries {
  name: string;
  color: string;
  points: LinePoint[];
}

const WIDTH = 680;
const MARGIN = { top: 16, right: 18, bottom: 44, left: 68 };

function Legend({
  items,
}: {
  items: Array<{ name: string; color: string }>;
}) {
  return (
    <div className="mb-1 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-[11px] font-semibold text-ink-soft">
      {items.map((item) => (
        <span key={item.name} className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: item.color }}
          />
          {item.name}
        </span>
      ))}
    </div>
  );
}

function linearScale(maxValue: number): { max: number; ticks: number[] } {
  if (!Number.isFinite(maxValue) || maxValue <= 0) {
    return { max: 1, ticks: [0, 0.25, 0.5, 0.75, 1] };
  }
  const rough = maxValue / 5;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const step =
    (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) *
    magnitude;
  const max = Math.ceil(maxValue / step - 1e-9) * step;
  const ticks: number[] = [];
  const count = Math.round(max / step);
  for (let index = 0; index <= count; index += 1) {
    ticks.push(Number((index * step).toPrecision(12)));
  }
  return { max: max > 0 ? max : step, ticks };
}

export function LineChart({
  series,
  xLabel,
  height = 280,
  formatY = (value: number) => value.toFixed(2),
  logY = false,
  ariaLabel,
}: {
  series: LineSeries[];
  xLabel?: string;
  height?: number;
  formatY?: (value: number) => string;
  logY?: boolean;
  ariaLabel: string;
}) {
  const plotW = WIDTH - MARGIN.left - MARGIN.right;
  const plotH = height - MARGIN.top - MARGIN.bottom;
  const xs = Array.from(
    new Set(series.flatMap((item) => item.points.map((point) => point.x))),
  ).sort((a, b) => a - b);
  const ys = series.flatMap((item) => item.points.map((point) => point.y));
  const maxRaw = Math.max(...ys, 1e-12);
  const minPositive = Math.min(...ys.filter((value) => value > 0), maxRaw);

  let minExp = 0;
  let maxExp = 1;
  if (logY) {
    minExp = Math.floor(Math.log10(minPositive));
    maxExp = Math.ceil(Math.log10(maxRaw));
    if (maxExp <= minExp) maxExp = minExp + 1;
  }
  const tickStep = logY
    ? Math.max(1, Math.ceil((maxExp - minExp) / 5))
    : 0;

  const linear = linearScale(maxRaw);
  const transform = (value: number) => {
    if (logY) {
      return (
        (Math.log10(Math.max(value, 10 ** minExp)) - minExp) /
        (maxExp - minExp)
      );
    }
    return value / linear.max;
  };

  const ticks: Array<{ t: number; label: string }> = [];
  if (logY) {
    for (let exp = minExp; exp <= maxExp; exp += tickStep) {
      ticks.push({
        t: (exp - minExp) / (maxExp - minExp),
        label: formatY(10 ** exp),
      });
    }
  } else {
    for (const value of linear.ticks) {
      ticks.push({ t: value / linear.max, label: formatY(value) });
    }
  }

  const xPosition = (index: number) => {
    if (xs.length <= 1) return MARGIN.left + plotW / 2;
    return MARGIN.left + (index / (xs.length - 1)) * plotW;
  };
  const yPosition = (value: number) =>
    MARGIN.top + plotH * (1 - Math.min(1, Math.max(0, transform(value))));

  return (
    <div>
      <Legend items={series.map((item) => ({ name: item.name, color: item.color }))} />
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={plotW}
          height={plotH}
          fill="#ffffff"
          stroke="#e2e8f0"
        />
        {ticks.map((tick) => {
          const y = MARGIN.top + plotH * (1 - tick.t);
          return (
            <g key={tick.label}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotW}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={tick.t === 0 ? undefined : "3 4"}
              />
              <text
                x={MARGIN.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#64748b"
              >
                {tick.label}
              </text>
            </g>
          );
        })}
        {xs.map((x, index) => (
          <text
            key={x}
            x={xPosition(index)}
            y={MARGIN.top + plotH + 18}
            textAnchor="middle"
            fontSize="10.5"
            fill="#64748b"
          >
            {x.toLocaleString("es-PE")}
          </text>
        ))}
        {xLabel ? (
          <text
            x={MARGIN.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#334155"
          >
            {xLabel}
          </text>
        ) : null}
        {series.map((item) => {
          const points = item.points
            .map((point) => {
              const index = xs.indexOf(point.x);
              return {
                ...point,
                px: xPosition(index),
                py: yPosition(point.y),
              };
            })
            .sort((a, b) => a.x - b.x);
          return (
            <g key={item.name}>
              <polyline
                points={points.map((point) => `${point.px},${point.py}`).join(" ")}
                fill="none"
                stroke={item.color}
                strokeWidth="2.4"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {points.map((point) => (
                <circle
                  key={point.x}
                  cx={point.px}
                  cy={point.py}
                  r="4"
                  fill="#ffffff"
                  stroke={item.color}
                  strokeWidth="2.2"
                >
                  <title>
                    {item.name} · n={point.x} · {formatY(point.y)}
                  </title>
                </circle>
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export interface BarGroup {
  label: string;
  values: number[];
}

export function BarChart({
  groups,
  series,
  logScale = false,
  formatValue = (value: number) => value.toFixed(2),
  height = 280,
  xLabel,
  ariaLabel,
}: {
  groups: BarGroup[];
  series: Array<{ name: string; color: string }>;
  logScale?: boolean;
  formatValue?: (value: number) => string;
  height?: number;
  xLabel?: string;
  ariaLabel: string;
}) {
  const plotW = WIDTH - MARGIN.left - MARGIN.right;
  const plotH = height - MARGIN.top - MARGIN.bottom - 4;
  const values = groups.flatMap((group) => group.values);
  const maxRaw = Math.max(...values, 1e-12);
  const minPositive = Math.min(...values.filter((value) => value > 0), maxRaw);

  let minExp = 0;
  let maxExp = 1;
  if (logScale) {
    minExp = Math.floor(Math.log10(minPositive));
    maxExp = Math.ceil(Math.log10(maxRaw));
    if (maxExp <= minExp) maxExp = minExp + 1;
  }
  const tickStep = logScale
    ? Math.max(1, Math.ceil((maxExp - minExp) / 5))
    : 0;
  const linear = linearScale(maxRaw);

  const transform = (value: number) => {
    if (logScale) {
      return (
        (Math.log10(Math.max(value, 10 ** minExp)) - minExp) /
        (maxExp - minExp)
      );
    }
    return value / linear.max;
  };

  const ticks: Array<{ t: number; label: string }> = [];
  if (logScale) {
    for (let exp = minExp; exp <= maxExp; exp += tickStep) {
      ticks.push({
        t: (exp - minExp) / (maxExp - minExp),
        label: formatValue(10 ** exp),
      });
    }
  } else {
    for (const value of linear.ticks) {
      ticks.push({ t: value / linear.max, label: formatValue(value) });
    }
  }

  const groupWidth = plotW / Math.max(groups.length, 1);
  const innerPad = groupWidth * 0.14;
  const barArea = groupWidth - innerPad * 2;
  const slot = barArea / Math.max(series.length, 1);
  const barWidth = Math.min(46, slot * 0.72);
  const baseY = MARGIN.top + plotH;

  return (
    <div>
      <Legend items={series} />
      <svg
        viewBox={`0 0 ${WIDTH} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <rect
          x={MARGIN.left}
          y={MARGIN.top}
          width={plotW}
          height={plotH}
          fill="#ffffff"
          stroke="#e2e8f0"
        />
        {ticks.map((tick) => {
          const y = MARGIN.top + plotH * (1 - tick.t);
          return (
            <g key={tick.label}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotW}
                y1={y}
                y2={y}
                stroke="#e2e8f0"
                strokeDasharray={tick.t === 0 ? undefined : "3 4"}
              />
              <text
                x={MARGIN.left - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10.5"
                fill="#64748b"
              >
                {tick.label}
              </text>
            </g>
          );
        })}
        {groups.map((group, groupIndex) => {
          const groupStart = MARGIN.left + groupIndex * groupWidth;
          return (
            <g key={group.label}>
              {series.map((item, seriesIndex) => {
                const value = group.values[seriesIndex] ?? 0;
                const x =
                  groupStart +
                  innerPad +
                  seriesIndex * slot +
                  (slot - barWidth) / 2;
                const yTop = MARGIN.top + plotH * (1 - transform(value));
                const barHeight = Math.max(1, baseY - yTop);
                return (
                  <g key={item.name}>
                    <rect
                      x={x}
                      y={yTop}
                      width={barWidth}
                      height={barHeight}
                      rx="3"
                      fill={item.color}
                    >
                      <title>
                        {group.label} · {item.name} · {formatValue(value)}
                      </title>
                    </rect>
                    <text
                      x={x + barWidth / 2}
                      y={Math.max(MARGIN.top + 9, yTop - 5)}
                      textAnchor="middle"
                      fontSize="9.5"
                      fill="#334155"
                    >
                      {formatValue(value)}
                    </text>
                  </g>
                );
              })}
              <text
                x={groupStart + groupWidth / 2}
                y={MARGIN.top + plotH + 18}
                textAnchor="middle"
                fontSize="10.5"
                fill="#64748b"
              >
                {group.label}
              </text>
            </g>
          );
        })}
        {xLabel ? (
          <text
            x={MARGIN.left + plotW / 2}
            y={height - 6}
            textAnchor="middle"
            fontSize="11"
            fontWeight="600"
            fill="#334155"
          >
            {xLabel}
          </text>
        ) : null}
      </svg>
      {logScale ? (
        <p className="mt-1 text-right text-[10.5px] text-muted">
          Escala logaritmica en el eje vertical
        </p>
      ) : null}
    </div>
  );
}
