/**
 * Axios adapter that answers every request locally.
 *
 * Wire-up: `services/apiConfig.ts` passes `adapter: mockAdapter` when
 * `MOCK_ENABLED` is true, so screens/services stay 100% untouched.
 *
 * Design rules:
 *  1. Never throw for an unknown endpoint — return a safe empty payload shaped
 *     like a plausible response and log `[MOCK MISS] <METHOD> <path>` so gaps
 *     are easy to find and fill.
 *  2. Wrap everything in the same envelope axios does (`{ data, status, ... }`)
 *     because the response interceptor returns `response.data`.
 *  3. Resolve after a tiny delay so skeletons and spinners behave realistically.
 */

import type { AxiosAdapter, AxiosRequestConfig, AxiosResponse } from "axios";

import { MOCK_LATENCY_MS } from "./config";
import { resolveMockRoute, type MockRouteResult } from "./router";

function buildResponse(
  config: AxiosRequestConfig,
  result: MockRouteResult,
): AxiosResponse {
  const status = result.status ?? 200;
  return {
    data: result.data,
    status,
    statusText: status === 200 ? "OK" : "Mock",
    headers: { "content-type": "application/json", "x-mock": "1" },
    config: config as never,
    request: { mock: true },
  } as AxiosResponse;
}

/**
 * Axios does not run `validateStatus` for a custom adapter, so a 4xx/5xx
 * response would resolve instead of reject. We reject explicitly to keep the
 * same error contract the services and screens already handle
 * (`error.response?.status`, `error.response?.data?.message`).
 */
function buildError(config: AxiosRequestConfig, response: AxiosResponse): Error {
  const error = new Error(
    (response.data as { message?: string })?.message ?? `Request failed with status ${response.status}`,
  ) as Error & {
    response?: AxiosResponse;
    config?: AxiosRequestConfig;
    isAxiosError?: boolean;
  };
  error.response = response;
  error.config = config;
  error.isAxiosError = true;
  return error;
}

function normalizePath(config: AxiosRequestConfig): string {
  const rawUrl = String(config.url ?? "");
  let path = rawUrl;

  // Strip an absolute base URL if one was used.
  const base = String(config.baseURL ?? "");
  if (base && path.startsWith(base)) path = path.slice(base.length);

  // Drop the /api/v1 prefix and any query string.
  path = path.replace(/^https?:\/\/[^/]+/i, "");
  path = path.replace(/\/api\/v1/gi, "");
  path = path.split("?")[0];

  return path.replace(/^\/+/, "").replace(/\/+$/, "");
}

function parseBody(config: AxiosRequestConfig): unknown {
  const data = config.data;
  if (data == null) return undefined;
  if (typeof data === "string") {
    try {
      return JSON.parse(data);
    } catch {
      return data;
    }
  }
  return data;
}

export const mockAdapter: AxiosAdapter = async (config) => {
  const method = String(config.method ?? "get").toLowerCase();
  const path = normalizePath(config);
  const body = parseBody(config);

  let result: MockRouteResult;
  try {
    result = resolveMockRoute({
      method,
      path,
      params: (config.params ?? {}) as Record<string, unknown>,
      body,
    });
  } catch (error) {
    console.warn(`[MOCK ERROR] ${method.toUpperCase()} /${path}`, error);
    result = {
      data: null,
      status: 200,
    };
  }

  if (__DEV__ && result.missed) {
    console.log(`[MOCK MISS] ${method.toUpperCase()} /${path}`);
  }

  if (MOCK_LATENCY_MS > 0) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_LATENCY_MS));
  }

  const response = buildResponse(config, result);
  if (response.status >= 400) {
    throw buildError(config, response);
  }
  return response;
};
