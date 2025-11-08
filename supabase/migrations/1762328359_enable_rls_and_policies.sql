-- Migration: enable_rls_and_policies
-- Created at: 1762328359

-- 启用RLS
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE task_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE feedback_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaboration_sessions ENABLE ROW LEVEL SECURITY;

-- projects表策略
CREATE POLICY "Allow all operations for authenticated users" ON projects
  FOR ALL USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- project_files表策略
CREATE POLICY "Allow all operations on project files" ON project_files
  FOR ALL USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- task_versions表策略
CREATE POLICY "Allow all operations on task versions" ON task_versions
  FOR ALL USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- feedback_records表策略
CREATE POLICY "Allow all operations on feedback records" ON feedback_records
  FOR ALL USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- collaboration_sessions表策略
CREATE POLICY "Allow all operations on collaboration sessions" ON collaboration_sessions
  FOR ALL USING (auth.role() IN ('anon', 'service_role', 'authenticated'));;