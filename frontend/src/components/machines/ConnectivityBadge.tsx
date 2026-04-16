import clsx from 'clsx'

interface Props {
  status: 'unknown' | 'online' | 'offline'
  latency?: number | null
}

export function ConnectivityBadge({ status, latency }: Props) {
  return (
    <span
      className={clsx('flex items-center gap-1.5 text-xs font-medium px-2 py-0.5 rounded-full', {
        'bg-green-900 text-green-300': status === 'online',
        'bg-red-900 text-red-300': status === 'offline',
        'bg-gray-700 text-gray-400': status === 'unknown',
      })}
    >
      <span
        className={clsx('w-1.5 h-1.5 rounded-full', {
          'bg-green-400': status === 'online',
          'bg-red-400': status === 'offline',
          'bg-gray-400': status === 'unknown',
        })}
      />
      {status === 'online' ? (latency ? `${latency}ms` : 'Online') : status === 'offline' ? 'Offline' : 'Unknown'}
    </span>
  )
}
