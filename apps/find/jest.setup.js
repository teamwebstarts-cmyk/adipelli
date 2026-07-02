import "@testing-library/jest-native/extend-expect";

jest.mock("@react-native-async-storage/async-storage", () =>
  require("@react-native-async-storage/async-storage/jest/async-storage-mock"),
);

jest.mock("react-native-barcode-svg", () => {
  const React = require("react");
  const { View } = require("react-native");
  return function MockBarcode() {
    return React.createElement(View, { testID: "reward-barcode" });
  };
});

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
