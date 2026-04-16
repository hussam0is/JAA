import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { FlaskConical, Plus, Trash2 } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { experimentsApi } from '../api/experiments'
import { PageHeader } from '../components/shared/PageHeader'
import { EmptyState } from '../components/shared/EmptyState'

export function ExperimentsPage() {
  const qc = useQueryClient()
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [showForm, setShowForm] = useState(false)

  const { data: experiments = [] } = useQuery({
    queryKey: ['experiments'],
    queryFn: experimentsApi.list,
  })

  const createExp = useMutation({
    mutationFn: experimentsApi.create,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['experiments'] })
      setShowForm(false)
      setNewName('')
      setNewDesc('')
    },
  })

  const deleteExp = useMutation({
    mutationFn: experimentsApi.delete,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['experiments'] }),
  })

  return (
    <div>
      <PageHeader
        title="Experiments"
        subtitle="Group related training runs for comparison"
        action={
          <button className="btn-primary flex items-center gap-2" onClick={() => setShowForm(true)}>
            <Plus size={16} />
            New Experiment
          </button>
        }
      />

      {showForm && (
        <div className="mx-6 mt-6 bg-gray-900 border border-gray-700 rounded-xl p-6">
          <h3 className="text-base font-medium mb-4">New Experiment</h3>
          <div className="space-y-3 max-w-md">
            <input
              className="input w-full"
              placeholder="Experiment name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
            />
            <input
              className="input w-full"
              placeholder="Description (optional)"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
            />
            <div className="flex gap-2">
              <button
                className="btn-primary"
                onClick={() => createExp.mutate({ name: newName, description: newDesc || undefined })}
                disabled={!newName.trim() || createExp.isPending}
              >
                Create
              </button>
              <button className="btn-ghost" onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-6">
        {experiments.length === 0 && !showForm ? (
          <EmptyState
            icon={FlaskConical}
            title="No experiments yet"
            description="Create an experiment to group and compare training runs."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {experiments.map((exp) => (
              <div key={exp.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start justify-between mb-2">
                  <Link to={`/experiments/${exp.id}`} className="font-medium text-indigo-400 hover:text-indigo-300">
                    {exp.name}
                  </Link>
                  <button
                    className="text-gray-600 hover:text-red-400 transition-colors"
                    onClick={() => {
                      if (confirm(`Delete experiment "${exp.name}"?`)) deleteExp.mutate(exp.id)
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                {exp.description && <p className="text-sm text-gray-400 mb-3">{exp.description}</p>}
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>{exp.job_count} run{exp.job_count !== 1 ? 's' : ''}</span>
                  <span>{formatDistanceToNow(new Date(exp.created_at), { addSuffix: true })}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
