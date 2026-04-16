import clsx from 'clsx'
import type { JobStatus } from '../../types'

const statusConfig: Record<JobStatus, { label: string; classes: string }> = {
  pending:   { label: 'Pending',   classes: 'bg-gray-700 text-gray-300' },
  queued:    { label: 'Queued',    classes: 'bg-yellow-900 text-yellow-300' },
  running:   { label: 'Running',   classes: 'bg-blue-900 text-blue-300 animate-pulse' },
  completed: { label: 'Completed', classes: 'bg-green-900 text-green-300' },
  failed:    { label: 'Failed',    classes: 'bg-red-900 text-red-300' },
  cancelled: { label: 'Cancelled', classes: 'bg-gray-700 text-gray-400' },
}

export function StatusBadge({ status }: { status: JobStatus }) {
  const { label, classes } = statusConfig[status] ?? { label: status, classes: 'bg-gray-700 text-gray-300' }
  return (
    <span className={clsx('px-2 py-0.5 rounded-full text-xs font-medium', classes)}>
      {label}
    </span>
  )
}
