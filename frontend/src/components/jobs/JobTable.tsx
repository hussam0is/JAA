import { Link } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { StatusBadge } from '../shared/StatusBadge'
import { useJobsStore } from '../../store/jobsStore'
import type { JobListItem } from '../../types'

interface Props {
  jobs: JobListItem[]
  machines?: Record<string, string>
}

export function JobTable({ jobs, machines = {} }: Props) {
  const statusMap = useJobsStore((s) => s.statusMap)

  if (jobs.length === 0) {
    return <p className="text-sm text-gray-500 py-6 text-center">No jobs found.</p>
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-800 text-left text-gray-400 text-xs uppercase tracking-wide">
            <th className="py-3 px-4 font-medium">Name</th>
            <th className="py-3 px-4 font-medium">Framework</th>
            <th className="py-3 px-4 font-medium">Status</th>
            <th className="py-3 px-4 font-medium">Machine</th>
            <th className="py-3 px-4 font-medium">Created</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => {
            const liveStatus = statusMap[job.id] ?? job.status
            return (
              <tr key={job.id} className="border-b border-gray-800 hover:bg-gray-900 transition-colors">
                <td className="py-3 px-4">
                  <Link to={`/jobs/${job.id}`} className="text-indigo-400 hover:text-indigo-300 font-medium">
                    {job.name}
                  </Link>
                  <span className="ml-2 text-xs text-gray-500">{job.job_type}</span>
                </td>
                <td className="py-3 px-4">
                  <span className="text-gray-300 capitalize">{job.framework}</span>
                </td>
                <td className="py-3 px-4">
                  <StatusBadge status={liveStatus} />
                </td>
                <td className="py-3 px-4 text-gray-400">
                  {machines[job.machine_id] ?? job.machine_id.slice(0, 8)}
                </td>
                <td className="py-3 px-4 text-gray-500">
                  {formatDistanceToNow(new Date(job.created_at), { addSuffix: true })}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
