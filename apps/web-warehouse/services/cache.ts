import memoize from 'lodash.memoize';

// Simple in-memory cache
const cache = new Map<string, any>();

export const getCachedData = (key: string) => cache.get(key);
export const setCachedData = (key: string, data: any) => cache.set(key, data);
export const clearCache = () => cache.clear();

export const memoizedFetch = memoize(async (fetcher: () => Promise<any>, key: string) => {
    if (cache.has(key)) {
        return cache.get(key);
    }
    const data = await fetcher();
    cache.set(key, data);
    return data;
});
