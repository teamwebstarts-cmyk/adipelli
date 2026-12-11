/**
 * `/categories/*` endpoints.
 */

import { MOCK_CATEGORIES } from "../data/catalog";
import { ok, type MockHandler, type MockRequest } from "../router";

export const mockCategoryHandlers: MockHandler[] = [
  (request: MockRequest) => {
    if (request.method !== "get" || request.path !== "categories") return null;
    const type = request.params.type;
    const filtered =
      typeof type === "string" && type ? MOCK_CATEGORIES.filter((c) => c.type === type) : MOCK_CATEGORIES;
    return ok(filtered);
  },
];
