import { useState } from 'react'
import Editor from '@monaco-editor/react'
import clsx from 'clsx'

interface Props {
  value: string
  onChange: (v: string) => void
  readOnly?: boolean
}

export function ConfigEditor({ value, onChange, readOnly = false }: Props) {
  const [mode, setMode] = useState<'json' | 'yaml'>('json')

  return (
    <div className="border border-gray-700 rounded-xl overflow-hidden">
      <div className="flex items-center gap-1 px-3 py-2 bg-gray-900 border-b border-gray-700">
        <span className="text-xs text-gray-400 mr-2">Config format:</span>
        {(['json', 'yaml'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={clsx(
              'text-xs px-2 py-0.5 rounded transition-colors',
              mode === m ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-gray-200'
            )}
          >
            {m.toUpperCase()}
          </button>
        ))}
      </div>
      <Editor
        height="240px"
        language={mode}
        value={value}
        onChange={(v) => onChange(v ?? '')}
        theme="vs-dark"
        options={{
          readOnly,
          minimap: { enabled: false },
          scrollBeyondLastLine: false,
          fontSize: 13,
          tabSize: 2,
          wordWrap: 'on',
        }}
      />
    </div>
  )
}
