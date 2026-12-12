import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Public Supabase project URL and publishable key (safe for browser bundles; access is enforced by Postgres RLS).
// Can be overridden via .env.local or GitHub Actions variables/secrets at build time.
const DEFAULT_SUPABASE_URL = 'https://btscmsrkjrjzgcrwfplc.supabase.co';
const DEFAULT_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_PRs6J2b2LjZvMIkoEW_YSg_7iAnZ2Mo';

const supabaseUrl =
  (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
const supabasePublishableKey =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim() ||
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
  DEFAULT_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
