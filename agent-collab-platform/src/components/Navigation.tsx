import React from 'react'

interface NavigationProps {
  title: string
  status: {
    label: string
    type: 'ready' | 'executing' | 'completed' | 'error'
  }
}

export const Navigation: React.FC<NavigationProps> = ({ title, status }) => {
  const statusColors = {
    ready: 'bg-semantic-success',
    executing: 'bg-primary-500 animate-spin',
    completed: 'bg-semantic-success',
    error: 'bg-semantic-error'
  }

  return (
    <nav className="h-16 bg-surface-level-0 border-b border-border-subtle px-12 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center">
          <svg className="w-6 h-6 text-text-on-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
          </svg>
        </div>
        <h1 className="text-h2 font-semibold text-text-primary">{title}</h1>
      </div>
      
      <div className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${statusColors[status.type]}`} />
        <span className="text-body text-text-secondary">{status.label}</span>
      </div>
    </nav>
  )
}
