import memoize from 'lodash.memoize';
import { apiWithAuth, apiWithoutAuth } from './utils';

export { memoize };

export const memoizeFind = <T = any>(mountPath: string, options?: any) => {
  async function find(params?: { [key: string]: any }): Promise<T> {
    return (await apiWithoutAuth.get<T>(mountPath, { params })) as T;
  }
  return memoize(find, options);
};

export const memoizeGet = <T = any>(mountPath: string, options?: any) => {
  async function get(entityId: string): Promise<T> {
    return (await apiWithoutAuth.get<T>(`${mountPath}/${entityId}`)) as T;
  }
  return memoize(get, options);
};
