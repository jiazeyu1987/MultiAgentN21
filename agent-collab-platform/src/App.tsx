import React, { useState, useEffect } from 'react'
import { Navigation } from './components/Navigation'
import { FileUpload } from './components/FileUpload'
import { TextArea, Button, ProgressSteps } from './components/ui'
import { ChatPanel } from './components/ChatPanel'
import { VersionHistory } from './components/VersionHistory'
import { StatusCard } from './components/StatusCard'
import { ChartView } from './components/ChartView'
import { SupervisorSidebar } from './components/SupervisorSidebar'
import { ConversationDetails } from './components/ConversationDetails'
import { ChatMessage, TaskVersion, CollaborationSession, Supervisor, LLMStatus, LLMTraceItem } from './types'
import { supabase } from './lib/supabase'
import './App.css'

// 防止在开发模式 React.StrictMode 下重复初始化
let __appInitialized = false

function App() {
  const [projectId, setProjectId] = useState<string>('')
  const [requirement, setRequirement] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<any[]>([])
  const [status, setStatus] = useState<'idle' | 'analyzing' | 'evaluating' | 'iterating' | 'completed' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [versions, setVersions] = useState<TaskVersion[]>([])
  const [isExecuting, setIsExecuting] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')
  const [isInitializing, setIsInitializing] = useState(true)
  const [activeTab, setActiveTab] = useState<'chat' | 'chart'>('chat')
  const [isSessionLoading, setIsSessionLoading] = useState(false)
  const [hasSavedSession, setHasSavedSession] = useState(false)
  // 新增：图表数据状态
  const [chartData, setChartData] = useState<any[]>([])
  const [selectedVersionForChart, setSelectedVersionForChart] = useState<string>('')
  
  // 新增：动态升级系统开关
  const [useDynamicUpgrade, setUseDynamicUpgrade] = useState(false)

  // LLM 运行状态
  const [llmStatuses, setLlmStatuses] = useState<LLMStatus[]>([])
  const [llmTrace, setLlmTrace] = useState<LLMTraceItem[]>([])
  
  // 监督者相关状态
  const [selectedSupervisors, setSelectedSupervisors] = useState<Supervisor[]>(['product_manager'])
  const [supervisorPrompts, setSupervisorPrompts] = useState<Record<Supervisor, string>>({
    product_manager: '',
    project_manager: '',
    finance_manager: '',
    sales_manager: '',
    marketing_manager: '',
    tech_manager: '',
    legal_manager: '',
    compliance_manager: ''
  })

  // 初始化项目
  useEffect(() => {
    initializeProject()
    // 移除自动加载会话，改为手动选择
  }, [])

  const initializeProject = async () => {
    if (__appInitialized) {
      return
    }
    __appInitialized = true
    try {
      setIsInitializing(true)
      console.log('开始初始化项目...')
      
      // 使用统一的用户ID
      const userId = getUserId()
      console.log('使用用户ID:', userId)
      
      const projectData = {
        user_id: userId,
        title: '新项目 ' + new Date().toLocaleString('zh-CN'),
        description: '通过双智能体协作生成的任务列表',
        status: 'draft'
      }
      
      console.log('准备插入项目数据:', projectData)
      
      const { data, error } = await supabase
        .from('projects')
        .insert(projectData)
        .select()
        .maybeSingle()

      if (error) {
        console.error('创建项目失败:', error)
        console.error('错误详情:', error.message, error.code, error.details)
        setIsInitializing(false)
      } else if (data) {
        console.log('项目创建成功:', data)
        setProjectId(data.id)
        setIsInitializing(false)
        console.log('项目初始化完成，projectId:', data.id)
        console.log('isInitializing设置为:', false)
        

      } else {
        console.error('项目创建返回空数据')
        setIsInitializing(false)
        console.log('isInitializing设置为:', false)
      }
    } catch (err) {
      console.error('项目初始化异常:', err)
      setIsInitializing(false)
    }
  }

  // 生成临时用户ID
  const getUserId = () => {
    let userId = localStorage.getItem('userId')
    if (!userId) {
      userId = crypto.randomUUID()
      localStorage.setItem('userId', userId)
    }
    return userId
  }

  // 加载用户会话状态
  const loadUserSession = async () => {
    try {
      setIsSessionLoading(true)
      const userId = getUserId()
      
      console.log('开始加载用户会话:', userId)
      
      const { data, error } = await supabase.functions.invoke('manage-user-session', {
        body: {
          action: 'load',
          userId
        }
      })

      if (error) {
        console.error('加载会话失败:', error)
        setIsSessionLoading(false)
        return
      }

      if (data && data.success && data.data) {
        console.log('找到保存的会话数据:', data.data)
        
        // 恢复状态
        setRequirement(data.data.requirement_text || '')
        setUploadedFiles(data.data.uploaded_files || [])
        setMessages(data.data.chat_messages || [])
        setVersions(data.data.task_versions || [])
        setActiveTab(data.data.current_tab === 'chart' ? 'chart' : 'chat')
        
        // 恢复图表数据
        if (data.data.chart_data) {
          console.log('恢复保存的图表数据:', data.data.chart_data)
          setChartData(data.data.chart_data)
        }
        
        if (data.data.selected_version_for_chart) {
          console.log('恢复选中的图表版本:', data.data.selected_version_for_chart)
          setSelectedVersionForChart(data.data.selected_version_for_chart)
        }
        
        // 如果有保存的项目ID，先检查是否存在
        if (data.data.active_project_id) {
          console.log('检查保存的项目是否存在:', data.data.active_project_id)
          
          // 检查项目是否仍然存在
          const { data: projectData, error: projectError } = await supabase
            .from('projects')
            .select('id')
            .eq('id', data.data.active_project_id)
            .maybeSingle()
          
          if (projectData && !projectError) {
            console.log('找到保存的项目，使用现有项目ID')
            setProjectId(data.data.active_project_id)
          } else {
            console.log('保存的项目不存在，将创建新项目')
            // 项目不存在，会在initializeProject中创建新项目
          }
        }
        
        setHasSavedSession(true)
        console.log('会话状态恢复成功')
      } else {
        console.log('没有找到保存的会话数据')
        setHasSavedSession(false)
      }
    } catch (err) {
      console.error('加载会话异常:', err)
    } finally {
      setIsSessionLoading(false)
    }
  }



  // 清除用户会话状态
  const clearUserSession = async () => {
    try {
      const userId = getUserId()
      
      console.log('清除用户会话:', userId)

      const { data, error } = await supabase.functions.invoke('manage-user-session', {
        body: {
          action: 'clear',
          userId
        }
      })

      if (error) {
        console.error('清除会话失败:', error)
        alert('清除失败，请重试')
      } else {
        console.log('会话状态清除成功')
        
        // 重置所有状态
        setRequirement('')
        setUploadedFiles([])
        setMessages([])
        setVersions([])
        setStatus('idle')
        setProgress(0)
        setStatusMessage('')
        setActiveTab('chat')
        setLlmStatuses([])
        setHasSavedSession(false)
        
        alert('已清除所有数据，恢复到初始状态')
      }
    } catch (err) {
      console.error('清除会话异常:', err)
      alert('清除失败，请重试')
    }
  }

  // 手动保存到本地文件
  const saveToLocalFile = async () => {
    try {
      const sessionData = {
        requirementText: requirement,
        uploadedFiles: uploadedFiles,
        taskVersions: versions,
        chatMessages: messages,
        currentTab: activeTab,
        activeProjectId: projectId,
        chartData: chartData,
        selectedVersionForChart: selectedVersionForChart,
        llmStatuses: llmStatuses,
        llmTrace: llmTrace,
        savedAt: new Date().toISOString()
      }

      const dataStr = JSON.stringify(sessionData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = `agent-session-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      alert('数据已保存到本地文件')
    } catch (error) {
      console.error('保存失败:', error)
      alert('保存失败，请重试')
    }
  }

  // 从本地文件读取
  const loadFromLocalFile = async () => {
    try {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      
      input.onchange = async (event) => {
        const file = (event.target as HTMLInputElement).files?.[0]
        if (!file) return
        
        const fileContent = await file.text()
        const sessionData = JSON.parse(fileContent)
        
        // 恢复数据
        setRequirement(sessionData.requirementText || '')
        setUploadedFiles(sessionData.uploadedFiles || [])
        setMessages(sessionData.chatMessages || [])
        setVersions(sessionData.taskVersions || [])
        setChartData(sessionData.chartData || [])
        setLlmStatuses(sessionData.llmStatuses || [])
        setLlmTrace(sessionData.llmTrace || [])
        setSelectedVersionForChart(sessionData.selectedVersionForChart || '')
        setActiveTab(sessionData.currentTab === 'chart' ? 'chart' : 'chat')
        
        if (sessionData.activeProjectId) {
          setProjectId(sessionData.activeProjectId)
        }
        
        alert('数据恢复成功！')
      }
      
      input.click()
    } catch (error) {
      console.error('读取失败:', error)
      alert('读取失败，请检查文件格式')
    }
  }

  // 监督者相关处理函数
  const handleSupervisorSelect = (supervisors: Supervisor[]) => {
    setSelectedSupervisors(supervisors)
  }

  const handlePromptEdit = (supervisor: Supervisor, prompt: string) => {
    setSupervisorPrompts(prev => ({ ...prev, [supervisor]: prompt }))
  }

  // 开始协作
  const handleStartCollaboration = async () => {
    // 检查是否有需求描述或上传的文件
    const hasRequirement = requirement.trim().length > 0
    const hasFiles = uploadedFiles.length > 0

    if (!hasRequirement && !hasFiles) {
      alert('请输入需求描述或上传参考文件')
      return
    }

    if (selectedSupervisors.length === 0) {
      alert('请至少选择一个监督者')
      return
    }

    // 调试信息：确保所有监督者都被包含
    console.log('=== 协作前监督者检查 ===');
    console.log('当前选中的监督者数量:', selectedSupervisors.length);
    console.log('当前选中的监督者列表:', selectedSupervisors);
    console.log('是否包含产品经理:', selectedSupervisors.includes('product_manager'));
    console.log('是否包含项目经理:', selectedSupervisors.includes('project_manager'));
    console.log('是否包含财务经理:', selectedSupervisors.includes('finance_manager'));
    console.log('是否包含销售经理:', selectedSupervisors.includes('sales_manager'));
    console.log('是否包含市场经理:', selectedSupervisors.includes('marketing_manager'));
    console.log('是否包含技术经理:', selectedSupervisors.includes('tech_manager'));
    console.log('是否包含法务经理:', selectedSupervisors.includes('legal_manager'));
    console.log('是否包含合规经理:', selectedSupervisors.includes('compliance_manager'));
    console.log('============================');

    console.log('开始协作检查:', { hasRequirement, hasFiles, fileCount: uploadedFiles.length, supervisors: selectedSupervisors })

    if (!projectId) {
      alert('项目初始化中，请稍候...')
      return
    }

    setIsExecuting(true)
    setStatus('analyzing')
    setProgress(0)
    setStatusMessage('正在启动智能体协作...')
    setMessages([])

    // 初始化 LLM 状态（生成->评审->改进）
    const initialStatuses: LLMStatus[] = [
      { id: 'specialist_generate', label: '方案生成', provider: '未知', model: '未知', status: 'working' },
      ...selectedSupervisors.map((s) => ({ id: `eval_${s}`, label: `${s}评审`, provider: '未知', model: '未知', status: 'waiting' as const }))
    ]
    setLlmStatuses(initialStatuses)

    try {
      // 提取文件URLs
      const fileUrls = uploadedFiles.map(f => f.url).filter(url => url)

      // 调用边缘函数开始真实的AI协作
      console.log('=== 传递给Edge Function的参数 ===');
      console.log('projectId:', projectId);
      console.log('requirement长度:', requirement.length);
      console.log('fileUrls数量:', fileUrls.length);
      console.log('selectedSupervisors:', selectedSupervisors);
      console.log('selectedSupervisors长度:', selectedSupervisors.length);
      console.log('useDynamicUpgrade:', useDynamicUpgrade);
      console.log('=============================');
      
      // 统一走纯 LLM 流，禁止其它分支
      const functionName = 'start-collaboration-llm';
      console.log('使用Edge Function(LLM):', functionName);
      
      const { data, error } = await supabase.functions.invoke(functionName, {
        body: {
          projectId,
          requirement,
          fileUrls,
          supervisors: selectedSupervisors,
          supervisorPrompts
        }
      })

      if (error) {
        console.error('协作失败:', error)
        setStatus('error')
        setStatusMessage('协作过程出现错误: ' + error.message)
        setIsExecuting(false)
        alert('协作失败：' + (error.message || '未知错误'))
        return
      }

      // 后端返回错误时，直接中止并弹窗
      if (data && (data.error || data.success === false)) {
        const msg = typeof data.error === 'string' ? data.error : (data.error?.message || '后端返回错误')
        console.error('协作后端错误:', msg)
        setStatus('error')
        setStatusMessage('协作过程出现错误: ' + msg)
        setIsExecuting(false)
        alert('协作失败：' + msg)
        return
      }

      // 显示AI返回的消息
      if (data && data.messages) {
        data.messages.forEach((msg: any, index: number) => {
          setTimeout(() => {
            addMessage(msg.role, msg.content, false)
            if (index === 0) {
              setProgress(33)
              setStatus('evaluating')
              setStatusMessage('产品经理正在评估...')
            } else if (index === 1) {
              // 如果有迭代信息，显示迭代状态
              if (data.iterationSummary && data.iterationSummary.total_iterations > 1) {
                setProgress(66)
                setStatus('iterating')
                setStatusMessage(`正在进行第${data.iterationSummary.total_iterations}轮迭代优化...`)
              } else {
                setProgress(100)
                setStatus('completed')
                setStatusMessage('协作完成')
                setIsExecuting(false)
              }
            } else {
              setProgress(100)
              setStatus('completed')
              setStatusMessage('协作完成')
              setIsExecuting(false)
            }
          }, index * 2000)
        })
      }

      // 加载生成的所有版本
      if (data && data.versions) {
        console.log('=== 详细调试信息 - Edge Function响应数据 ===')
        console.log('1. 总版本数量:', data.versions.length)
        console.log('2. 版本号和监督者评估数量:')
        data.versions.forEach((version, index) => {
          const versionNumber = version.version_number || index + 1
          const supervisorCount = version.supervisor_evaluations ? Object.keys(version.supervisor_evaluations).length : 0
          console.log(`   版本 ${versionNumber}: 监督者评估数量 = ${supervisorCount}`)
          if (version.supervisor_evaluations) {
            console.log(`   监督者键名: ${Object.keys(version.supervisor_evaluations).join(', ')}`)
          }
        })
        console.log('3. 完整版本数组长度验证:', data.versions.length, '个版本')
        console.log('=== 调试信息结束 ===')
        console.log('使用Edge Function返回的所有版本:', data.versions)
        setVersions(data.versions)
        if ((data as any).llm_status) {
          setLlmStatuses((data as any).llm_status)
        }
        if ((data as any).llm_trace) {
          setLlmTrace((data as any).llm_trace)
        }
      } else if (data && data.allVersions) {
        console.log('使用Edge Function返回的所有版本:', data.allVersions)
        setVersions(data.allVersions)
      } else if (data && data.finalVersion) {
        // 兼容旧版本，只显示finalVersion
        console.log('=== 详细调试信息 - finalVersion模式 ===')
        const finalVersionCount = 1
        const supervisorCount = data.finalVersion.supervisor_evaluations ? Object.keys(data.finalVersion.supervisor_evaluations).length : 0
        console.log(`1. finalVersion模式: 监督者评估数量 = ${supervisorCount}`)
        if (data.finalVersion.supervisor_evaluations) {
          console.log(`2. 监督者键名: ${Object.keys(data.finalVersion.supervisor_evaluations).join(', ')}`)
        }
        console.log('=== 调试信息结束 ===')
        console.log('使用finalVersion:', data.finalVersion)
        setVersions([data.finalVersion])
      }

    } catch (err: any) {
      console.error('协作异常:', err)
      setStatus('error')
      setStatusMessage('协作过程出现异常')
      setIsExecuting(false)
      const msg = err?.message || String(err)
      alert('协作异常：' + msg)
    }
  }

  const addMessage = (role: 'specialist' | Supervisor, content: string, typing: boolean = false) => {
    const message: ChatMessage = {
      id: Date.now().toString() + Math.random(),
      role,
      content,
      timestamp: new Date().toISOString(),
      typing
    }
    setMessages(prev => [...prev, message])
  }

  const handleDownload = async (versionId: string) => {
    console.log('开始下载版本:', versionId)
    const version = versions.find(v => v.id === versionId)
    if (!version) {
      console.error('未找到版本:', versionId)
      return
    }
    console.log('找到版本:', version.version_number, version.content.summary)

    // 使用版本的具体内容和评估信息
    const actualVersionData = version.content
    
    // 生成规范化的JSON任务结构 - 基于具体版本内容
    const projectTask = {
      task_id: `T-001`,
      task_name: `项目计划_版本${version.version_number}`,
      level: 1,
      description: actualVersionData.summary || `项目开发计划版本${version.version_number}，包含${actualVersionData.tasks?.length || 0}个任务`,
      start_time: new Date().toISOString(),
      end_time: new Date(Date.now() + (actualVersionData.total_estimated_days || 30) * 24 * 60 * 60 * 1000).toISOString(),
      acceptance_criteria: `完成所有子任务，达到预期的项目交付标准`,
      estimated_budget: (actualVersionData.total_estimated_days || 30) * 1000,
      dependencies: [],
      status: version.status === 'approved' ? 'completed' : version.status === 'pending' ? 'in_progress' : 'pending',
      owner: '项目经理',
      version_info: {
        version_number: version.version_number,
        created_at: version.created_at,
        status: version.status,
        created_by: version.created_by
      },
      supervisor_evaluations: actualVersionData.supervisor_evaluations || {},
      children: (actualVersionData.tasks || []).map((task: any, idx: number) => {
        const taskId = `T-001-${String(idx + 1).padStart(2, '0')}`
        
        // 转换依赖关系
        const dependencies = task.dependencies ? task.dependencies.map((dep: string) => {
          if (dep.includes('task')) {
            const depIndex = parseInt(dep.replace('task', '')) - 1
            return `T-001-${String(depIndex).padStart(2, '0')}`
          }
          return dep
        }) : []
        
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
          priority: task.priority,
          estimated_days: task.estimated_days,
          start_time: new Date(Date.now() + idx * 3 * 24 * 60 * 60 * 1000).toISOString(),
          end_time: new Date(Date.now() + (idx + 1) * 3 * 24 * 60 * 60 * 1000).toISOString(),
          acceptance_criteria: `根据版本${version.version_number}的要求完成${task.title}的所有工作`,
          estimated_budget: (task.estimated_days || 1) * 500,
          dependencies: dependencies,
          status: task.status || 'pending',
          owner: owner,
          children: []
        }
      })
    }

    // 生成规范化的JSON输出
    const jsonContent = JSON.stringify(projectTask, null, 2)
    
    console.log('生成规范JSON内容，长度:', jsonContent.length)
    console.log('版本差异预览:', {
      version_number: version.version_number,
      task_count: (actualVersionData.tasks || []).length,
      first_task_description: (actualVersionData.tasks || [])[0]?.description?.substring(0, 50) + '...',
      supervisor_count: Object.keys(actualVersionData.supervisor_evaluations || {}).length
    })
    
    try {
      const blob = new Blob([jsonContent], { type: 'application/json;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `项目任务树_版本${version.version_number}_${new Date().toISOString().split('T')[0]}.json`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      console.log('触发JSON下载成功')
      
      // 延迟清理，确保下载开始
      setTimeout(() => {
        document.body.removeChild(a)
        URL.revokeObjectURL(url)
        console.log('清理下载资源完成')
      }, 100)
    } catch (error) {
      console.error('下载过程中出错:', error)
    }
  }

  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

  // 生成图表数据
  const handleGenerateChart = async (versionId: string) => {
    try {
      console.log('开始生成图表，传入的版本ID:', versionId)
      console.log('可用版本列表:', versions.map(v => ({ id: v.id, version_number: v.version_number })))
      
      const version = versions.find(v => 
        v.id === versionId || v.version_number?.toString() === versionId
      )
      
      if (!version) {
        console.error('未找到版本:', versionId)
        console.log('版本列表:', versions)
        throw new Error('未找到指定版本')
      }

      console.log('找到版本数据:', {
        id: version.id,
        version_number: version.version_number,
        content_keys: Object.keys(version.content || {})
      })

      // 准备版本内容，确保是字符串格式
      let versionContent: string
      if (typeof version.content === 'string') {
        versionContent = version.content
      } else {
        versionContent = JSON.stringify(version.content, null, 2)
      }

      console.log('版本内容长度:', versionContent.length)
      console.log('版本内容前200字符:', versionContent.substring(0, 200))

      const requestBody = {
        version_id: versionId,
        version_content: versionContent
      }

      console.log('发送请求到Edge Function:', requestBody)

      const { data, error } = await supabase.functions.invoke('parse-content-chart', {
        body: requestBody
      })

      console.log('Edge Function响应:', { data, error })

      if (error) {
        console.error('Edge Function错误:', error)
        throw new Error(`Edge Function错误: ${error.message || JSON.stringify(error)}`)
      }

      if (data && data.success) {
        console.log('图表数据生成成功:', data.data)
        return data.data
      } else {
        console.error('Edge Function返回失败:', data)
        throw new Error(data?.error?.message || '生成图表失败')
      }

    } catch (error) {
      console.error('生成图表异常:', error)
      throw error
    }
  }

  const getNavigationStatus = () => {
    const statusMap = {
      idle: { label: '方案生成', type: 'ready' as const },
      analyzing: { label: '方案生成', type: 'executing' as const },
      evaluating: { label: '方案生成', type: 'executing' as const },
      iterating: { label: '方案生成', type: 'executing' as const },
      completed: { label: '方案生成', type: 'completed' as const },
      error: { label: '方案生成', type: 'error' as const }
    }
    return statusMap[status]
  }

  const progressSteps = [
    {
      id: 'analyze',
      label: '方案生成',
      status: status === 'idle' ? 'idle' as const : 
              status === 'analyzing' ? 'executing' as const :
              status === 'error' ? 'error' as const : 'completed' as const
    },
    {
      id: 'evaluate',
      label: '方案生成',
      status: status === 'idle' || status === 'analyzing' ? 'idle' as const :
              status === 'evaluating' ? 'executing' as const :
              status === 'error' ? 'error' as const : 'completed' as const
    },
    {
      id: 'iterate',
      label: '方案生成',
      status: status === 'idle' || status === 'analyzing' || status === 'evaluating' ? 'idle' as const :
              status === 'iterating' ? 'executing' as const :
              status === 'error' ? 'error' as const : 'completed' as const
    }
  ]

  return (
    <div className="min-h-screen bg-surface-base text-text-primary flex flex-col">
      <Navigation title="多智能体协作工作台" status={getNavigationStatus()} />
      
      <div className="flex-1 flex min-h-0">
        {/* 左侧操作区 */}
        <div className="w-[400px] bg-surface-level-0 border-r border-border-subtle p-6 flex flex-col gap-6 overflow-y-auto">
          {/* 会话状态和清除按钮 */}
          <div className="flex items-center justify-between p-3 bg-surface-level-1 rounded-lg">
            <div className="flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${
                hasSavedSession ? 'bg-semantic-success' : 'bg-text-tertiary'
              }`} />
              <span className="text-small text-text-secondary">
                {hasSavedSession ? '已保存' : isSessionLoading ? '加载中...' : '未保存'}
              </span>
            </div>
            {hasSavedSession && (
              <button
                onClick={clearUserSession}
                className="px-3 py-1 text-small text-semantic-error hover:bg-semantic-error hover:bg-opacity-10 rounded-md transition-all border border-semantic-error border-opacity-30 hover:border-opacity-60"
                title="清除所有数据"
              >
                清除
              </button>
            )}
          </div>
          
          <FileUpload onFilesUploaded={setUploadedFiles} projectId={projectId} isInitializing={isInitializing} />

          {/* LLM 状态面板 */}
          {llmStatuses && llmStatuses.length > 0 && (
            <div className="bg-surface-level-1 border border-border-subtle rounded-lg p-4">
              <div className="text-small font-semibold text-text-primary mb-2">LLM 执行状态</div>
              <div className="space-y-2">
                {llmStatuses.map((s) => (
                  <div key={s.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`w-2 h-2 rounded-full ${s.status === 'completed' ? 'bg-semantic-success' : s.status === 'working' ? 'bg-primary-400 animate-pulse' : s.status === 'error' ? 'bg-semantic-error' : 'bg-text-tertiary'}`} />
                      <span className="text-small text-text-primary truncate">{s.label}</span>
                    </div>
                    <span className="text-caption text-text-tertiary font-mono">{s.provider}/{s.model}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <TextArea
            label="需求描述"
            placeholder="请详细描述您的产品需求，包括目标用户、核心功能、期望效果等..."
            value={requirement}
            onChange={(e) => setRequirement(e.target.value)}
            charCount={requirement.length}
            maxChars={2000}
          />

          {/* 动态升级系统开关 */}
          <div className="bg-surface-level-1 border border-border-subtle rounded-lg p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-body text-text-primary font-medium">动态版本升级系统</h3>
                <p className="text-small text-text-secondary mt-1">
                  {useDynamicUpgrade 
                    ? '已启用：所有监督者将真实进行LLM评分，基于反馈动态生成新版本，直到所有监督者≥8分'
                    : '未启用：使用传统的静态版本生成方式'
                  }
                </p>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-small text-text-secondary">传统模式</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={useDynamicUpgrade}
                    onChange={(e) => setUseDynamicUpgrade(e.target.checked)}
                    disabled={isExecuting}
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-200 dark:peer-focus:ring-primary-800 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-primary-600"></div>
                </label>
                <span className="text-small text-text-secondary">动态升级</span>
              </div>
            </div>
            {useDynamicUpgrade && (
              <div className="mt-3 p-3 bg-primary-50 border border-primary-200 rounded-lg">
                <p className="text-small text-primary-800">
                  <strong>动态升级特性：</strong>
                  1. 8个监督者独立进行LLM评分
                  2. 执行智能体基于所有反馈生成新版本  
                  3. 循环迭代直到所有监督者≥8分
                  4. 真正的多轮协作优化过程
                </p>
              </div>
            )}
          </div>

          <Button
            variant="primary"
            onClick={handleStartCollaboration}
            disabled={isExecuting}
            loading={isExecuting}
            className="w-full"
          >
            {isExecuting ? '执行中...' : '开始协作'}
          </Button>

          <StatusCard 
            status={status} 
            progress={isExecuting ? progress : undefined}
            message={statusMessage}
          />
        </div>

        {/* 右侧内容区 */}
        <div className="flex-1 flex min-w-0">
          {/* 内容区域 */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* 标签页导航 */}
            <div className="bg-surface-level-0 border-b border-border-subtle px-6 pt-6">
              <div className="flex items-center justify-between">
                <div className="flex gap-1">
                  <button
                    onClick={() => setActiveTab('chat')}
                    className={`px-4 py-2 rounded-t-lg font-medium transition-colors ${
                      activeTab === 'chat'
                        ? 'bg-surface-level-1 text-text-primary border-b-2 border-blue-500'
                        : 'text-text-secondary hover:text-text-primary hover:bg-surface-level-1'
                    }`}
                  >
                    对话历史
                  </button>
                  <button
                    onClick={() => setActiveTab('chart')}
                    className={`px-4 py-2 rounded-t-lg font-medium transition-colors ${
                      activeTab === 'chart'
                        ? 'bg-surface-level-1 text-text-primary border-b-2 border-blue-500'
                        : 'text-text-secondary hover:text-text-primary hover:bg-surface-level-1'
                    }`}
                  >
                    任务图表
                  </button>
                </div>
                
                {/* 保存和读取按钮 */}
                <div className="flex gap-2">
                  <button
                    onClick={saveToLocalFile}
                    className="px-3 py-1.5 text-sm font-medium text-white bg-blue-500 hover:bg-blue-600 rounded-lg transition-colors"
                  >
                    保存
                  </button>
                  <button
                    onClick={loadFromLocalFile}
                    className="px-3 py-1.5 text-sm font-medium text-white bg-green-500 hover:bg-green-600 rounded-lg transition-colors"
                  >
                    读取
                  </button>
                </div>
              </div>
            </div>

            {/* 标签页内容 */}
            <div className="flex-1 p-6 overflow-y-auto">
              {activeTab === 'chat' ? (
                <div className="space-y-6">
                  <ChatPanel messages={messages} />
                  <VersionHistory 
                    versions={versions} 
                    onDownload={handleDownload}
                    selectedSupervisors={selectedSupervisors}
                  />
                </div>
              ) : (
                <ChartView 
                  versions={versions} 
                  onGenerateChart={handleGenerateChart}
                  chartData={chartData}
                  setChartData={setChartData}
                  selectedVersionForChart={selectedVersionForChart}
                  setSelectedVersionForChart={setSelectedVersionForChart}
                />
              )}
            </div>
          </div>
          
          {/* 监督者侧边栏 */}
          <div className="flex flex-col">
            <SupervisorSidebar
              selectedSupervisors={selectedSupervisors}
              onSupervisorSelect={handleSupervisorSelect}
              onPromptEdit={handlePromptEdit}
            />
            <ConversationDetails trace={llmTrace} />
          </div>
        </div>
      </div>

      {/* 底部进度指示器 */}
      <div className="h-20 bg-surface-level-0 border-t border-border-subtle px-12 flex items-center justify-center">
        <ProgressSteps steps={progressSteps} />
      </div>
    </div>
)
}

export default App
