import { useState } from 'react'
import type { MachineCreate } from '../../types'

interface Props {
  onSubmit: (data: MachineCreate) => void
  onCancel: () => void
  loading?: boolean
}

export function MachineForm({ onSubmit, onCancel, loading }: Props) {
  const [form, setForm] = useState<MachineCreate>({
    name: '',
    hostname: '',
    ssh_port: 22,
    ssh_user: '',
    ssh_key_path: '',
    working_dir: '/tmp',
  })

  const set = (k: keyof MachineCreate, v: string | number) =>
    setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Display Name" required>
          <input
            className="input"
            placeholder="gpu-box-1"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            required
          />
        </Field>
        <Field label="Hostname / Tailscale IP" required>
          <input
            className="input"
            placeholder="100.x.y.z or hostname"
            value={form.hostname}
            onChange={(e) => set('hostname', e.target.value)}
            required
          />
        </Field>
        <Field label="SSH User" required>
          <input
            className="input"
            placeholder="ubuntu"
            value={form.ssh_user}
            onChange={(e) => set('ssh_user', e.target.value)}
            required
          />
        </Field>
        <Field label="SSH Port">
          <input
            className="input"
            type="number"
            value={form.ssh_port}
            onChange={(e) => set('ssh_port', Number(e.target.value))}
          />
        </Field>
        <Field label="SSH Key Path">
          <input
            className="input"
            placeholder="~/.ssh/id_rsa"
            value={form.ssh_key_path ?? ''}
            onChange={(e) => set('ssh_key_path', e.target.value)}
          />
        </Field>
        <Field label="Working Directory">
          <input
            className="input"
            placeholder="/home/ubuntu"
            value={form.working_dir}
            onChange={(e) => set('working_dir', e.target.value)}
          />
        </Field>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary" disabled={loading}>
          {loading ? 'Adding…' : 'Add Machine'}
        </button>
        <button type="button" className="btn-ghost" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-sm text-gray-400 mb-1 block">
        {label}
        {required && <span className="text-red-400 ml-0.5">*</span>}
      </span>
      {children}
    </label>
  )
}
