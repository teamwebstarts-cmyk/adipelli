import { apiBaseUrl } from './config';
import { session } from './sessionManager';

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
                        // Only log if line contains actual content to avoid spam
                        if (line.length > 2) {
                            console.warn("SSE: Skipping line without data property");
                        }
                    }
                } catch (e:any) {
                    // Only log parsing errors for non-empty lines to avoid spam
                    if (line.trim().length > 0) {
                        console.warn("SSE: Failed to parse JSON line:", e.message);
                    }
                }
            }
            return results;
        }

        if (method === 'GET') {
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
                const token = await session.getToken();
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
                // Removed console.debug to prevent continuous logging loop
                
                for (const data of processChunk(chunk)) {
                    yield data; // Corrected usage of yield inside the generator function
                }
            }
            return;
        }

        throw new Error(`Method ${method} not supported`);
    };
}
