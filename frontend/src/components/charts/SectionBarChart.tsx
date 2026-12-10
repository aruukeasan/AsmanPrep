import { Bar, BarChart, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { colors } from '../../config';

export type SectionDatum = { name: string; percent: number; detail: string };

const BRAND_BAR = '#0d9488'; // brand-600, validated ≥3:1 on white

/** Horizontal bars: % correct per section. Single series → no legend; value at the bar tip. */
export default function SectionBarChart({
  data,
  caption,
}: {
  data: SectionDatum[];
  caption: string;
}) {
  return (
    <figure>
      <div className="h-56 w-full" aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            accessibilityLayer={false}
            data={data}
            layout="vertical"
            margin={{ top: 0, right: 44, bottom: 0, left: 0 }}
            barCategoryGap={14}
          >
            <XAxis type="number" domain={[0, 100]} hide />
            <YAxis
              type="category"
              dataKey="name"
              width={118}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              tick={{ fill: colors.ink, fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: '#f1f5f9' }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as SectionDatum | undefined;
                if (!active || !d) return null;
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                    <p className="font-semibold text-slate-900">{d.name}</p>
                    <p className="text-slate-600">
                      {d.percent}% · {d.detail}
                    </p>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="percent"
              fill={BRAND_BAR}
              barSize={22}
              radius={[0, 4, 4, 0]}
              background={{ fill: '#f1f5f9', radius: 4 }}
            >
              <LabelList
                dataKey="percent"
                position="right"
                formatter={(v) => `${v}%`}
                fill={colors.ink}
                fontSize={12}
                fontWeight={600}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 text-xs text-slate-500">{caption}</figcaption>
    </figure>
  );
}
