import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Server, Plus, Trash2, Wifi } from 'lucide-react'
import { machinesApi } from '../api/machines'
import { MachineForm } from '../components/machines/MachineForm'
import { ConnectivityBadge } from '../components/machines/ConnectivityBadge'
import { PageHeader } from '../components/shared/PageHeader'
import { EmptyState } from '../components/shared/EmptyState'
import type { MachineCreate, ConnectivityResult } from '../types'

export function MachinesPage() {
  const qc = useQueryClient()
  const [showForm, setShowForm] = useState(false)
  const [testing, setTesting] = useState<Record<string, ConnectivityResult | null>>({})
  const [testingId, setTestingId] = useState<string | null>(null)

  const { data: machines = [] } = useQuery({
    queryKey: ['machines'],
    queryFn: machinesApi.list,
  })

  const createMachine = useMutation({
    mutationFn: machinesApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['machines'] })
      setShowForm(false)
    },
  })

  const deleteMachine = useMutation({
    mutationFn: machinesApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['machines'] }),
  })

  const handleTest = async (id: string) => {
    setTestingId(id)
    try {
      const result = await machinesApi.test(id)
      setTesting((prev) => ({ ...prev, [id]: result }))
      qc.invalidateQueries({ queryKey: ['machines'] })
    } finally {
      setTestingId(null)
    }
  }

  return (
    <div>
      <PageHeader
        title="Machines"
        subtitle="Remote SSH machines (via Tailscale) where jobs run"
        action={
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            Add Machine
          </button>
        }
      />

      {showForm && (
        <div className="mx-6 mt-6 bg-gray-900 border border-gray-700 rounded-xl p-6">
          <h3 className="text-base font-medium mb-4">New Machine</h3>
          <MachineForm
            onSubmit={(data: MachineCreate) => createMachine.mutate(data)}
            onCancel={() => setShowForm(false)}
            loading={createMachine.isPending}
          />
        </div>
      )}

      <div className="p-6">
        {machines.length === 0 && !showForm ? (
          <EmptyState
            icon={Server}
            title="No machines yet"
            description="Add a remote machine to start submitting jobs."
            action={
              <button className="btn-primary" onClick={() => setShowForm(true)}>
                Add Machine
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {machines.map((m) => {
              const testResult = testing[m.id]
              return (
                <div key={m.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-medium text-gray-100">{m.name}</h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {m.ssh_user}@{m.hostname}:{m.ssh_port}
                      </p>
                    </div>
                    <ConnectivityBadge
                      status={m.status as 'unknown' | 'online' | 'offline'}
                      latency={testResult?.latency_ms}
                    />
                  </div>
                  <p className="text-xs text-gray-600 mb-4">Working dir: {m.working_dir}</p>
                  {testResult && !testResult.success && (
                    <p className="text-xs text-red-400 mb-3">{testResult.error}</p>
                  )}
                  <div className="flex gap-2">
                    <button
                      className="btn-ghost flex items-center gap-1.5 text-xs"
                      onClick={() => handleTest(m.id)}
                      disabled={testingId === m.id}
                    >
                      <Wifi size={13} />
                      {testingId === m.id ? 'Testing…' : 'Test'}
                    </button>
                    <button
                      className="btn-ghost flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300"
                      onClick={() => {
                        if (confirm(`Delete machine "${m.name}"?`)) deleteMachine.mutate(m.id)
                      }}
                    >
                      <Trash2 size={13} />
                      Delete
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
