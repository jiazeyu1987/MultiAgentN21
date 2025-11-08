# start-collaboration 边缘函数部署指南

## 📋 概述

由于批量部署超时，您需要手动部署 `start-collaboration` 边缘函数。本指南提供两种部署方法。

## 方法一：Supabase Dashboard 部署（推荐）

### 步骤1: 登录Supabase Dashboard
1. 访问 [Supabase Dashboard](https://supabase.com/dashboard)
2. 选择您的项目：`yfcsmgqbuacpznklxiux`

### 步骤2: 创建边缘函数
1. 在左侧菜单选择 **Edge Functions**
2. 点击 **Create a new function**
3. 函数名称输入：`start-collaboration`
4. 选择 **Blank** 模板

### 步骤3: 部署函数代码
1. 删除默认代码
2. 复制 `/workspace/supabase/functions/start-collaboration/index.ts` 的完整内容
3. 粘贴到编辑器中
4. 点击 **Deploy function**

### 步骤4: 配置环境变量
在Edge Functions设置中添加以下环境变量：
```
ALIBABA_BAILIAN_API_KEY=您的阿里百炼API密钥
ALIBABA_BAILIAN_API_BASE_URL=https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation
```

## 方法二：命令行部署

### 前提条件
确保已安装Supabase CLI：
```bash
npm install -g supabase
```

### 部署步骤
1. 登录Supabase：
```bash
supabase login
```

2. 链接项目：
```bash
supabase link --project-ref yfcsmgqbuacpznklxiux
```

3. 部署函数：
```bash
supabase functions deploy start-collaboration --no-verify-jwt
```

4. 设置环境变量：
```bash
supabase secrets set ALIBABA_BAILIAN_API_KEY=您的API密钥
supabase secrets set ALIBABA_BAILIAN_API_BASE_URL=https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation
```

## 🔍 函数功能说明

部署成功后，`start-collaboration` 函数将提供以下功能：

### API端点
- **URL**: `https://yfcsmgqbuacpznklxiux.supabase.co/functions/v1/start-collaboration`
- **方法**: POST
- **认证**: 无需认证（已禁用JWT验证）

### 请求格式
```json
{
  "projectId": "项目UUID",
  "requirement": "产品需求描述",
  "fileUrls": ["文件URL数组"]
}
```

### 响应格式
```json
{
  "success": true,
  "sessionId": "协作会话ID",
  "messages": [
    {
      "role": "specialist",
      "content": "产品专员分析结果"
    },
    {
      "role": "manager", 
      "content": "产品经理评估结果"
    }
  ],
  "finalVersion": {
    "id": "版本ID",
    "version_number": 1,
    "content": "任务列表内容",
    "status": "approved/needs_revision",
    "feedback": "评估反馈"
  },
  "approved": true/false
}
```

## 🧪 测试部署

### 手动测试
使用curl命令测试：
```bash
curl -X POST https://yfcsmgqbuacpznklxiux.supabase.co/functions/v1/start-collaboration \
  -H "Content-Type: application/json" \
  -d '{
    "projectId": "测试UUID",
    "requirement": "设计一款智能家居APP",
    "fileUrls": []
  }'
```

### 应用内测试
1. 打开应用：https://j65mh4rowf0y.space.minimaxi.com
2. 等待项目初始化完成
3. 输入需求描述
4. 点击"开始协作"按钮
5. 观察AI协作过程

## ⚠️ 注意事项

1. **API密钥**: 确保阿里百炼API密钥有效且有足够额度
2. **网络超时**: 函数执行可能需要30-60秒，请耐心等待
3. **错误处理**: 查看Supabase Dashboard的Edge Functions日志
4. **环境变量**: 所有必要的环境变量都必须正确配置

## 🔧 故障排除

### 常见问题

**问题1**: 函数部署失败
- **解决**: 检查代码语法，确保TypeScript编译通过

**问题2**: API调用失败
- **解决**: 检查API密钥和base URL配置

**问题3**: 数据库连接失败
- **解决**: 检查Supabase项目配置和RLS策略

**问题4**: 函数超时
- **解决**: 优化代码逻辑，减少AI API调用时间

### 日志查看
在Supabase Dashboard → Edge Functions → start-collaboration → Logs 中查看详细日志。

## 📞 技术支持

如果部署过程中遇到问题：
1. 检查控制台错误信息
2. 查看Supabase函数日志
3. 验证所有环境变量配置
4. 确认API密钥有效性

---

**更新时间**: 2025-11-05 16:57:48  
**适用版本**: 多智能体协作工作台 v1.0