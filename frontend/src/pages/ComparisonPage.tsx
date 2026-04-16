import { useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { ComparisonChart } from '../components/metrics/ComparisonChart'
import { PageHeader } from '../components/shared/PageHeader'
import { GitCompare } from 'lucide-react'
import { EmptyState } from '../components/shared/EmptyState'

export function ComparisonPage() {
  const [params] = useSearchParams()
  const jobIds = (params.get('jobs') ?? '').split(',').filter(Boolean)

  // Fetch job names
  const jobQueries = useQuery({
    queryKey: ['jobs-multi', jobIds],
    queryFn: async () => {
      const results = await Promise.all(jobIds.map((id) => jobsApi.get(id)))
      return Object.fromEntries(results.map((j) => [j.id, j.name]))
    },
    enabled: jobIds.length > 0,
  })

  // We need an experiment ID to use the compare endpoint — use the first job's experiment_id
  // or fall back to direct metric fetching per job
  const { data: compareData } = useQuery({
    queryKey: ['compare', jobIds],
    queryFn: async () => {
      // Collect all metric keys across jobs
      const keySets = await Promise.all(jobIds.map((id) => jobsApi.getMetricKeys(id)))
      const allKeys = Array.from(new Set(keySets.flat()))

      // Fetch metrics per job per key
      const series = []
      for (const jobId of jobIds) {
        for (const key of allKeys) {
          const points = await jobsApi.getMetrics(jobId, { key })
          if (points.length > 0) {
            series.push({
              key,
              job_id: jobId,
              points: points.map((p) => ({ step: p.step, value: p.value, wall_time: p.wall_time })),
            })
          }
        }
      }
      return { keys: allKeys, series }
    },
    enabled: jobIds.length >= 2,
  })

  if (jobIds.length < 2) {
    return (
      <div>
        <PageHeader title="Compare Runs" subtitle="Select 2+ jobs from an experiment to compare" />
        <EmptyState
          icon={GitCompare}
          title="No runs selected"
          description="Navigate to an experiment and select 2 or more runs to compare here."
        />
      </div>
    )
  }

  const jobNames = jobQueries.data ?? {}

  type SeriesItem = { key: string; job_id: string; points: { step: number | null; value: number; wall_time: number | null }[] }
  // Group series by metric key
  const keyMap = new Map<string, SeriesItem[]>()
  compareData?.series.forEach((s) => {
    if (!keyMap.has(s.key)) keyMap.set(s.key, [])
    keyMap.get(s.key)!.push(s)
  })

  return (
    <div>
      <PageHeader
        title="Compare Runs"
        subtitle={`Comparing ${jobIds.length} runs`}
      />
      <div className="p-6">
        {!compareData && <p className="text-gray-400 text-sm">Loading metrics…</p>}
        {compareData != null && keyMap.size === 0 && (
          <p className="text-gray-400 text-sm">No shared metrics found for the selected jobs.</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from(keyMap.entries()).map(([key, seriesList]) => (
            <ComparisonChart key={key} metricKey={key} series={seriesList} jobNames={jobNames} />
          ))}
        </div>
      </div>
    </div>
  )
}
