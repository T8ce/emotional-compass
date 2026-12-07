// Data layer: the only file that talks to Supabase.
// For AWS later, re-implement these functions with Cognito / DynamoDB.
import { createClient } from '@supabase/supabase-js'

const sb = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

export const auth = {
  session: () => sb.auth.getSession().then((r) => r.data.session),
  onChange: (cb) => sb.auth.onAuthStateChange((_e, s) => cb(s)),
  signIn: (email, password) => sb.auth.signInWithPassword({ email, password }),
  signUp: (email, password) => sb.auth.signUp({ email, password }),
  signOut: () => sb.auth.signOut(),
}

export const entries = {
  add: (e) => sb.from('entries').insert(e),
  since: (iso) =>
    sb.from('entries').select('*').gte('created_at', iso)
      .order('created_at', { ascending: false }).limit(1000),
}

export const settings = {
  get: () => sb.from('settings').select('*').maybeSingle(),
  save: (s) => sb.from('settings').upsert(s),
}

// Swap this URL for a Lambda/Bedrock endpoint during the AWS migration.
export const ai = {
  analyze: async (payload) => {
    const { data } = await sb.auth.getSession()
    const ctrl = new AbortController(), t = setTimeout(() => ctrl.abort(), 8000)
    try {
      const r = await fetch('/api/analyze', {
        method: 'POST', signal: ctrl.signal,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session?.access_token}` },
        body: JSON.stringify(payload),
      })
      if (!r.ok) throw new Error('ai ' + r.status)
      return await r.json()
    } finally { clearTimeout(t) }
  },
}
