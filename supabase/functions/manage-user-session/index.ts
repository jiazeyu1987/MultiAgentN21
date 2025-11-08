// 用户会话状态管理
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
        // 只解析一次请求体
        const requestBody = await req.json();
        const { action, userId, sessionData, requirementText, uploadedFiles, taskVersions, chatMessages, currentTab, activeProjectId, chartData, selectedVersionForChart } = requestBody;
        
        console.log('用户会话操作:', { action, userId });
        
        const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        
        if (!supabaseServiceKey || !supabaseUrl) {
            throw new Error('缺少Supabase配置');
        }

        const supabaseHeaders = {
            'Authorization': `Bearer ${supabaseServiceKey}`,
            'Content-Type': 'application/json',
            'apikey': supabaseServiceKey
        };

        if (action === 'save') {
            // 验证UUID格式
            const projectId = activeProjectId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activeProjectId) ? activeProjectId : null;
            
            // 先检查是否存在现有会话
            const checkUrl = `${supabaseUrl}/rest/v1/user_sessions?user_id=eq.${userId}&select=*`;
            console.log('检查URL:', checkUrl);
            
            const checkResponse = await fetch(checkUrl, {
                method: 'GET',
                headers: supabaseHeaders
            });

            if (!checkResponse.ok) {
                const errorText = await checkResponse.text();
                throw new Error(`检查会话失败: ${checkResponse.status} - ${errorText}`);
            }

            const checkData = await checkResponse.json();
            console.log('检查结果:', { length: checkData.length, data: checkData });
            
            if (checkData.length > 0) {
                // 更新现有会话
                const updateData = {
                    session_data: sessionData || {},
                    requirement_text: requirementText || '',
                    uploaded_files: uploadedFiles || [],
                    task_versions: taskVersions || [],
                    chat_messages: chatMessages || [],
                    current_tab: currentTab || 'chat',
                    active_project_id: projectId,
                    chart_data: chartData || [],
                    selected_version_for_chart: selectedVersionForChart || '',
                    updated_at: new Date().toISOString()
                };
                
                const updateUrl = `${supabaseUrl}/rest/v1/user_sessions?user_id=eq.${userId}`;
                console.log('更新数据:', updateData);
                
                const updateResponse = await fetch(updateUrl, {
                    method: 'PATCH',
                    headers: supabaseHeaders,
                    body: JSON.stringify(updateData)
                });

                if (!updateResponse.ok) {
                    const errorText = await updateResponse.text();
                    throw new Error(`更新会话失败: ${updateResponse.status} - ${errorText}`);
                }

                const responseText = await updateResponse.text();
                console.log('更新响应:', responseText);
                
                const responseData = responseText ? JSON.parse(responseText) : checkData;
                return new Response(JSON.stringify({ 
                    success: true, 
                    data: Array.isArray(responseData) && responseData.length > 0 ? responseData[0] : checkData[0]
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
                
            } else {
                // 创建新会话
                const createData = {
                    user_id: userId,
                    session_data: sessionData || {},
                    requirement_text: requirementText || '',
                    uploaded_files: uploadedFiles || [],
                    task_versions: taskVersions || [],
                    chat_messages: chatMessages || [],
                    current_tab: currentTab || 'chat',
                    active_project_id: projectId,
                    chart_data: chartData || [],
                    selected_version_for_chart: selectedVersionForChart || '',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                };
                
                console.log('创建数据:', createData);
                
                const createResponse = await fetch(`${supabaseUrl}/rest/v1/user_sessions`, {
                    method: 'POST',
                    headers: supabaseHeaders,
                    body: JSON.stringify(createData)
                });

                if (!createResponse.ok) {
                    const errorText = await createResponse.text();
                    throw new Error(`创建会话失败: ${createResponse.status} - ${errorText}`);
                }

                const responseText = await createResponse.text();
                console.log('创建响应:', responseText);
                
                const responseData = responseText ? JSON.parse(responseText) : null;
                return new Response(JSON.stringify({ 
                    success: true, 
                    data: Array.isArray(responseData) && responseData.length > 0 ? responseData[0] : null
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

        } else if (action === 'load') {
            const loadUrl = `${supabaseUrl}/rest/v1/user_sessions?user_id=eq.${userId}&order=updated_at.desc&limit=1`;
            console.log('加载URL:', loadUrl);
            
            const loadResponse = await fetch(loadUrl, {
                method: 'GET',
                headers: supabaseHeaders
            });

            if (!loadResponse.ok) {
                const errorText = await loadResponse.text();
                throw new Error(`加载会话失败: ${loadResponse.status} - ${errorText}`);
            }

            const responseText = await loadResponse.text();
            console.log('加载响应:', responseText);
            
            const loadData = responseText ? JSON.parse(responseText) : [];

            if (loadData.length > 0) {
                return new Response(JSON.stringify({ success: true, data: loadData[0] }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            } else {
                return new Response(JSON.stringify({ success: true, data: null }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });
            }

        } else if (action === 'clear') {
            const clearUrl = `${supabaseUrl}/rest/v1/user_sessions?user_id=eq.${userId}`;
            console.log('清除URL:', clearUrl);
            
            const clearResponse = await fetch(clearUrl, {
                method: 'DELETE',
                headers: supabaseHeaders
            });

            if (!clearResponse.ok) {
                const errorText = await clearResponse.text();
                throw new Error(`清除会话失败: ${clearResponse.status} - ${errorText}`);
            }

            console.log('清除用户会话:', userId);
            return new Response(JSON.stringify({ success: true, message: '会话已清除' }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' }
            });
        } else {
            throw new Error('无效的操作类型');
        }

    } catch (error) {
        console.error('用户会话操作错误:', error);
        const errorResponse = {
            error: {
                code: 'USER_SESSION_ERROR',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});