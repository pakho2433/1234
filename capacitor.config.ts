import type { CapacitorConfig } from "@capacitor/cli";

const remoteUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: "com.pakho2433.travelglobe",
  appName: "Travel Globe",
  webDir: "native-web",
  bundledWebRuntime: false,
  server: remoteUrl
    ? {
        url: remoteUrl,
        cleartext: false,
      }
    : undefined,
  ios: {
    contentInset: "always",
    scrollEnabled: true,
  },
};

export default config;
