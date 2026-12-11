/**
 * Public entry point for mock mode.
 */

export { MOCK_ENABLED, MOCK_LOGIN_HINT, MOCK_TOKEN, MOCK_USER } from "./config";
export { mockAdapter } from "./mockAdapter";
export { resolveMockRoute, type MockRequest, type MockRouteResult } from "./router";
export { MOCK_DEAL_CARDS, MOCK_PROMO_DEAL_CARDS } from "./fixtures/home";
