import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery, useMutation } from '@tanstack/react-query'
import { frameworksApi } from '../api/frameworks'
import { machinesApi } from '../api/machines'
import { experimentsApi } from '../api/experiments'
import { jobsApi } from '../api/jobs'
import { FrameworkSelector } from '../components/jobs/FrameworkSelector'
import { ConfigEditor } from '../components/jobs/ConfigEditor'
import { PageHeader } from '../components/shared/PageHeader'
import type { JobCreate } from '../types'

type Step = 1 | 2 | 3

export function JobCreatePage() {
  const navigate = useNavigate()
  const [step, setStep] = useState<Step>(1)
  const [form, setForm] = useState<Partial<JobCreate>>({
    job_type: 'training',
    framework: 'custom',
    metrics_source: 'stdout',
    command: '',
    config_json: '{}',
    tags: [],
  })

  const { data: frameworks = [] } = useQuery({ queryKey: ['frameworks'], queryFn: frameworksApi.list })
  const { data: machines = [] } = useQuery({ queryKey: ['machines'], queryFn: machinesApi.list })
  const { data: experiments = [] } = useQuery({ queryKey: ['experiments'], queryFn: experimentsApi.list })

  const createJob = useMutation({
    mutationFn: jobsApi.create,
    onSuccess: (job) => navigate(`/jobs/${job.id}`),
  })

  const set = <K extends keyof JobCreate>(k: K, v: JobCreate[K]) =>
    setForm((f) => ({ ...f, [k]: v }))

  const handleFrameworkSelect = (id: string) => {
    const template = frameworks.find((f) => f.id === id)
    set('framework', id)
    if (template) {
      set('command', template.default_command)
      set('config_json', JSON.stringify(extractDefaults(template.config_schema as SchemaObj), null, 2))
    }
  }

  const canSubmit =
    form.name && form.machine_id && form.command && form.framework

  return (
    <div>
      <PageHeader title="New Job" subtitle="Configure and submit a training or evaluation run" />

      <div className="p-6 max-w-3xl">
        {/* Step indicator */}
        <div className="flex items-center gap-3 mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium ${
                  step === s
                    ? 'bg-indigo-600 text-white'
                    : step > s
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-700 text-gray-400'
                }`}
              >
                {s}
              </div>
              <span className={`text-sm ${step === s ? 'text-gray-100' : 'text-gray-500'}`}>
                {s === 1 ? 'Framework' : s === 2 ? 'Config' : 'Submit'}
              </span>
              {s < 3 && <div className="w-8 h-px bg-gray-700" />}
            </div>
          ))}
        </div>

        {step === 1 && (
          <div>
            <h3 className="text-sm font-medium text-gray-300 mb-4">Choose framework</h3>
            <FrameworkSelector
              templates={frameworks}
              selected={form.framework ?? 'custom'}
              onSelect={handleFrameworkSelect}
            />
            <button className="btn-primary mt-6" onClick={() => setStep(2)}>
              Next →
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <h3 className="text-sm font-medium text-gray-300">Job configuration</h3>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Job Name *</span>
              <input
                className="input w-full"
                placeholder="e.g. bert-finetune-lr1e-4"
                value={form.name ?? ''}
                onChange={(e) => set('name', e.target.value)}
              />
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Machine *</span>
              <select
                className="input w-full"
                value={form.machine_id ?? ''}
                onChange={(e) => set('machine_id', e.target.value)}
              >
                <option value="">— select machine —</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.hostname})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Experiment (optional)</span>
              <select
                className="input w-full"
                value={form.experiment_id ?? ''}
                onChange={(e) => set('experiment_id', e.target.value || undefined)}
              >
                <option value="">— none —</option>
                {experiments.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Job Type</span>
              <select
                className="input"
                value={form.job_type}
                onChange={(e) => set('job_type', e.target.value as 'training' | 'evaluation')}
              >
                <option value="training">Training</option>
                <option value="evaluation">Evaluation</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Command *</span>
              <input
                className="input w-full font-mono text-sm"
                placeholder="python train.py --config {config_path}"
                value={form.command ?? ''}
                onChange={(e) => set('command', e.target.value)}
              />
              <p className="text-xs text-gray-600 mt-1">Use {'{config_path}'} to inject uploaded config file path</p>
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-2 block">Config (JSON/YAML)</span>
              <ConfigEditor
                value={form.config_json ?? '{}'}
                onChange={(v) => set('config_json', v)}
              />
            </label>

            <label className="block">
              <span className="text-xs text-gray-400 mb-1 block">Remote config file path (optional)</span>
              <input
                className="input w-full font-mono text-sm"
                placeholder="/tmp/config.yaml"
                value={form.config_file_remote ?? ''}
                onChange={(e) => set('config_file_remote', e.target.value || undefined)}
              />
            </label>

            <div className="flex gap-3 pt-2">
              <button className="btn-ghost" onClick={() => setStep(1)}>← Back</button>
              <button className="btn-primary" onClick={() => setStep(3)} disabled={!form.name || !form.machine_id || !form.command}>
                Next →
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <h3 className="text-sm font-medium text-gray-300">Review & Submit</h3>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 space-y-2 text-sm">
              <Row label="Name" value={form.name ?? ''} />
              <Row label="Framework" value={form.framework ?? ''} />
              <Row label="Job Type" value={form.job_type ?? ''} />
              <Row label="Machine" value={machines.find((m) => m.id === form.machine_id)?.name ?? form.machine_id ?? ''} />
              <Row label="Command" value={form.command ?? ''} mono />
              <Row label="Metrics Source" value={form.metrics_source ?? 'stdout'} />
            </div>
            {createJob.error && (
              <p className="text-sm text-red-400">{String(createJob.error)}</p>
            )}
            <div className="flex gap-3">
              <button className="btn-ghost" onClick={() => setStep(2)}>← Back</button>
              <button
                className="btn-primary"
                disabled={!canSubmit || createJob.isPending}
                onClick={() => createJob.mutate(form as JobCreate)}
              >
                {createJob.isPending ? 'Submitting…' : 'Submit Job'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex gap-3">
      <span className="text-gray-400 w-36 shrink-0">{label}</span>
      <span className={`text-gray-200 break-all ${mono ? 'font-mono text-xs' : ''}`}>{value}</span>
    </div>
  )
}

// Extract default values from a JSON Schema
interface SchemaObj {
  properties?: Record<string, { default?: unknown }>
}
function extractDefaults(schema: SchemaObj): Record<string, unknown> {
  const props = schema?.properties ?? {}
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(props)) {
    if ('default' in v) out[k] = v.default
  }
  return out
}
