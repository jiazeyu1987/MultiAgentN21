// Lightweight Supabase-like wrapper that talks to our Flask backend API

// Resolve API base URL from env or default
const API_BASE = (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_API_BASE_URL)
  || (typeof window !== 'undefined' && (window as any).__API_BASE_URL__)
  || 'http://localhost:5000'

type InvokeOptions = { body?: any }

async function httpPost(path: string, body?: any) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { data: null, error: data?.error || { message: res.statusText } }
    return { data, error: null }
  } catch (e: any) {
    return { data: null, error: { message: e?.message || String(e) } }
  }
}

async function httpGet(path: string) {
  try {
    const res = await fetch(`${API_BASE}${path}`)
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return { data: null, error: data?.error || { message: res.statusText } }
    return { data, error: null }
  } catch (e: any) {
    return { data: null, error: { message: e?.message || String(e) } }
  }
}

export const supabase: any = {
  functions: {
    invoke: async (name: string, options: InvokeOptions = {}) => {
      // Map supabase function names to Flask endpoints
      // e.g. 'manage-user-session' -> POST /api/manage-user-session
      return await httpPost(`/api/${name}`, options.body)
    }
  },
  from: (table: string) => {
    // Minimal chainable API for the few patterns used by the app
    const state: any = { table, payload: null, selectCols: '*', filters: {} }

    const api = {
      insert(payload: any) {
        state.payload = payload
        return {
          select() {
            return {
              async maybeSingle() {
                if (state.table === 'projects') {
                  const { data, error } = await httpPost('/api/projects', state.payload)
                  return { data, error }
                }
                return { data: null, error: { message: `insert not supported for table ${state.table}` } }
              }
            }
          }
        }
      },
      select(cols: string) {
        state.selectCols = cols
        return {
          eq(field: string, value: string) {
            state.filters[field] = value
            return {
              async maybeSingle() {
                if (state.table === 'projects' && state.filters['id']) {
                  const { data, error } = await httpGet(`/api/projects/${encodeURIComponent(state.filters['id'])}`)
                  return { data, error }
                }
                return { data: null, error: { message: `select not supported for table ${state.table}` } }
              }
            }
          }
        }
      }
    }

    return api
  }
}

export type Database = any
