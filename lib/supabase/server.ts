import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

import type { Database } from '@/types/database';
import { getSupabaseConfig } from './env';

export function createSupabaseServerClient() {
  const config = getSupabaseConfig();
  const cookieStorePromise = cookies();

  return createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      async getAll() {
        const store = await cookieStorePromise;
        return store.getAll();
      },
      async setAll(cookiesToSet) {
        const store = await cookieStorePromise;

        cookiesToSet.forEach(({ name, value, options }) => {
          try {
            store.set(name, value, options);
          } catch (error) {
            if (process.env.NODE_ENV === 'development') {
              console.warn('Unable to set cookie, likely due to read-only context', error);
            }
          }
        });
      },
    },
    cookieOptions: {
      name: config.cookieName,
    },
  });
}
