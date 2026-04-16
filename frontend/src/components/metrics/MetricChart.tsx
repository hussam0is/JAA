import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts'
import type { LiveMetricPoint } from '../../store/metricsStore'

interface Props {
  title: string
  data: LiveMetricPoint[]
  color?: string
}

export function MetricChart({ title, data, color = '#6366f1' }: Props) {
  const formatted = data.map((p, i) => ({
    x: p.step ?? i,
    y: typeof p.value === 'number' ? Number(p.value.toFixed(6)) : p.value,
  }))

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <h3 className="text-sm font-medium text-gray-300 mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={180}>
        <LineChart data={formatted} margin={{ top: 4, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
          <XAxis
            dataKey="x"
            tick={{ fill: '#6b7280', fontSize: 11 }}
            label={{ value: 'step', position: 'insideBottomRight', fill: '#4b5563', fontSize: 11, offset: -4 }}
          />
          <YAxis tick={{ fill: '#6b7280', fontSize: 11 }} width={60} />
          <Tooltip
            contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '6px' }}
            labelStyle={{ color: '#9ca3af', fontSize: 11 }}
            itemStyle={{ color: color }}
          />
          <Line
            type="monotone"
            dataKey="y"
            stroke={color}
            dot={false}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
