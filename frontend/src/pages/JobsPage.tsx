import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Briefcase, Plus } from 'lucide-react'
import { jobsApi } from '../api/jobs'
import { machinesApi } from '../api/machines'
import { JobTable } from '../components/jobs/JobTable'
import { PageHeader } from '../components/shared/PageHeader'
import { EmptyState } from '../components/shared/EmptyState'

export function JobsPage() {
  const { data: jobs = [] } = useQuery({
    queryKey: ['jobs'],
    queryFn: () => jobsApi.list(),
    refetchInterval: 10_000,
  })

  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: machinesApi.list })
  const machineMap = Object.fromEntries(machines.map((m) => [m.id, m.name]))

  return (
    <div>
      <PageHeader
        title="Jobs"
        subtitle="All training and evaluation runs"
        action={
          <Link to="/jobs/new" className="btn-primary flex items-center gap-2">
            <Plus size={16} />
            New Job
          </Link>
        }
      />
      <div className="p-6">
        {jobs.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No jobs yet"
            description="Submit your first training or evaluation job."
            action={
              <Link to="/jobs/new" className="btn-primary">
                New Job
              </Link>
            }
          />
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <JobTable jobs={jobs} machines={machineMap} />
          </div>
        )}
      </div>
    </div>
  )
}
