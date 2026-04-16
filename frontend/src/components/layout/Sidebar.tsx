import { NavLink } from 'react-router-dom'
import { Server, FlaskConical, Briefcase, GitCompare, BarChart2 } from 'lucide-react'
import clsx from 'clsx'

const links = [
  { to: '/machines', icon: Server, label: 'Machines' },
  { to: '/experiments', icon: FlaskConical, label: 'Experiments' },
  { to: '/jobs', icon: Briefcase, label: 'Jobs' },
  { to: '/compare', icon: GitCompare, label: 'Compare' },
]

export function Sidebar() {
  return (
    <aside className="w-56 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="flex items-center gap-2 px-4 py-5 border-b border-gray-800">
        <BarChart2 className="text-indigo-400" size={22} />
        <span className="text-lg font-semibold tracking-tight">JAA</span>
      </div>
      <nav className="flex-1 py-4 space-y-1 px-2">
        {links.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:bg-gray-800 hover:text-gray-100'
              )
            }
          >
            <Icon size={16} />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="px-4 py-3 border-t border-gray-800">
        <p className="text-xs text-gray-500">ML Job Manager v0.1</p>
      </div>
    </aside>
  )
}
