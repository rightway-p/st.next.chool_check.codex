'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database';
import { getSupabaseConfig } from './env';

let browserClient: SupabaseClient<Database> | null = null;

export function getSupabaseBrowserClient(): SupabaseClient<Database> {
  if (browserClient) {
    return browserClient;
  }

  const config = getSupabaseConfig();

  browserClient = createBrowserClient<Database>(config.url, config.anonKey, {
    cookieOptions: {
      name: config.cookieName,
    },
  });

  return browserClient;
}
