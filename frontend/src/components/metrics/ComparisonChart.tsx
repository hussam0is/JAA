import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import type { MetricSeries } from '../../types'

const COLORS = ['#6366f1', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#a78bfa']

interface Props {
  metricKey: string
  series: MetricSeries[]
  jobNames?: Record<string, string>
}

export function ComparisonChart({ metricKey, series, jobNames = {} }: Props) {
  // Merge all series into unified step-indexed objects
  const allSteps = Array.from(
    new Set(series.flatMap((s) => s.points.map((p) => p.step ?? 0)))
  ).sort((a, b) => a - b)

  const data = allSteps.map((step) => {
    const row: Record<string, number | null> = { step }
    series.forEach((s) => {
      const point = s.points.find((p) => (p.step ?? 0) === step)
      row[s.job_id] = point ? point.value : null
    })
    return row
  })

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">{metricKey}</h3>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis dataKey="step" tick={{ fill: '#6b7280', fontSize: 11 }} />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} width={60} />
          <Tooltip
            contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '6px' }}
            labelStyle={{ color: '#9ca3af', fontSize: 11 }}
          />
          <Legend
            formatter={(value) => jobNames[value] ?? value.slice(0, 8)}
            wrapperStyle={{ fontSize: 11 }}
          />
          {series.map((s, i) => (
            <Line
              key={s.job_id}
              type="monotone"
              dataKey={s.job_id}
              name={jobNames[s.job_id] ?? s.job_id}
              stroke={COLORS[i % COLORS.length]}
              dot={false}
              strokeWidth={2}
              isAnimationActive={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
