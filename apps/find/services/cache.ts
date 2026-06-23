import memoize from 'lodash.memoize';
import { apiWithAuth, apiWithoutAuth } from './utils';

export { memoize };

function paramsCacheKey(params?: { [key: string]: any }): string {
  try {
    return JSON.stringify(params ?? {});
  } catch {
    return String(params);
  }
}

export const memoizeFind = <T = any>(mountPath: string, options?: any & { useAuth?: boolean }) => {
  async function find(params?: { [key: string]: any }): Promise<T> {
    const api = options?.useAuth ? apiWithAuth : apiWithoutAuth;
    return (await api.get<T>(mountPath, { params })) as T;
  }
  const resolver = typeof options === 'function' ? options : paramsCacheKey;
  return memoize(find, resolver);
};

export const memoizeGet = <T = any>(mountPath: string, options?: any & { useAuth?: boolean }) => {
  async function get(entityId: string): Promise<T> {
    const api = options?.useAuth ? apiWithAuth : apiWithoutAuth;
    return (await api.get<T>(`${mountPath}/${entityId}`)) as T;
  }
  const resolver = typeof options === 'function' ? options : undefined;
  return memoize(get, resolver);
};
