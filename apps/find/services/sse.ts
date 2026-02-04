import { apiBaseUrl, session } from './utils';

export function makeSseApi(withAuth = true) {
    return async function* api(
        method: 'GET' | 'POST' | 'PATCH',
        path: string,
        query?: Record<string, any>,
        body?: any
    ): AsyncGenerator<any, void, unknown> {
        const queryString = query ? `?${new URLSearchParams(query).toString()}` : '';
        const url = `${apiBaseUrl}/${path}${queryString}`;

        function processChunk(chunk: string): any[] {
            const results: any[] = [];
            for (const line of chunk.split('\n')) {
                if (!line.trim()) continue;

                try {
                    const parsed = JSON.parse(line);
                    if (parsed.data) {
                        results.push(parsed.data);
                    } else {
                        // Only log in dev to avoid noise
                        if (__DEV__ && line.length > 2) {
                            // console.warn("SSE: Skipping line without data property");
                        }
                    }
                } catch (e: any) {
                    if (__DEV__ && line.trim().length > 0) {
                        console.warn("SSE: Failed to parse JSON line:", e.message);
                    }
                }
            }
            return results;
        }

        if (method === 'GET') {
            // Using EventSource for basic GET streams
            // Note: Native EventSource header support is limited.
            // If auth is required, we rely on cookies or if headers passed, use custom implementation if needed.
            // But here we use standard EventSource. Polyfills might be needed for headers.
            // For now, assuming basic usage or query param auth if headers fail.
            const eventSource = new EventSource(url, { withCredentials: withAuth });

            try {
                yield* (async function* () {
                    const queue: any[] = [];
                    let resolver: (() => void) | null = null;

                    eventSource.onmessage = (event) => {
                        const parsedData = processChunk(event.data);
                        queue.push(...parsedData);
                        if (resolver) {
                            resolver();
                            resolver = null;
                        }
                    };

                    eventSource.onerror = (error) => {
                        console.error('SSE error:', error);
                        eventSource.close();
                    };

                    try {
                        while (true) {
                            while (queue.length) yield queue.shift();
                            await new Promise<void>((resolve) => (resolver = resolve));
                        }
                    } finally {
                        eventSource.close();
                    }
                })();
            } catch (error) {
                console.error('Error in SSE processing:', error);
                eventSource.close();
            }
            return;
        }

        if (method === 'POST' || method === 'PATCH') {
            const headers: Record<string, string> = { 'Content-Type': 'application/json' };
            if (withAuth) {
                const token = await session.token; // Access token property if it's a getter, or method?
                // Step 132 made it a GETTER in utils.ts implementation: `get token() { ... }`
                // Wait, await session.token? The getter is synchronous in Step 132!
                // `get token() { ... return ... }`
                // But in sessionManager (old), `getToken()` was async.
                // The TYPE of session imported from utils?
                // If it's the class from Step 132, token is a getter property (sync).
                // `const token = session.token;` without await.
                // But TypeScript might infer differently if interfaces clash.
                // Safest to handle both?
                // Or check if session.token is a Promise?
                // The user code in Step 132: `get token() { return ...; }`. Sync.
                // So `await session.token` maps to `await (string | null)`. `await "abc"` is valid (resolves to "abc").

                if (!token) {
                    throw new Error('Your login session is no longer active; please log in again.');
                }
                headers['Authorization'] = `Bearer ${token}`;
            }

            const response = await fetch(url, {
                method,
                headers,
                body: JSON.stringify(body),
            });

            if (!response.ok) {
                throw new Error(`Invalid SSE response: ${response.status} ${response.statusText}`);
            }

            const reader = response.body?.getReader();
            if (!reader) return;

            const decoder = new TextDecoder();
            while (true) {
                const { value, done } = await reader.read();
                if (done) break;

                const chunk = decoder.decode(value, { stream: true });

                for (const data of processChunk(chunk)) {
                    yield data;
                }
            }
            return;
        }

        throw new Error(`Method ${method} not supported`);
    };
}
