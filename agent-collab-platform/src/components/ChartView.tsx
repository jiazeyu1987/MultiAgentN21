import React, { useState } from 'react'
import { Button, Progress } from './ui'

interface ChartTask {
  id: string
  title: string
  description: string
  acceptance_criteria: string
  completion_content: string
  completion_method: string
  estimated_time: string
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'in_progress' | 'completed'
  subTasks?: ChartSubTask[]
}

interface ChartSubTask {
  id: string
  title: string
  description: string
  acceptance_criteria: string
  completion_content: string
  completion_method: string
  estimated_time: string
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'in_progress' | 'completed'
  subSubTasks?: ChartSubSubTask[]
}

interface ChartSubSubTask {
  id: string
  title: string
  description: string
  acceptance_criteria: string
  completion_content: string
  completion_method: string
  estimated_time: string
  priority: 'high' | 'medium' | 'low'
  status: 'pending' | 'in_progress' | 'completed'
}

interface ChartData {
  project_title: string
  project_description: string
  total_tasks: number
  completion_percentage: number
  tasks: ChartTask[]
  generated_at: string
  version_info: {
    version_number: number
    version_title: string
    manager_evaluation_score: number
  }
  // 新增：用于数据持久化的版本ID
  version_id?: string
}

interface ChartViewProps {
  versions: any[]
  onGenerateChart: (versionId: string) => Promise<ChartData | null>
  chartData: ChartData[]
  setChartData: (data: ChartData[]) => void
  selectedVersionForChart: string
  setSelectedVersionForChart: (versionId: string) => void
}

export const ChartView: React.FC<ChartViewProps> = ({ 
  versions, 
  onGenerateChart, 
  chartData, 
  setChartData, 
  selectedVersionForChart, 
  setSelectedVersionForChart 
}) => {
  const [selectedVersionId, setSelectedVersionId] = useState<string>(selectedVersionForChart || (versions.length > 0 ? versions[0].id : ''))
  const [currentChartData, setCurrentChartData] = useState<ChartData | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [generationProgress, setGenerationProgress] = useState(0)

  // 在组件加载时从保存的数据中恢复
  React.useEffect(() => {
    console.log('=== ChartView组件加载，恢复保存的数据 ===')
    console.log('保存的图表数据:', chartData)
    console.log('保存的版本ID:', selectedVersionForChart)
    console.log('当前可用版本:', versions)
    
    if (selectedVersionForChart) {
      setSelectedVersionId(selectedVersionForChart)
    }
    
    // 查找对应版本ID的图表数据
    const savedChartData = chartData && chartData.find(data => data.version_id === selectedVersionForChart)
    if (savedChartData) {
      console.log('找到保存的图表数据:', savedChartData)
      setCurrentChartData(savedChartData)
    }
  }, [versions, selectedVersionForChart, chartData])

  const handleGenerateChart = async (versionId: string) => {
    console.log('=== handleGenerateChart 被调用 ===')
    console.log('版本ID:', versionId)
    console.log('组件状态:', { selectedVersionId, isGenerating, versionsLength: versions.length })
    
    if (!versionId) {
      console.error('版本ID为空')
      alert('请选择一个版本')
      return
    }

    console.log('开始生成图表，版本ID:', versionId)
    console.log('可用版本数据:', versions)

    // 查找对应的版本对象
    const selectedVersion = versions.find(v => 
      v.id === versionId || v.version_number?.toString() === versionId
    )
    
    if (!selectedVersion) {
      console.error('未找到选中版本，版本列表:', versions)
      alert('未找到选中的版本数据')
      return
    }

    console.log('找到选中版本:', selectedVersion)
    console.log('即将调用onGenerateChart函数...')

    setIsGenerating(true)
    setGenerationProgress(0)
    setChartData(null)

    try {
      // 模拟进度更新
      const progressInterval = setInterval(() => {
        setGenerationProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 200)

      console.log('=== 开始调用onGenerateChart函数 ===')
      console.log('onGenerateChart类型:', typeof onGenerateChart)
      console.log('onGenerateChart存在:', !!onGenerateChart)
      
      const data = await onGenerateChart(versionId)
      
      console.log('=== onGenerateChart返回结果 ===')
      console.log('返回数据类型:', typeof data)
      console.log('返回数据:', data)
      
      clearInterval(progressInterval)
      setGenerationProgress(100)

      if (data) {
        console.log('=== 图表数据生成成功 ===')
        console.log('生成的数据:', data)
        
        // 将数据保存到App组件的状态
        const chartDataWithVersionId = { ...data, version_id: versionId }
        
        // 查找是否已存在该版本的数据
        const existingIndex = chartData.findIndex(item => item.version_id === versionId)
        
        if (existingIndex >= 0) {
          // 更新现有数据
          const newChartData = [...chartData]
          newChartData[existingIndex] = chartDataWithVersionId
          setChartData(newChartData)
          console.log('更新了已存在的图表数据')
        } else {
          // 添加新数据
          setChartData([...chartData, chartDataWithVersionId])
          console.log('添加了新的图表数据')
        }
        
        // 设置当前显示的图表数据
        setCurrentChartData(chartDataWithVersionId)
        console.log('图表数据已保存到App状态')
        setTimeout(() => setGenerationProgress(0), 1000) // 1秒后清除进度
      } else {
        console.error('=== onGenerateChart返回空数据 ===')
        alert('生成图表失败：返回数据为空')
      }
    } catch (error) {
      console.error('=== 生成图表失败（异常捕获）===')
      console.error('错误类型:', typeof error)
      console.error('错误对象:', error)
      console.error('错误消息:', error instanceof Error ? error.message : '未知错误')
      console.error('错误堆栈:', error instanceof Error ? error.stack : '无堆栈信息')
      alert(`生成图表失败：${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setIsGenerating(false)
      setGenerationProgress(0)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-green-600 bg-green-50'
      case 'in_progress': return 'text-blue-600 bg-blue-50'
      default: return 'text-gray-600 bg-gray-50'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'text-red-600 bg-red-50'
      case 'medium': return 'text-yellow-600 bg-yellow-50'
      default: return 'text-green-600 bg-green-50'
    }
  }

  const TaskCard = ({ task, level = 0 }: { task: ChartTask; level?: number }) => {
    const indentClass = level > 0 ? `ml-${level * 4}` : ''
    
    return (
      <div className={`border border-border-subtle rounded-lg p-4 mb-3 ${indentClass}`}>
        <div className="flex items-center justify-between mb-2">
          <h4 className="font-semibold text-lg">{task.title}</h4>
          <div className="flex gap-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(task.priority)}`}>
              {task.priority === 'high' ? '高优先级' : task.priority === 'medium' ? '中优先级' : '低优先级'}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
              {task.status === 'completed' ? '已完成' : task.status === 'in_progress' ? '进行中' : '待开始'}
            </span>
          </div>
        </div>
        
        <p className="text-text-secondary mb-3">{task.description}</p>
        
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <strong>验收标准:</strong>
            <p className="text-text-secondary mt-1">{task.acceptance_criteria}</p>
          </div>
          <div>
            <strong>完成内容:</strong>
            <p className="text-text-secondary mt-1">{task.completion_content}</p>
          </div>
          <div>
            <strong>完成方式:</strong>
            <p className="text-text-secondary mt-1">{task.completion_method}</p>
          </div>
          <div>
            <strong>预计时间:</strong>
            <p className="text-text-secondary mt-1">{task.estimated_time}</p>
          </div>
        </div>

        {/* 子任务 */}
        {task.subTasks && task.subTasks.length > 0 && (
          <div className="mt-4 pt-4 border-t border-border-subtle">
            <h5 className="font-medium mb-3 text-text-primary">子任务 ({task.subTasks.length})</h5>
            {task.subTasks.map((subTask) => (
              <SubTaskCard key={subTask.id} subTask={subTask} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  const SubTaskCard = ({ subTask, level = 0 }: { subTask: ChartSubTask; level?: number }) => {
    const indentClass = level > 0 ? `ml-${level * 4}` : ''
    
    return (
      <div className={`border border-border-subtle rounded-md p-3 mb-2 ${indentClass}`}>
        <div className="flex items-center justify-between mb-2">
          <h5 className="font-medium">{subTask.title}</h5>
          <div className="flex gap-2">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(subTask.priority)}`}>
              {subTask.priority === 'high' ? '高' : subTask.priority === 'medium' ? '中' : '低'}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(subTask.status)}`}>
              {subTask.status === 'completed' ? '已完成' : subTask.status === 'in_progress' ? '进行中' : '待开始'}
            </span>
          </div>
        </div>
        
        <p className="text-text-secondary text-sm mb-2">{subTask.description}</p>
        
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <strong>验收标准:</strong>
            <p className="text-text-secondary mt-1">{subTask.acceptance_criteria}</p>
          </div>
          <div>
            <strong>预计时间:</strong>
            <p className="text-text-secondary mt-1">{subTask.estimated_time}</p>
          </div>
        </div>

        {/* 子子任务 */}
        {subTask.subSubTasks && subTask.subSubTasks.length > 0 && (
          <div className="mt-3 pt-3 border-t border-border-subtle">
            <h6 className="font-medium mb-2 text-text-primary">子子任务 ({subTask.subSubTasks.length})</h6>
            {subTask.subSubTasks.map((subSubTask) => (
              <SubSubTaskCard key={subSubTask.id} subSubTask={subSubTask} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    )
  }

  const SubSubTaskCard = ({ subSubTask, level = 0 }: { subSubTask: ChartSubSubTask; level?: number }) => {
    const indentClass = level > 0 ? `ml-${level * 4}` : ''
    
    return (
      <div className={`border border-border-subtle rounded-sm p-2 mb-1 ${indentClass}`}>
        <div className="flex items-center justify-between mb-1">
          <h6 className="font-medium text-sm">{subSubTask.title}</h6>
          <div className="flex gap-1">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getPriorityColor(subSubTask.priority)}`}>
              {subSubTask.priority === 'high' ? '高' : subSubTask.priority === 'medium' ? '中' : '低'}
            </span>
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(subSubTask.status)}`}>
              {subSubTask.status === 'completed' ? '完成' : subSubTask.status === 'in_progress' ? '进行' : '等待'}
            </span>
          </div>
        </div>
        
        <p className="text-text-secondary text-xs mb-2">{subSubTask.description}</p>
        
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <strong>验收标准:</strong>
            <p className="text-text-secondary mt-1">{subSubTask.acceptance_criteria}</p>
          </div>
          <div>
            <strong>预计时间:</strong>
            <p className="text-text-secondary mt-1">{subSubTask.estimated_time}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-surface-level-0 rounded-lg p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-xl font-semibold">任务分解图表</h3>
        <div className="flex gap-3">
          <select
            value={selectedVersionId}
            onChange={(e) => {
              const newVersionId = e.target.value
              console.log('=== 下拉框选择改变 ===')
              console.log('新选择的版本ID:', newVersionId)
              console.log('可用版本详情:', versions.map(v => ({
                id: v.id,
                version_number: v.version_number,
                content_keys: Object.keys(v.content || {})
              })))
              setSelectedVersionId(newVersionId)
              setSelectedVersionForChart(newVersionId)
              
              // 查找对应版本的保存数据
              const savedChartData = chartData && chartData.find(data => data.version_id === newVersionId)
              if (savedChartData) {
                console.log('找到该版本的保存图表数据:', savedChartData)
                setCurrentChartData(savedChartData)
              } else {
                console.log('未找到该版本的保存数据，清空当前图表')
                setCurrentChartData(null)
              }
            }}
            className="px-3 py-2 border border-border-subtle rounded-lg bg-surface-level-1 min-w-[200px]"
          >
            <option value="">选择版本</option>
            {versions.map((version) => {
              const versionId = version.id || version.version_number?.toString() || Math.random().toString(36)
              const versionNum = version.version_number || '未知'
              const versionSummary = version.content?.summary || version.content?.title || '无摘要'
              
              console.log('渲染版本选项:', { versionId, versionNum, versionSummary })
              
              return (
                <option key={versionId} value={versionId}>
                  版本 {versionNum} - {versionSummary.substring(0, 30)}...
                </option>
              )
            })}
          </select>
          
          <Button
            variant="primary"
            onClick={() => {
              console.log('=== 生成图表按钮被点击 ===')
              console.log('当前选中的版本ID:', selectedVersionId)
              console.log('是否正在生成:', isGenerating)
              console.log('版本列表长度:', versions.length)
              console.log('=== 开始调用handleGenerateChart ===')
              if (selectedVersionId) {
                handleGenerateChart(selectedVersionId)
              } else {
                alert('请先选择一个版本')
              }
            }}
            disabled={!selectedVersionId || isGenerating}
            loading={isGenerating}
          >
            {isGenerating ? '生成中...' : '生成图表'}
          </Button>
        </div>
      </div>

      {/* 进度条 */}
      {isGenerating && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-text-secondary">正在解析版本内容...</span>
            <span className="text-sm text-text-secondary">{generationProgress}%</span>
          </div>
          <Progress value={generationProgress} className="w-full" />
        </div>
      )}

      {/* 图表数据 */}
      {currentChartData && (
        <div className="space-y-6">
          {/* 项目概览 */}
          <div className="bg-surface-level-1 rounded-lg p-4">
            <h4 className="text-lg font-semibold mb-3">{currentChartData.project_title}</h4>
            <p className="text-text-secondary mb-4">{currentChartData.project_description}</p>
            
            <div className="grid grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600">{currentChartData.total_tasks}</div>
                <div className="text-sm text-text-secondary">总任务数</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{currentChartData.completion_percentage}%</div>
                <div className="text-sm text-text-secondary">完成度</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600">V{currentChartData.version_info.version_number}</div>
                <div className="text-sm text-text-secondary">版本号</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-orange-600">{currentChartData.version_info.manager_evaluation_score}</div>
                <div className="text-sm text-text-secondary">版本评分</div>
              </div>
            </div>
            
            <div className="mt-4 text-xs text-text-secondary">
              生成时间: {new Date(currentChartData.generated_at).toLocaleString('zh-CN')}
            </div>
          </div>

          {/* 任务列表 */}
          <div>
            <h4 className="text-lg font-semibold mb-4">任务分解结构</h4>
            <div className="space-y-4">
              {currentChartData.tasks.map((task) => (
                <TaskCard key={task.id} task={task} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 空状态 */}
      {!currentChartData && !isGenerating && (
        <div className="text-center py-12">
          <div className="text-text-secondary mb-4">
            <svg className="w-16 h-16 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="text-text-secondary">选择版本并点击"生成图表"来查看任务分解结构</p>
        </div>
      )}
    </div>
  )
}