-- Migration: enhance_dynamic_upgrade
-- Created at: 1762595757

-- 增强动态升级系统的数据库表结构
-- 为 task_versions 表添加新的列以支持动态升级逻辑

-- 添加监督者反馈存储列
ALTER TABLE task_versions 
ADD COLUMN IF NOT EXISTS supervisor_feedbacks JSONB DEFAULT '{}';

-- 添加迭代状态列
ALTER TABLE task_versions 
ADD COLUMN IF NOT EXISTS iteration_state TEXT DEFAULT 'pending';

-- 添加平均分数列
ALTER TABLE task_versions 
ADD COLUMN IF NOT EXISTS average_score NUMERIC DEFAULT 0;

-- 创建性能优化索引
CREATE INDEX IF NOT EXISTS idx_task_versions_project_version ON task_versions(project_id, version_number);
CREATE INDEX IF NOT EXISTS idx_task_versions_iteration_state ON task_versions(iteration_state);
CREATE INDEX IF NOT EXISTS idx_task_versions_average_score ON task_versions(average_score);

-- 为现有记录设置默认值
UPDATE task_versions 
SET supervisor_feedbacks = '{}',
    iteration_state = 'completed',
    average_score = COALESCE(score, 0)
WHERE supervisor_feedbacks IS NULL;

-- 添加注释
COMMENT ON COLUMN task_versions.supervisor_feedbacks IS '存储各个监督者对当前版本的反馈信息（JSON格式：{supervisor_name: {score: 8.5, feedback: "详细反馈内容"}}）';
COMMENT ON COLUMN task_versions.iteration_state IS '迭代状态：pending（等待中）、evaluating（评估中）、upgrading（升级中）、completed（已完成）、failed（失败）';
COMMENT ON COLUMN task_versions.average_score IS '所有监督者评分的平均值，用于快速筛选';;