import clsx from 'clsx'
import type { FrameworkTemplate } from '../../types'

interface Props {
  templates: FrameworkTemplate[]
  selected: string
  onSelect: (id: string) => void
}

export function FrameworkSelector({ templates, selected, onSelect }: Props) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
      {templates.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => onSelect(t.id)}
          className={clsx(
            'text-left p-4 rounded-xl border transition-all',
            selected === t.id
              ? 'border-indigo-500 bg-indigo-950 ring-1 ring-indigo-500'
              : 'border-gray-700 bg-gray-900 hover:border-gray-600'
          )}
        >
          <div className="font-medium text-sm text-gray-100 mb-1">{t.display_name}</div>
          <div className="text-xs text-gray-400 line-clamp-2">{t.description}</div>
        </button>
      ))}
      <button
        type="button"
        onClick={() => onSelect('custom')}
        className={clsx(
          'text-left p-4 rounded-xl border transition-all',
          selected === 'custom'
            ? 'border-indigo-500 bg-indigo-950 ring-1 ring-indigo-500'
            : 'border-gray-700 bg-gray-900 hover:border-gray-600'
        )}
      >
        <div className="font-medium text-sm text-gray-100 mb-1">Custom</div>
        <div className="text-xs text-gray-400">Any script — provide command directly</div>
      </button>
    </div>
  )
}
