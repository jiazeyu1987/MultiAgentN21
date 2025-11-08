-- Migration: update_feedback_records_structure
-- Created at: 1762597008

-- 更新feedback_records表结构以支持监督者评估
ALTER TABLE feedback_records 
ADD COLUMN IF NOT EXISTS supervisor_type TEXT,
ADD COLUMN IF NOT EXISTS score NUMERIC,
ADD COLUMN IF NOT EXISTS improvements JSONB;

-- 添加索引
CREATE INDEX IF NOT EXISTS idx_feedback_records_supervisor_type ON feedback_records(supervisor_type);
CREATE INDEX IF NOT EXISTS idx_feedback_records_score ON feedback_records(score);
CREATE INDEX IF NOT EXISTS idx_feedback_records_task_version_id ON feedback_records(task_version_id);

-- 添加注释
COMMENT ON COLUMN feedback_records.supervisor_type IS '监督者类型（产品经理、项目经理等）';
COMMENT ON COLUMN feedback_records.score IS '监督者评分（0-10分）';
COMMENT ON COLUMN feedback_records.improvements IS '监督者改进建议（JSON格式）';;