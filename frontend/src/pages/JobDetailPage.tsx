import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow, format } from 'date-fns'
import { XCircle, RefreshCw, ArrowLeft } from 'lucide-react'
import { jobsApi } from '../api/jobs'
import { machinesApi } from '../api/machines'
import { MetricGrid } from '../components/metrics/MetricGrid'
import { LogViewer } from '../components/shared/LogViewer'
import { ConfigEditor } from '../components/jobs/ConfigEditor'
import { StatusBadge } from '../components/shared/StatusBadge'
import { useJobStream } from '../ws/useJobStream'
import { useMetricsStore } from '../store/metricsStore'
import { useJobsStore } from '../store/jobsStore'

type Tab = 'metrics' | 'logs' | 'config' | 'info'

export function JobDetailPage() {
  const { id } = useParams<{ id: string }>()
  const qc = useQueryClient()
  const [tab, setTab] = useState<Tab>('metrics')

  const { data: job, refetch } = useQuery({
    queryKey: ['jobs', id],
    queryFn: () => jobsApi.get(id!),
    enabled: !!id,
    refetchInterval: (q) => {
      const status = q.state.data?.status
      return status === 'running' || status === 'pending' ? 5000 : false
    },
  })

  const { data: logs = [] } = useQuery({
    queryKey: ['jobs', id, 'logs'],
    queryFn: () => jobsApi.getLogs(id!),
    enabled: !!id && tab === 'logs',
  })

  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: machinesApi.list })
  const machine = machines.find((m) => m.id === job?.machine_id)

  const cancelJob = useMutation({
    mutationFn: () => jobsApi.cancel(id!),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['jobs', id] }); refetch() },
  })

  const resubmit = useMutation({
    mutationFn: () => jobsApi.resubmit(id!),
    onSuccess: (newJob) => { qc.invalidateQueries({ queryKey: ['jobs'] }); window.location.href = `/jobs/${newJob.id}` },
  })

  // Seed historical metrics into store on load
  const setMetrics = useMetricsStore((s) => s.setMetrics)
  const { data: metricKeys = [] } = useQuery({
    queryKey: ['jobs', id, 'metric-keys'],
    queryFn: () => jobsApi.getMetricKeys(id!),
    enabled: !!id,
  })

  useEffect(() => {
    if (!id || metricKeys.length === 0) return
    metricKeys.forEach(async (key) => {
      const points = await jobsApi.getMetrics(id, { key })
      setMetrics(id, key, points.map((p) => ({ step: p.step, value: p.value, wall_time: p.wall_time })))
    })
  }, [id, metricKeys.join(',')])

  // Live stream
  useJobStream(id && (job?.status === 'running' || job?.status === 'pending') ? [id] : [])

  const liveStatus = useJobsStore((s) => (id ? s.statusMap[id] : undefined)) ?? job?.status

  if (!job) return <div className="p-6 text-gray-400">Loading…</div>

  const tabs: Tab[] = ['metrics', 'logs', 'config', 'info']

  return (
    <div>
      {/* Header */}
      <div className="px-6 py-5 border-b border-gray-800">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link to="/jobs" className="text-gray-500 hover:text-gray-300">
                <ArrowLeft size={16} />
              </Link>
              <h1 className="text-xl font-semibold">{job.name}</h1>
              {liveStatus && <StatusBadge status={liveStatus} />}
            </div>
            <p className="text-sm text-gray-400">
              {job.framework} · {job.job_type} · {machine?.name ?? job.machine_id.slice(0, 8)}
              {job.started_at && ` · Started ${formatDistanceToNow(new Date(job.started_at), { addSuffix: true })}`}
            </p>
          </div>
          <div className="flex gap-2">
            {(job.status === 'running') && (
              <button
                className="btn-ghost flex items-center gap-1.5 text-red-400 text-sm"
                onClick={() => cancelJob.mutate()}
              >
                <XCircle size={15} />
                Cancel
              </button>
            )}
            <button
              className="btn-ghost flex items-center gap-1.5 text-sm"
              onClick={() => resubmit.mutate()}
              disabled={resubmit.isPending}
            >
              <RefreshCw size={15} />
              Resubmit
            </button>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800 px-6">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-3 text-sm capitalize border-b-2 transition-colors ${
              tab === t
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-6">
        {tab === 'metrics' && <MetricGrid jobId={id!} />}
        {tab === 'logs' && <LogViewer jobId={id!} historicalLogs={logs} />}
        {tab === 'config' && (
          <ConfigEditor value={job.config_json ?? '{}'} onChange={() => {}} readOnly />
        )}
        {tab === 'info' && (
          <div className="space-y-3 text-sm max-w-lg">
            <InfoRow label="Job ID" value={job.id} mono />
            <InfoRow label="Status" value={liveStatus ?? job.status} />
            <InfoRow label="Exit Code" value={job.exit_code != null ? String(job.exit_code) : '—'} />
            <InfoRow label="PID" value={job.pid != null ? String(job.pid) : '—'} />
            <InfoRow label="Command" value={job.command} mono />
            <InfoRow label="Metrics Source" value={job.metrics_source} />
            <InfoRow label="Created" value={format(new Date(job.created_at), 'PPpp')} />
            {job.started_at && <InfoRow label="Started" value={format(new Date(job.started_at), 'PPpp')} />}
            {job.finished_at && <InfoRow label="Finished" value={format(new Date(job.finished_at), 'PPpp')} />}
            {job.notes && (
              <div className="mt-4">
                <span className="text-gray-400 text-xs uppercase tracking-wide">Notes</span>
                <p className="mt-1 text-gray-300 whitespace-pre-wrap">{job.notes}</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex gap-3">
      <span className="text-gray-400 w-32 shrink-0">{label}</span>
      <span className={`text-gray-200 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  )
}
