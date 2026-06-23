/**
 * P4-6: useMutation onError contract
 */
import React from "react";
import { act, renderHook } from "@testing-library/react-native";
import { useMutation } from "../hooks/query/useMutation";

describe("P4-6 useMutation", () => {
  it("invokes onError and rethrows when mutationFn fails", async () => {
    const onError = jest.fn();
    const { result } = renderHook(() =>
      useMutation({
        mutationFn: async () => {
          throw new Error("mutation failed");
        },
        onError,
      }),
    );

    await act(async () => {
      await expect(result.current.mutate(undefined)).rejects.toThrow(
        "mutation failed",
      );
    });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(result.current.isError).toBe(true);
  });
});
