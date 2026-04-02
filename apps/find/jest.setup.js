import "@testing-library/jest-native/extend-expect";

if (!global.setImmediate) {
  global.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
}

if (!global.clearImmediate) {
  global.clearImmediate = (id) => clearTimeout(id);
}

afterEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
});
