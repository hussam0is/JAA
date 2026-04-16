import { useMetricsStore } from '../../store/metricsStore'
import { MetricChart } from './MetricChart'

const COLORS = [
  '#6366f1', '#22d3ee', '#f59e0b', '#10b981',
  '#f43f5e', '#a78bfa', '#34d399', '#fb923c',
]

interface Props {
  jobId: string
}

export function MetricGrid({ jobId }: Props) {
  const metrics = useMetricsStore((s) => s.metrics[jobId] ?? {})
  const keys = Object.keys(metrics)

  if (keys.length === 0) {
    return (
      <p className="text-sm text-gray-500 py-8 text-center">
        No metrics yet. Waiting for the job to emit data…
      </p>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {keys.map((key, i) => (
        <MetricChart
          key={key}
          title={key}
          data={metrics[key]}
          color={COLORS[i % COLORS.length]}
        />
      ))}
    </div>
  )
}
