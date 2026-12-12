import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/shared/env';

export const createBrowserSupabase = () => createBrowserClient(SUPABASE_URL, SUPABASE_ANON_KEY);
