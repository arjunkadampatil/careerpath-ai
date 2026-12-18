
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { CSSProperties } from 'react';

export interface ChartTheme { ink: string; grid: string; primary: string; colors: string[]; tooltip: CSSProperties }

export function SkillBars({ data, have, theme }: { data: Array<{ skill: string; share: number }>; have: Set<string>; theme: ChartTheme }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 36, top: 0, bottom: 0 }} barCategoryGap={4}>
        <CartesianGrid horizontal={false} stroke={theme.grid} />
        <XAxis type="number" unit="%" tick={{ fill: theme.ink, fontSize: 12 }} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="skill"
          width={150}
          tick={{ fill: theme.ink, fontSize: 12 }}
          tickFormatter={(s: string) => (have.has(s) ? `✓ ${s}` : s)}
          axisLine={false}
          tickLine={false}
          interval={0}
        />
        <Tooltip cursor={{ fill: theme.grid, opacity: 0.5 }} contentStyle={theme.tooltip} formatter={(v) => [`${v}% of postings`, 'Share']} />
        <Bar dataKey="share" fill={theme.primary} radius={[0, 4, 4, 0]} isAnimationActive={false} label={{ position: 'right', fill: theme.ink, fontSize: 11, formatter: (v: unknown) => `${v}%` }} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function MonthlyLines({ data, skills, theme }: { data: Array<Record<string, string | number>>; skills: string[]; theme: ChartTheme }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ left: 0, right: 16, top: 8, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke={theme.grid} />
        <XAxis dataKey="label" tick={{ fill: theme.ink, fontSize: 12 }} axisLine={{ stroke: theme.grid }} tickLine={false} />
        <YAxis unit="%" tick={{ fill: theme.ink, fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
        <Tooltip contentStyle={theme.tooltip} formatter={(v, name) => [`${v}%`, name]} />
        <Legend wrapperStyle={{ color: theme.ink, fontSize: 13 }} />
        {skills.map((s, i) => (
          <Line key={s} dataKey={s} stroke={theme.colors[i]} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
