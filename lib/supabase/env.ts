export type SupabaseConfig = {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
  cookieName: string;
};

let cachedConfig: SupabaseConfig | null = null;

function readEnv(name: string, { required }: { required: boolean }): string | undefined {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing environment variable: ${name}`);
  }
  return value;
}

export function getSupabaseConfig(): SupabaseConfig {
  if (cachedConfig) {
    return cachedConfig;
  }

  const url = readEnv('NEXT_PUBLIC_SUPABASE_URL', { required: true })!;
  const anonKey = readEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', { required: true })!;
  const serviceRoleKey = readEnv('SUPABASE_SERVICE_ROLE_KEY', { required: false });
  const cookieName = readEnv('SUPABASE_COOKIE_NAME', { required: false }) ?? 'sb-auth-token';

  cachedConfig = {
    url,
    anonKey,
    serviceRoleKey: serviceRoleKey?.length ? serviceRoleKey : undefined,
    cookieName,
  };

  return cachedConfig;
}
