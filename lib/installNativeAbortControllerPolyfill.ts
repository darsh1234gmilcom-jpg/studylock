import { Platform } from "react-native";

if (Platform.OS !== "web") {
  const compatibleAbortApi = require("abort-controller/dist/abort-controller") as {
    AbortController: unknown;
    AbortSignal: unknown;
  };
  const runtimeGlobals = globalThis as unknown as Record<string, unknown>;

  runtimeGlobals.AbortController = compatibleAbortApi.AbortController;
  runtimeGlobals.AbortSignal = compatibleAbortApi.AbortSignal;
}
