import type { CapacitorConfig } from "@capacitor/cli";

const remoteUrl =
  process.env.CAPACITOR_SERVER_URL?.trim() ||
  "https://travel-globe-delta.vercel.app";

const config: CapacitorConfig = {
  appId: "com.pakho2433.travelglobe",
  appName: "Travel Globe",
  webDir: "native-web",
  server: {
    url: remoteUrl,
    cleartext: false,
  },
  ios: {
    contentInset: "always",
    scrollEnabled: true,
  },
};

export default config;
