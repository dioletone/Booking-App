import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  // Don't throw at import time (keeps the function cold-start resilient and lets
  // health checks load) — but make the misconfiguration loud in the logs.
  console.warn(
    '[supabase] SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY are not set — DB calls will fail.'
  );
}

// SERVICE ROLE client — server-side only. Never expose this key to the browser.
// RLS is bypassed by the service role; this app does its own JWT auth.
export const supabase = createClient(url || '', serviceKey || '', {
  auth: { persistSession: false, autoRefreshToken: false },
});

export default supabase;
