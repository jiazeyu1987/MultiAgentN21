-- 动态版本升级系统数据库增强
-- 增强 feedback_records 表以支持多监督者评估

-- 添加监督者评估相关字段
ALTER TABLE feedback_records 
ADD COLUMN IF NOT EXISTS supervisor_type TEXT,
ADD COLUMN IF NOT EXISTS score DECIMAL(3,1),
ADD COLUMN IF NOT EXISTS improvements JSONB,
ADD COLUMN IF NOT EXISTS reasoning TEXT;

-- 创建迭代历史表
CREATE TABLE IF NOT EXISTS iteration_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collaboration_session_id UUID NOT NULL REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
    iteration_number INTEGER NOT NULL,
    version_id UUID NOT NULL REFERENCES task_versions(id) ON DELETE CASCADE,
    supervisor_evaluations JSONB NOT NULL,  -- 所有监督者的评估结果
    status TEXT DEFAULT 'evaluating' CHECK (status IN ('evaluating', 'upgrading', 'completed', 'failed')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 增强 collaboration_sessions 表
ALTER TABLE collaboration_sessions 
ADD COLUMN IF NOT EXISTS selected_supervisors JSONB,
ADD COLUMN IF NOT EXISTS min_score_threshold DECIMAL(3,1) DEFAULT 8.0,
ADD COLUMN IF NOT EXISTS max_iterations INTEGER DEFAULT 10,
ADD COLUMN IF NOT EXISTS current_iteration INTEGER DEFAULT 0;

-- 创建监督者评估汇总表
CREATE TABLE IF NOT EXISTS supervisor_evaluation_summary (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    collaboration_session_id UUID NOT NULL REFERENCES collaboration_sessions(id) ON DELETE CASCADE,
    version_id UUID NOT NULL REFERENCES task_versions(id) ON DELETE CASCADE,
    iteration_number INTEGER NOT NULL,
    supervisor_count INTEGER NOT NULL,
    average_score DECIMAL(3,1),
    min_score DECIMAL(3,1),
    max_score DECIMAL(3,1),
    all_approved BOOLEAN DEFAULT FALSE,
    evaluations JSONB NOT NULL,  -- 详细评估数据
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_feedback_records_supervisor_type ON feedback_records(supervisor_type);
CREATE INDEX IF NOT EXISTS idx_feedback_records_score ON feedback_records(score);
CREATE INDEX IF NOT EXISTS idx_iteration_history_session ON iteration_history(collaboration_session_id);
CREATE INDEX IF NOT EXISTS idx_iteration_history_iteration ON iteration_history(iteration_number);
CREATE INDEX IF NOT EXISTS idx_supervisor_evaluation_session ON supervisor_evaluation_summary(collaboration_session_id);

-- 创建更新时间的触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_iteration_history_updated_at 
    BEFORE UPDATE ON iteration_history 
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

-- 插入一些示例数据（可选，用于测试）
-- INSERT INTO supervisor_evaluation_summary (
--     collaboration_session_id, version_id, iteration_number, 
--     supervisor_count, average_score, min_score, max_score, all_approved, evaluations
-- ) VALUES (...);

-- 注释：动态升级系统表结构说明
/*
主要表结构：

1. feedback_records - 增强版
   - supervisor_type: 监督者类型(product_manager, tech_manager等)
   - score: 0-10分评分
   - improvements: 改进建议数组
   - reasoning: 评分理由

2. iteration_history - 新增
   - 记录每次迭代的完整历史
   - supervisor_evaluations: 所有监督者的评估结果JSON
   - status: 迭代状态

3. collaboration_sessions - 增强版
   - selected_supervisors: 选择的监督者列表
   - min_score_threshold: 通过阈值(默认8分)
   - max_iterations: 最大迭代次数
   - current_iteration: 当前迭代轮次

4. supervisor_evaluation_summary - 新增
   - 监督者评估汇总信息
   - 便于快速查询和展示
*/
