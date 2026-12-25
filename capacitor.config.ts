import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.ayk.echo",
  appName: "课猫 Echo",
  webDir: "dist",
  android: {
    allowMixedContent: false,
  },
  ios: {
    // The page draws under the status bar and leaves room with safe-area insets.
    contentInset: "never",
    backgroundColor: "#f4eee2",
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_echo",
      iconColor: "#C8372D",
      sound: "echo_meow.wav",
    },
  },
};

export default config;
