// Keep the Metro runtime first, as required by Expo Router on web.
require("@expo/metro-runtime");

// Install the native AbortController before Expo Router starts loading routes.
require("./lib/installNativeAbortControllerPolyfill");
require("expo-router/entry");
