/**
 * P4-15: sse POST line-buffer parsing
 */
jest.mock("../services/apiConfig", () => ({
  apiBaseUrl: "http://test/api/v1",
  getApiBaseUrl: () => "http://test/api/v1",
  getAuthToken: jest.fn().mockResolvedValue("test-token"),
}));

import { makeSseApi } from "../services/sse";

const toBytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe("P4-15 sse POST stream", () => {
  it("yields parsed data across chunked newline boundaries", async () => {
    const read = jest
      .fn()
      .mockResolvedValueOnce({
        value: toBytes('{"data":"a"}\n{"dat'),
        done: false,
      })
      .mockResolvedValueOnce({
        value: toBytes('a":"b"}\n'),
        done: false,
      })
      .mockResolvedValueOnce({ value: undefined, done: true });

    globalThis.fetch = jest.fn().mockResolvedValue({
      ok: true,
      body: { getReader: () => ({ read }) },
    }) as unknown as typeof fetch;

    const api = makeSseApi(true);
    const out: unknown[] = [];
    for await (const chunk of api("POST", "events/stream", undefined, {})) {
      out.push(chunk);
    }

    expect(out).toEqual(["a", "b"]);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      "http://test/api/v1/events/stream",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({ Authorization: "Bearer test-token" }),
      }),
    );
  });
});
