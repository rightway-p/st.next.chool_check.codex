import type { Json } from '@/types/database';

export function isJsonValue(value: unknown): value is Json {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return true;
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  if (typeof value === 'object') {
    return Object.values(value as Record<string, unknown>).every(isJsonValue);
  }

  return false;
}

export function toJsonValue<T>(value: T): Json | undefined {
  if (isJsonValue(value)) {
    return value;
  }
  return undefined;
}
