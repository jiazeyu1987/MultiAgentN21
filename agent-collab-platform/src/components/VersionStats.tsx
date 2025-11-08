import React, { useEffect } from 'react'
import { TaskVersion, Task } from '../types'
import { Card } from './ui'
import { X, BarChart3, Users, Calendar, Target } from 'lucide-react'

interface VersionStatsProps {
  version: TaskVersion
  onClose: () => void
}

interface PersonAllocation {
  name: string
  role: string
  totalDays: number
  tasks: Array<{
    taskTitle: string
    startDay: number
    endDay: number
    priority: string
  }>
}

export const VersionStats: React.FC<VersionStatsProps> = ({ version, onClose }) => {
  // 添加ESC键关闭和点击外部关闭功能
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [onClose])

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onClose()
    }
  }
  // 分析人员分配数据
  const analyzePersonnelAllocation = (): PersonAllocation[] => {
    const personnelMap = new Map<string, PersonAllocation>()
    
    version.content.tasks.forEach((task: Task) => {
      // 尝试从多个可能的位置获取人员分配信息
      const personnel = task.personnel_allocation || 
                       task.resource_requirements?.personnel || 
                       task.technical_details?.personnel ||
                       { assignees: ['未分配'] }
      
      let assignees = []
      if (Array.isArray(personnel.assignees)) {
        assignees = personnel.assignees
      } else if (typeof personnel === 'string') {
        assignees = [personnel]
      } else if (personnel.assignees) {
        assignees = [personnel.assignees]
      } else {
        assignees = ['未分配']
      }
      
      // 计算任务的时间范围（简化处理）
      let startDay = 1
      let endDay = task.estimated_days || 1
      
      // 如果有日程安排，使用日程安排计算
      if (task.daily_schedule) {
        const days = Object.keys(task.daily_schedule)
        if (days.length > 0) {
          startDay = parseInt(days[0]) || 1
          endDay = parseInt(days[days.length - 1]) || task.estimated_days || 1
        }
      }
      
      assignees.forEach((assignee: string) => {
        if (!personnelMap.has(assignee)) {
          personnelMap.set(assignee, {
            name: assignee,
            role: personnel.role || '团队成员',
            totalDays: 0,
            tasks: []
          })
        }
        
        const person = personnelMap.get(assignee)!
        person.tasks.push({
          taskTitle: task.title,
          startDay,
          endDay,
          priority: task.priority
        })
        person.totalDays += task.estimated_days || 1
      })
    })
    
    return Array.from(personnelMap.values())
  }
  
  // 分析优先级分布
  const analyzePriorityData = () => {
    const priorityCount = {
      high: 0,
      medium: 0,
      low: 0
    }
    
    version.content.tasks.forEach((task: Task) => {
      priorityCount[task.priority as keyof typeof priorityCount]++
    })
    
    return [
      { name: '高优先级', value: priorityCount.high, color: '#ef4444' },
      { name: '中优先级', value: priorityCount.medium, color: '#f97316' },
      { name: '低优先级', value: priorityCount.low, color: '#22c55e' }
    ]
  }
  
  const personnelData = analyzePersonnelAllocation()
  const priorityData = analyzePriorityData()
  
  // 准备人员工作量数据
  const workloadData = personnelData.map(person => ({
    name: person.name.length > 8 ? person.name.substring(0, 8) + '...' : person.name,
    totalDays: person.totalDays,
    taskCount: person.tasks.length,
    role: person.role
  }))

  // 简单的进度条组件
  const SimpleProgressBar = ({ value, max, color, label }: { value: number, max: number, color: string, label: string }) => {
    const percentage = Math.min((value / max) * 100, 100)
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-small">
          <span className="text-text-primary">{label}</span>
          <span className="text-text-secondary">{value}/{max}</span>
        </div>
        <div className="w-full bg-surface-level-2 rounded-full h-2">
          <div 
            className="h-2 rounded-full transition-all duration-300"
            style={{ 
              width: `${percentage}%`, 
              backgroundColor: color 
            }}
          />
        </div>
      </div>
    )
  }

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
    >
      <Card className="w-full max-w-6xl max-h-[90vh] overflow-hidden relative">
        {/* 显著的关闭提示 */}
        <div className="absolute top-2 right-2 flex items-center gap-2 bg-surface-level-1 rounded-lg px-2 py-1">
          <span className="text-small text-text-tertiary">按ESC键或点击外部关闭</span>
          <button
            onClick={onClose}
            className="p-1.5 text-text-secondary hover:text-primary-400 hover:bg-surface-level-2 rounded-md transition-all"
            title="关闭统计图表"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6">
          {/* 标题栏 */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <BarChart3 className="w-6 h-6 text-primary-400" />
              <h2 className="text-h2 font-semibold text-text-primary">
                版本 {version.version_number} 统计分析
              </h2>
              <span className="text-small text-text-secondary">
                · {version.content.tasks.length} 个任务 · 预计 {version.content.total_estimated_days} 天
              </span>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-text-secondary hover:text-primary-400 hover:bg-surface-level-2 rounded-md transition-all"
              title="关闭统计图表"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-h-[calc(90vh-120px)] overflow-y-auto">
            {/* 人员工作量分布 */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-secondary-400" />
                <h3 className="text-h3 font-semibold text-text-primary">人员工作量分布</h3>
              </div>
              
              <div className="bg-surface-level-1 rounded-lg p-4 space-y-4">
                {workloadData.map((person, idx) => (
                  <div key={idx} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 bg-primary-400 rounded-full"></div>
                        <span className="text-small font-semibold text-text-primary">{person.name}</span>
                        <span className="text-caption text-text-tertiary">({person.role})</span>
                      </div>
                      <span className="text-small text-text-secondary">
                        {person.taskCount}任务 · {person.totalDays}天
                      </span>
                    </div>
                    <SimpleProgressBar 
                      value={person.totalDays} 
                      max={Math.max(...workloadData.map(p => p.totalDays)) || 1} 
                      color="#3b82f6" 
                      label="工作量"
                    />
                  </div>
                ))}
              </div>
              
              {/* 人员详细列表 */}
              <div className="bg-surface-level-1 rounded-lg p-4">
                <h4 className="text-small font-semibold text-text-primary mb-3">人员详情</h4>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {personnelData.map((person, idx) => (
                    <div key={idx} className="flex items-center justify-between text-small">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-primary-400 rounded-full"></div>
                        <span className="text-text-primary">{person.name}</span>
                        <span className="text-text-tertiary">({person.role})</span>
                      </div>
                      <span className="text-text-secondary">
                        {person.tasks.length}任务 · {person.totalDays}天
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 任务优先级分布 */}
            <div className="space-y-4">
              <div className="flex items-center gap-2 mb-3">
                <Target className="w-5 h-5 text-primary-400" />
                <h3 className="text-h3 font-semibold text-text-primary">任务优先级分布</h3>
              </div>
              
              <div className="bg-surface-level-1 rounded-lg p-4 space-y-4">
                {priorityData.map((item, idx) => (
                  <SimpleProgressBar
                    key={idx}
                    value={item.value}
                    max={version.content.tasks.length || 1}
                    color={item.color}
                    label={item.name}
                  />
                ))}
              </div>
              
              {/* 优先级统计卡片 */}
              <div className="grid grid-cols-3 gap-3">
                {priorityData.map((item, idx) => (
                  <div key={idx} className="bg-surface-level-1 rounded-lg p-3 text-center">
                    <div 
                      className="w-3 h-3 rounded-full mx-auto mb-2"
                      style={{ backgroundColor: item.color }}
                    ></div>
                    <div className="text-h3 font-semibold text-text-primary">{item.value}</div>
                    <div className="text-small text-text-secondary">{item.name}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* 甘特图显示 */}
            <div className="space-y-4 lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-5 h-5 text-tertiary-400" />
                <h3 className="text-h3 font-semibold text-text-primary">人员任务时间表</h3>
              </div>
              <div className="bg-surface-level-1 rounded-lg p-4">
                <div className="space-y-4 max-h-60 overflow-y-auto">
                  {personnelData.map((person, personIdx) => (
                    <div key={personIdx} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-small font-semibold text-text-primary">{person.name}</span>
                        <span className="text-caption text-text-secondary">{person.role}</span>
                      </div>
                      <div className="space-y-1">
                        {person.tasks.map((task, taskIdx) => {
                          const taskDuration = task.endDay - task.startDay + 1
                          const totalDays = version.content.total_estimated_days || 1
                          return (
                            <div key={taskIdx} className="flex items-center gap-2 text-small">
                              <div className="flex-1 bg-surface-level-2 rounded-full h-6 relative">
                                <div 
                                  className={`absolute h-full rounded-full ${
                                    task.priority === 'high' ? 'bg-semantic-error' :
                                    task.priority === 'medium' ? 'bg-semantic-warning' : 'bg-semantic-success'
                                  } opacity-80`}
                                  style={{
                                    left: `${((task.startDay - 1) / totalDays) * 100}%`,
                                    width: `${(taskDuration / totalDays) * 100}%`
                                  }}
                                  title={`${task.taskTitle} (${task.startDay}-${task.endDay}天)`}
                                ></div>
                              </div>
                              <span className="text-caption text-text-tertiary min-w-0 flex-shrink-0">
                                {task.startDay}-{task.endDay}天
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                {/* 时间轴 */}
                <div className="mt-4 pt-4 border-t border-border-subtle">
                  <div className="flex justify-between text-caption text-text-tertiary">
                    <span>第1天</span>
                    <span>第{Math.ceil((version.content.total_estimated_days || 1) / 2)}天</span>
                    <span>第{version.content.total_estimated_days || 1}天</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 任务详情表格 */}
            <div className="space-y-4 lg:col-span-2">
              <h3 className="text-h3 font-semibold text-text-primary">任务分配详情</h3>
              <div className="bg-surface-level-1 rounded-lg p-4 overflow-x-auto">
                <table className="w-full text-small">
                  <thead>
                    <tr className="border-b border-border-subtle">
                      <th className="text-left text-text-secondary pb-2">任务名称</th>
                      <th className="text-left text-text-secondary pb-2">负责人</th>
                      <th className="text-left text-text-secondary pb-2">优先级</th>
                      <th className="text-left text-text-secondary pb-2">工期</th>
                      <th className="text-left text-text-secondary pb-2">时间范围</th>
                    </tr>
                  </thead>
                  <tbody>
                    {version.content.tasks.map((task, idx) => {
                      // 获取任务负责人
                      const personnel = task.personnel_allocation || task.resource_requirements?.personnel || { assignees: ['未分配'] }
                      const assignees = Array.isArray(personnel.assignees) ? personnel.assignees : [personnel.assignees || '未分配']
                      
                      return (
                        <tr key={idx} className="border-b border-surface-level-2 last:border-b-0">
                          <td className="py-2 text-text-primary">{task.title}</td>
                          <td className="py-2 text-text-secondary">{assignees.join(', ')}</td>
                          <td className="py-2">
                            <span className={`px-2 py-1 rounded-md text-caption font-mono ${
                              task.priority === 'high' ? 'bg-semantic-error bg-opacity-20 text-semantic-error' :
                              task.priority === 'medium' ? 'bg-semantic-warning bg-opacity-20 text-semantic-warning' :
                              'bg-semantic-success bg-opacity-20 text-semantic-success'
                            }`}>
                              {task.priority === 'high' ? '高' : task.priority === 'medium' ? '中' : '低'}
                            </span>
                          </td>
                          <td className="py-2 text-text-secondary">{task.estimated_days}天</td>
                          <td className="py-2 text-text-secondary">
                            {task.daily_schedule ? 
                              `${Object.keys(task.daily_schedule)[0]}-${Object.keys(task.daily_schedule).pop()}` :
                              '1-{task.estimated_days}'
                            }天
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 统计摘要 */}
            <div className="space-y-4 lg:col-span-2">
              <h3 className="text-h3 font-semibold text-text-primary">项目统计摘要</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-surface-level-1 rounded-lg p-4 text-center">
                  <div className="text-h2 font-semibold text-primary-400">{personnelData.length}</div>
                  <div className="text-small text-text-secondary">参与人员</div>
                </div>
                <div className="bg-surface-level-1 rounded-lg p-4 text-center">
                  <div className="text-h2 font-semibold text-secondary-400">{version.content.tasks.length}</div>
                  <div className="text-small text-text-secondary">任务总数</div>
                </div>
                <div className="bg-surface-level-1 rounded-lg p-4 text-center">
                  <div className="text-h2 font-semibold text-tertiary-400">{version.content.total_estimated_days}</div>
                  <div className="text-small text-text-secondary">预计工期(天)</div>
                </div>
                <div className="bg-surface-level-1 rounded-lg p-4 text-center">
                  <div className="text-h2 font-semibold text-semantic-success">
                    {Math.round(personnelData.reduce((sum, person) => sum + person.totalDays, 0) / personnelData.length || 0)}
                  </div>
                  <div className="text-small text-text-secondary">平均工作负载</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}