import { useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { jobsApi } from '../api/jobs'
import { experimentsApi } from '../api/experiments'
import { machinesApi } from '../api/machines'
import { JobTable } from '../components/jobs/JobTable'
import { PageHeader } from '../components/shared/PageHeader'
import { GitCompare } from 'lucide-react'

export function ExperimentDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [selected, _setSelected] = useState<Set<string>>(new Set())

  const { data: exp } = useQuery({
    queryKey: ['experiments', id],
    queryFn: () => experimentsApi.get(id!),
    enabled: !!id,
  })

  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs', { experiment_id: id }],
    queryFn: () => jobsApi.list({ experiment_id: id! }),
    enabled: !!id,
  })

  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: machinesApi.list })
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m.name]))

  const handleCompare = () => {
    const ids = Array.from(selected)
    navigate(`/compare?jobs=${ids.join(',')}`)
  }

  return (
    <div>
      <PageHeader
        title={exp?.name ?? 'Experiment'}
        subtitle={exp?.description ?? undefined}
        action={
          <div className="flex gap-2">
            {selected.size >= 2 && (
              <button className="btn-primary flex items-center gap-2" onClick={handleCompare}>
                <GitCompare size={15} />
                Compare {selected.size} runs
              </button>
            )}
            <Link to="/jobs/new" className="btn-ghost">
              + Add Run
            </Link>
          </div>
        }
      />

      <div className="p-6">
        <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-800 text-xs text-gray-400">
            Click rows to select for comparison
          </div>
          <JobTable jobs={jobs} machines={machineMap} />
        </div>
      </div>
    </div>
  )
}
