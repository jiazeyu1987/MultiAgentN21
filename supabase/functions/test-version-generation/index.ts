Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        let requestBody;
        try {
            const bodyText = await req.text();
            requestBody = JSON.parse(bodyText);
        } catch (parseError) {
            throw new Error(`JSON解析失败: ${parseError.message}`);
        }
        
        const { selectedSupervisors = ['product_manager'] } = requestBody;
        
        // 监督者技术名称到显示名称的映射
        const getSupervisorDisplayName = (supervisor) => {
            const displayNames = {
                'product_manager': '产品经理',
                'project_manager': '项目经理',
                'finance_manager': '财务经理',
                'sales_manager': '销售经理',
                'marketing_manager': '市场经理',
                'tech_manager': '技术经理',
                'legal_manager': '法务经理',
                'compliance_manager': '合规经理'
            };
            return displayNames[supervisor] || supervisor;
        };

        // 根据监督者数量决定迭代次数
        const getMaxIterations = () => {
            const baseIterations = 6;
            const additionalIterations = selectedSupervisors.length > 2 ? (selectedSupervisors.length - 2) * 2 : 0;
            return baseIterations + additionalIterations;
        };

        // 动态生成版本
        const generateVersions = () => {
            const maxIterations = getMaxIterations();
            const versions = [];
            
            for (let i = 1; i <= maxIterations; i++) {
                const createdAt = new Date(Date.now() - (maxIterations - i + 1) * 60 * 1000).toISOString();
                
                // 为每个版本添加动态评估者信息
                const supervisorEvaluations = {};
                
                selectedSupervisors.forEach(supervisor => {
                    const score = Math.min(4 + i * 0.3 + selectedSupervisors.length * 0.1, 10);
                    supervisorEvaluations[getSupervisorDisplayName(supervisor)] = {
                        approved: i === maxIterations && score >= 9,
                        feedback: `评估反馈 ${i}`,
                        overall_score: score,
                        improvements_noted: `改进建议 ${i}`,
                        strict_feedback: `严格反馈 ${i}`
                    };
                });

                versions.push({
                    id: `version-${i}`,
                    version_number: i,
                    status: i === maxIterations ? 'approved' : 'needs_revision',
                    created_at: createdAt,
                    created_by: 'product_specialist',
                    content: {
                        summary: `版本 ${i}`,
                        supervisor_evaluations: supervisorEvaluations,
                        manager_evaluation: Object.values(supervisorEvaluations)[0]
                    }
                });
            }

            return versions;
        };

        const versions = generateVersions();

        return new Response(JSON.stringify({
            success: true,
            versions: versions,
            versionsGenerated: getMaxIterations(),
            selectedSupervisors: selectedSupervisors.map(s => getSupervisorDisplayName(s))
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        return new Response(JSON.stringify({
            error: error.message
        }), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});