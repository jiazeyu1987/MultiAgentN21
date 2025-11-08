// 测试数据库连接和表结构
const testDatabaseConnection = async () => {
    const SUPABASE_URL = 'https://yfcsmgqbuacpznklxiux.supabase.co';
    const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlmY3NtZ3FidWFjcHpua2x4aXV4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2MjA0NTc0MCwiZXhwIjoyMDc3NjIxNzQwfQ.4vU4UXPUySdcQ7F3fbVt4YOGlFSnQ_8e4C6hrMjNqHI';

    console.log("=== 测试数据库连接 ===");
    
    // 1. 测试获取表结构
    try {
        console.log("1. 尝试获取表结构信息...");
        const schemaResponse = await fetch(`${SUPABASE_URL}/rest/v1/`, {
            method: 'GET',
            headers: {
                'Authorization': `Bearer ${SUPABASE_KEY}`,
                'apikey': SUPABASE_KEY
            }
        });
        console.log(`Schema response status: ${schemaResponse.status}`);
        
        if (schemaResponse.ok) {
            const schema = await schemaResponse.json();
            console.log("可用的表:", Object.keys(schema));
        }
    } catch (error) {
        console.error("获取表结构失败:", error.message);
    }

    // 2. 尝试简单的 INSERT 操作
    try {
        console.log("\n2. 尝试简单的 INSERT 操作...");
        const simpleData = {
            project_id: '550e8400-e29b-41d4-a716-446655440000', // 固定的UUID用于测试
            version_number: 1,
            content: {
                summary: "测试项目需求",
                tasks: [
                    {
                        title: "测试任务1",
                        description: "这是一个测试任务",
                        priority: "high",
                        estimated_days: 3,
                        dependencies: []
                    }
                ],
                milestones: [
                    {
                        name: "测试里程碑",
                        description: "测试里程碑描述",
                        estimated_date: new Date().toISOString().split('T')[0]
                    }
                ]
            },
            created_by: 'test_user',
            status: 'completed',
            iteration_state: 'initial',
            average_score: 8.0
        };

        const insertResponse = await fetch(`${SUPABASE_URL}/rest/v1/task_versions`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${SUPABASE_KEY}`,
                'apikey': SUPABASE_KEY,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify(simpleData)
        });

        console.log(`INSERT response status: ${insertResponse.status}`);
        
        if (insertResponse.ok) {
            const result = await insertResponse.json();
            console.log("✅ INSERT 成功:", result[0]?.id);
        } else {
            const errorText = await insertResponse.text();
            console.log("❌ INSERT 失败:", errorText);
        }
        
    } catch (error) {
        console.error("INSERT 操作失败:", error.message);
    }
};

testDatabaseConnection().catch(console.error);
