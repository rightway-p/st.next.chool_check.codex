import { createServerClient } from '@supabase/ssr';
import type { NextRequest, NextResponse } from 'next/server';

import type { Database } from '@/types/database';
import { getSupabaseConfig } from './env';

export function createSupabaseMiddlewareClient(request: NextRequest, response: NextResponse) {
  const config = getSupabaseConfig();

  return createServerClient<Database>(config.url, config.anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll().map(({ name, value }) => ({ name, value }));
      },
      setAll(cookies) {
        cookies.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
    cookieOptions: {
      name: config.cookieName,
    },
  });
}
