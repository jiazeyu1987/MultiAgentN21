import React, { useCallback, useState, useRef } from 'react'
import { Upload, X, File } from 'lucide-react'
import { supabase } from '../lib/supabase'

interface FileItem {
  id: string
  name: string
  size: number
  type: string
  progress: number
  url?: string
}

interface FileUploadProps {
  onFilesUploaded: (files: FileItem[]) => void
  projectId?: string
  isInitializing?: boolean
}

export const FileUpload: React.FC<FileUploadProps> = ({ onFilesUploaded, projectId, isInitializing = false }) => {
  console.log('FileUpload渲染 - projectId:', projectId, 'isInitializing:', isInitializing)
  const [files, setFiles] = useState<FileItem[]>([])
  const [isDragging, setIsDragging] = useState(false)
  
  // 使用useRef来存储最新的props值，避免闭包陷阱
  const isInitializingRef = useRef(isInitializing)
  const projectIdRef = useRef(projectId)
  
  // 同步最新的props值到ref
  React.useEffect(() => {
    isInitializingRef.current = isInitializing
    projectIdRef.current = projectId
  }, [isInitializing, projectId])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const processFiles = useCallback(async (fileList: FileList) => {
    // 使用ref中的最新值
    const currentIsInitializing = isInitializingRef.current
    const currentProjectId = projectIdRef.current
    
    console.log('processFiles调用 - 当前props:', { currentIsInitializing, currentProjectId })
    
    const newFiles: FileItem[] = Array.from(fileList).map(file => ({
      id: `${Date.now()}-${Math.random()}`,
      name: file.name,
      size: file.size,
      type: file.type,
      progress: 0
    }))

    setFiles(prev => [...prev, ...newFiles])

    // 真实上传到Supabase Storage
    const uploadPromises = Array.from(fileList).map(async (file, index) => {
      const fileItem = newFiles[index]
      
      try {
        console.log('开始处理文件:', file.name, 'isInitializing:', currentIsInitializing, 'projectId:', currentProjectId)
        
        // 读取文件为base64
        const reader = new FileReader()
        const fileData = await new Promise<string>((resolve, reject) => {
          reader.onload = () => resolve(reader.result as string)
          reader.onerror = reject
          reader.readAsDataURL(file)
        })

        // 调用边缘函数上传
        if (currentIsInitializing) {
          console.log('上传被阻止：项目正在初始化中')
          throw new Error('项目正在初始化中，请稍候再试')
        }
        
        if (!currentProjectId) {
          console.log('上传被阻止：项目ID不存在')
          throw new Error('项目未初始化，请稍候再试')
        }
        
        console.log('开始上传文件:', file.name)

        const { data, error } = await supabase.functions.invoke('upload-file', {
          body: {
            fileData,
            fileName: file.name,
            fileType: file.type,
            projectId: currentProjectId
          }
        })

        if (error) throw error

        // 更新进度和URL
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, progress: 100, url: data.publicUrl } : f
        ))

        return { ...fileItem, url: data.publicUrl, progress: 100 }
      } catch (error) {
        console.error('上传失败:', error)
        setFiles(prev => prev.map(f => 
          f.id === fileItem.id ? { ...f, progress: -1 } : f
        ))
        return null
      }
    })

    const uploadedFiles = await Promise.all(uploadPromises)
    onFilesUploaded(uploadedFiles.filter(f => f !== null) as FileItem[])
  }, [])

  const handleDrop = useCallback(async (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    
    const fileList = e.dataTransfer.files
    if (fileList.length > 0) {
      await processFiles(fileList)
    }
  }, [processFiles])

  const handleFileSelect = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files
    if (fileList && fileList.length > 0) {
      await processFiles(fileList)
    }
  }, [processFiles])

  const handleRemove = useCallback((id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }, [])

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  }

  return (
    <div className="space-y-4">
      <h3 className="text-body font-semibold text-text-primary">上传参考文件</h3>
      
      <div
        className={`w-full h-60 border-2 border-dashed rounded-lg flex flex-col items-center justify-center gap-4 transition-all duration-normal cursor-pointer ${
          isDragging
            ? 'border-primary-500 bg-primary-500 bg-opacity-5'
            : 'border-border-moderate bg-surface-level-1 hover:border-primary-500'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isInitializing && document.getElementById('file-input')?.click()}
      >
        <Upload className={`w-12 h-12 ${isDragging ? 'text-primary-400' : 'text-text-secondary'}`} />
        <div className="text-center">
          <p className="text-body text-text-primary">
            {isInitializing ? '项目初始化中...' : '拖拽文件到此处或点击上传'}
          </p>
          <p className="text-small text-text-tertiary mt-1">
            {isInitializing ? '请稍候，正在创建项目环境' : '支持 PDF、Word、图片等格式，最大 50MB'}
          </p>
        </div>
        <input
          id="file-input"
          type="file"
          multiple
          className="hidden"
          onChange={handleFileSelect}
          accept=".pdf,.doc,.docx,.txt,image/*"
        />
      </div>

      {files.length > 0 && (
        <div className="space-y-2">
          {files.map(file => (
            <div key={file.id} className="flex items-center gap-3 p-3 bg-surface-level-2 rounded-lg hover:bg-surface-level-3 transition-all">
              <File className="w-5 h-5 text-primary-400 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-body text-text-primary truncate">{file.name}</p>
                <div className="flex items-center gap-4 mt-1">
                  <span className="text-small text-text-tertiary">{formatFileSize(file.size)}</span>
                  {file.progress < 100 && (
                    <div className="flex-1 h-1 bg-surface-level-3 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-primary-500 transition-all duration-normal"
                        style={{ width: `${file.progress}%` }}
                      />
                    </div>
                  )}
                  {file.progress === 100 && (
                    <span className="text-small text-semantic-success">已上传</span>
                  )}
                </div>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleRemove(file.id)
                }}
                className="p-2 text-text-secondary hover:text-semantic-error hover:bg-surface-level-1 rounded-md transition-all"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
