import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { colors, exam } from '../../config';

export type ScorePoint = { label: string; date: string; score: number };

const LINE = '#0d9488'; // brand-600 (validated ≥3:1 on white)
const GRID = '#e2e8f0';

/** Y axis from the lowest to the highest value shown (scores, target, threshold), in steps of 20. */
function yScale(values: number[]) {
  const step = 20;
  const lo = Math.max(0, Math.floor(Math.min(...values) / step) * step);
  const hi = Math.min(exam.mainMaxScore, Math.ceil(Math.max(...values) / step) * step);
  const ticks: number[] = [];
  for (let v = lo; v <= hi; v += step) ticks.push(v);
  return { domain: [lo, hi] as [number, number], ticks };
}

/**
 * Single-series line: score over time. No legend (the title names it), value label at the end,
 * crosshair tooltip, target and threshold as labelled reference lines.
 */
export default function ScoreLineChart({
  data,
  target,
  threshold,
  targetLabel,
  thresholdLabel,
}: {
  data: ScorePoint[];
  target: number;
  threshold: number;
  targetLabel: string;
  thresholdLabel: string;
}) {
  const last = data.length - 1;
  const y = yScale([...data.map((d) => d.score), target, threshold]);
  return (
    <div className="h-64 w-full" aria-hidden>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          accessibilityLayer={false}
          data={data}
          margin={{ top: 16, right: 28, bottom: 4, left: -16 }}
        >
          <CartesianGrid stroke={GRID} vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={{ fill: colors.muted, fontSize: 12 }}
            padding={{ left: 16, right: 16 }}
          />
          <YAxis
            domain={y.domain}
            ticks={y.ticks}
            tickLine={false}
            axisLine={false}
            tick={{ fill: colors.muted, fontSize: 12 }}
          />
          <ReferenceLine
            y={target}
            stroke={colors.ink}
            strokeWidth={1}
            label={{
              value: targetLabel,
              position: 'insideTopRight',
              fill: colors.ink,
              fontSize: 11,
              fontWeight: 600,
            }}
          />
          <ReferenceLine
            y={threshold}
            stroke={colors.muted}
            strokeWidth={1}
            label={{
              value: thresholdLabel,
              position: 'insideBottomRight',
              fill: colors.muted,
              fontSize: 11,
            }}
          />
          <Tooltip
            cursor={{ stroke: '#94a3b8', strokeWidth: 1 }}
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload as ScorePoint | undefined;
              if (!active || !d) return null;
              return (
                <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                  <p className="text-slate-500">
                    {d.date} · {d.label}
                  </p>
                  <p className="text-base font-bold text-slate-900">{d.score}</p>
                </div>
              );
            }}
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke={LINE}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            dot={{ r: 4.5, fill: LINE, stroke: '#fff', strokeWidth: 2 }}
            activeDot={{ r: 6, fill: LINE, stroke: '#fff', strokeWidth: 2 }}
            label={({ x, y, index, value }) =>
              index === last ? (
                <text
                  key="end"
                  x={Number(x)}
                  y={Number(y) - 12}
                  textAnchor="middle"
                  fill={colors.ink}
                  fontSize={13}
                  fontWeight={700}
                >
                  {value}
                </text>
              ) : (
                <g key={index} />
              )
            }
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
