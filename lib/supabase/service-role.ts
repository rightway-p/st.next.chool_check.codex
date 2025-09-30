import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database';
import { getSupabaseConfig } from './env';

let serviceRoleClient: SupabaseClient<Database> | null = null;

export function getSupabaseServiceRoleClient(): SupabaseClient<Database> {
  if (serviceRoleClient) {
    return serviceRoleClient;
  }

  const config = getSupabaseConfig();

  if (!config.serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY must be set to instantiate the service role client.');
  }

  serviceRoleClient = createClient<Database>(config.url, config.serviceRoleKey, {
    auth: {
      persistSession: false,
    },
  });

  return serviceRoleClient;
}
