import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { MachinesPage } from './pages/MachinesPage'
import { ExperimentsPage } from './pages/ExperimentsPage'
import { ExperimentDetailPage } from './pages/ExperimentDetailPage'
import { JobsPage } from './pages/JobsPage'
import { JobCreatePage } from './pages/JobCreatePage'
import { JobDetailPage } from './pages/JobDetailPage'
import { ComparisonPage } from './pages/ComparisonPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/jobs" replace /> },
      { path: 'machines', element: <MachinesPage /> },
      { path: 'experiments', element: <ExperimentsPage /> },
      { path: 'experiments/:id', element: <ExperimentDetailPage /> },
      { path: 'jobs', element: <JobsPage /> },
      { path: 'jobs/new', element: <JobCreatePage /> },
      { path: 'jobs/:id', element: <JobDetailPage /> },
      { path: 'compare', element: <ComparisonPage /> },
    ],
  },
])
