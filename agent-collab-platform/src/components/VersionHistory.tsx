import React, { useState } from 'react'
import { Download, ChevronDown, ChevronUp, BarChart3 } from 'lucide-react'
import { TaskVersion, Supervisor } from '../types'
import { Card } from './ui'
import { VersionStats } from './VersionStats'

interface VersionHistoryProps {
  versions: TaskVersion[]
  onDownload: (versionId: string) => void
  selectedSupervisors: Supervisor[]
}

export const VersionHistory: React.FC<VersionHistoryProps> = ({ versions, onDownload, selectedSupervisors }) => {
  const [isExpanded, setIsExpanded] = useState(true)
  const [expandedVersions, setExpandedVersions] = useState<Set<string>>(new Set())
  const [statsVersion, setStatsVersion] = useState<TaskVersion | null>(null)

  // 监督者显示名称到技术名称的映射
  const supervisorDisplayToTechName: Record<string, Supervisor> = {
    '产品经理': 'product_manager',
    '项目经理': 'project_manager', 
    '财务经理': 'finance_manager',
    '销售经理': 'sales_manager',
    '市场经理': 'marketing_manager',
    '技术经理': 'tech_manager',
    '法务经理': 'legal_manager',
    '合规经理': 'compliance_manager'
  }

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp)
    return date.toLocaleString('zh-CN', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // 将版本内容转换为标准JSON格式
  const convertVersionToJSON = (version: TaskVersion) => {
    const projectTask = {
      task_id: `T-001`,
      task_name: `项目计划_版本${version.version_number}`,
      level: 1,
      description: version.content?.summary || `项目开发计划版本${version.version_number}，包含${version.content?.tasks?.length || 0}个任务`,
      start_time: new Date().toISOString(),
      end_time: new Date(Date.now() + ((version.content?.total_estimated_days || 30) * 24 * 60 * 60 * 1000)).toISOString(),
      acceptance_criteria: `完成所有子任务，达到预期的项目交付标准`,
      estimated_budget: (version.content?.total_estimated_days || 30) * 1000,
      dependencies: [],
      status: version.status === 'approved' ? 'completed' : version.status === 'pending' ? 'in_progress' : 'pending',
      owner: '项目经理',
      children: version.content?.tasks?.map((task: any, idx: number) => {
        const taskId = `T-001-${String(idx + 1).padStart(2, '0')}`
        
        // 转换依赖关系
        const dependencies = task.dependencies ? task.dependencies.map((dep: string, depIdx: number) => {
          return `T-001-${String(depIdx + 1).padStart(2, '0')}`
        }) : []
        
        // 转换验收标准
        let acceptanceCriteria = task.acceptance_criteria ? task.acceptance_criteria.join('; ') : `完成${task.title}的所有要求`
        
        // 转换交付物
        let deliverables = ''
        if (task.deliverables) {
          deliverables = task.deliverables.join('; ')
        } else if (task.specific_deliverables) {
          deliverables = JSON.stringify(task.specific_deliverables)
        }
        
        // 负责人分配
        const ownerMap: { [key: string]: string } = {
          'high': '项目主管',
          'medium': '项目成员', 
          'low': '项目助理'
        }
        const owner = ownerMap[task.priority] || '项目成员'
        
        return {
          task_id: taskId,
          task_name: task.title,
          level: 2,
          description: task.description,
          start_time: new Date(Date.now() + idx * 3 * 24 * 60 * 60 * 1000).toISOString(),
          end_time: new Date(Date.now() + (idx + 1) * 3 * 24 * 60 * 60 * 1000).toISOString(),
          acceptance_criteria: acceptanceCriteria,
          estimated_budget: task.estimated_days * 500,
          dependencies: dependencies,
          status: task.status || 'pending',
          owner: owner,
          children: []
        }
      }) || []
    }
    
    return JSON.stringify(projectTask, null, 2)
  }

  const toggleVersion = (versionId: string) => {
    setExpandedVersions(prev => {
      const newSet = new Set(prev)
      if (newSet.has(versionId)) {
        newSet.delete(versionId)
      } else {
        newSet.add(versionId)
      }
      return newSet
    })
  }

  return (
    <div className="flex flex-col">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center justify-between p-4 bg-surface-level-1 border border-border-subtle rounded-lg hover:bg-surface-level-2 transition-all"
      >
        <div className="flex items-center gap-3">
          <h2 className="text-h3 font-semibold text-text-primary">版本历史</h2>
          <span className="px-2 py-1 bg-primary-500 bg-opacity-20 text-primary-400 text-small rounded-md font-mono">
            {versions.length}
          </span>
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-text-secondary" />
        ) : (
          <ChevronDown className="w-5 h-5 text-text-secondary" />
        )}
      </button>

      {isExpanded && (
        <div className="mt-4 space-y-3 max-h-96 overflow-y-auto pr-2">
          {versions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-body text-text-secondary">暂无版本记录</p>
              <p className="text-small text-text-tertiary mt-2">完成协作后将自动生成版本</p>
            </div>
          ) : (
            versions.map((version) => (
              <Card key={version.id} variant="compact" hover>
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <span className="text-h3 font-semibold text-text-primary">
                          版本 {version.version_number}
                        </span>
                        <span className={`px-2 py-1 rounded-md text-small font-semibold ${
                          version.status === 'approved' 
                            ? 'bg-semantic-success bg-opacity-20 text-semantic-success'
                            : version.status === 'pending'
                            ? 'bg-primary-500 bg-opacity-20 text-primary-400'
                            : 'bg-semantic-success bg-opacity-20 text-semantic-success'
                        }`}>
                          {version.status === 'approved' ? '已批准' : version.status === 'pending' ? '待评估' : '已完成'}
                        </span>
                      </div>
                      <p className="text-caption text-text-tertiary font-mono mt-1">
                        {formatDate(version.created_at)} · {
                          version.content?.supervisor_evaluations 
                            ? `包含${Object.keys(version.content.supervisor_evaluations).length}个监督者评估`
                            : version.created_by === 'product_specialist' ? '产品专员' : '系统'
                        }
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          console.log('统计图表按钮被点击:', version.id)
                          setStatsVersion(version)
                        }}
                        className="p-2 text-text-secondary hover:text-secondary-400 hover:bg-surface-level-2 rounded-md transition-all group"
                        title="查看统计图表"
                      >
                        <BarChart3 className="w-5 h-5 group-hover:drop-shadow-[0_0_8px_rgba(168,85,247,0.6)]" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          console.log('下载按钮被点击:', version.id)
                          onDownload(version.id)
                        }}
                        className="p-2 text-text-secondary hover:text-primary-400 hover:bg-surface-level-2 rounded-md transition-all group"
                        title="下载此版本"
                      >
                        <Download className="w-5 h-5 group-hover:drop-shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                      </button>
                    </div>
                  </div>

                  {version.content && (
                    <div className="pt-2 border-t border-border-subtle">
                      <div className="text-small text-text-secondary">
                        <div className="font-semibold mb-2 text-text-primary">标准化任务树结构 (JSON格式):</div>
                        <pre className="bg-surface-level-2 p-3 rounded-lg text-xs overflow-x-auto max-h-40 border border-border-subtle">
                          {convertVersionToJSON(version)}
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* 显示监督者评估 */}
                  {(version.content?.supervisor_evaluations || version.content?.manager_evaluation) && (
                    <div className="pt-2 border-t border-border-subtle">
                      {version.content?.supervisor_evaluations ? (
                        // 新的多监督者格式 - 只显示选中的监督者
                        Object.entries(version.content.supervisor_evaluations)
                          .filter(([supervisor]) => selectedSupervisors.includes(supervisor as Supervisor))
                          .map(([supervisor, evaluation]: [string, any]) => (
                            <div key={supervisor} className="mb-3 last:mb-0">
                              <div className="flex items-center gap-2 mb-2">
                                <span className="text-small font-semibold">
                                  {supervisor === 'product_manager' ? (
                                    <span className="text-secondary-400">产品经理评估</span>
                                  ) : supervisor === 'project_manager' ? (
                                    <span className="text-orange-400">项目经理评估</span>
                                  ) : supervisor === 'finance_manager' ? (
                                    <span className="text-green-400">财务经理评估</span>
                                  ) : supervisor === 'sales_manager' ? (
                                    <span className="text-red-400">销售经理评估</span>
                                  ) : supervisor === 'marketing_manager' ? (
                                    <span className="text-purple-400">市场经理评估</span>
                                  ) : supervisor === 'tech_manager' ? (
                                    <span className="text-blue-500">技术经理评估</span>
                                  ) : supervisor === 'legal_manager' ? (
                                    <span className="text-yellow-400">法务经理评估</span>
                                  ) : supervisor === 'compliance_manager' ? (
                                    <span className="text-indigo-400">合规经理评估</span>
                                  ) : (
                                    <span className="text-blue-400">监督者评估</span>
                                  )}
                                </span>
                                <span className={`px-2 py-1 bg-opacity-20 text-caption rounded-md font-mono ${
                                  supervisor === 'product_manager' 
                                    ? 'bg-secondary-500 text-secondary-400' 
                                    : supervisor === 'project_manager'
                                    ? 'bg-orange-500 text-orange-400'
                                    : supervisor === 'finance_manager'
                                    ? 'bg-green-500 text-green-400'
                                    : supervisor === 'sales_manager'
                                    ? 'bg-red-500 text-red-400'
                                    : supervisor === 'marketing_manager'
                                    ? 'bg-purple-500 text-purple-400'
                                    : supervisor === 'tech_manager'
                                    ? 'bg-blue-500 text-blue-500'
                                    : supervisor === 'legal_manager'
                                    ? 'bg-yellow-500 text-yellow-400'
                                    : supervisor === 'compliance_manager'
                                    ? 'bg-indigo-500 text-indigo-400'
                                    : 'bg-blue-500 text-blue-400'
                                }`}>
                                  {evaluation.overall_score}/10分
                                </span>
                              </div>
                              <p className="text-small text-text-secondary">
                                {evaluation.feedback}
                              </p>
                              {evaluation.improvements_noted && (
                                <p className="text-small text-text-tertiary mt-1 italic">
                                  改进建议：{evaluation.improvements_noted}
                                </p>
                              )}
                            </div>
                          ))
                      ) : (
                        // 向后兼容：单个监督者评估
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-small font-semibold text-secondary-400">产品经理评估</span>
                            <span className="px-2 py-1 bg-secondary-500 bg-opacity-20 text-secondary-400 text-caption rounded-md font-mono">
                              {version.content.manager_evaluation.overall_score}/10分
                            </span>
                          </div>
                          <p className="text-small text-text-secondary">
                            {version.content.manager_evaluation.feedback}
                          </p>
                          {version.content.manager_evaluation.improvements_noted && (
                            <p className="text-small text-text-tertiary mt-1 italic">
                              改进建议：{version.content.manager_evaluation.improvements_noted}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {version.content?.tasks && (
                    <div className="pt-2 border-t border-border-subtle">
                      <p className="text-small text-text-secondary">
                        任务列表: {version.content.tasks.length} 项任务 (请查看上方标准化JSON结构)
                      </p>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* 统计模态框 */}
      {statsVersion && (
        <VersionStats
          version={statsVersion}
          onClose={() => setStatsVersion(null)}
        />
      )}
    </div>
  )
}
