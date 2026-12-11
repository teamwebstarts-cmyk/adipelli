module.exports = {
  preset: "jest-expo",
  testEnvironment: "jsdom",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  testMatch: ["**/__tests__/**/*.test.ts", "**/__tests__/**/*.test.tsx"],
  moduleNameMapper: {
    "\\.svg$": "<rootDir>/__mocks__/svgMock.tsx",
    // pnpm does not hoist @babel/runtime to the workspace root, so packages
    // react-native's own jest/setup.js require it by bare name and fail to
    // resolve it. Point the bare specifier at the copy find installs.
    "^@babel/runtime/(.*)$": "<rootDir>/node_modules/@babel/runtime/$1",
  },
  clearMocks: true,
};
