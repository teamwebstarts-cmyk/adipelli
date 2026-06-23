import "@testing-library/jest-native/extend-expect";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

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
