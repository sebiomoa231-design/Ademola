import { Platform } from "react-native";
import * as Notifications from "expo-notifications";

import { ADEMOLA_NOTIFICATION_CHANNEL } from "@/lib/ademola-notification-policy";

export { ADEMOLA_NOTIFICATION_CHANNEL } from "@/lib/ademola-notification-policy";

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

/** Creates the Android channel only. Permission remains an owner-controlled Device Access action. */
export async function initializeAdemolaNotifications() {
  if (Platform.OS !== "android") return;
  await Notifications.setNotificationChannelAsync(ADEMOLA_NOTIFICATION_CHANNEL, {
    name: "Ademola operations",
    description: "Approved task, file, and assistant operation updates.",
    importance: Notifications.AndroidImportance.DEFAULT,
    vibrationPattern: [0, 160, 120, 160],
    lightColor: "#28E7FF",
  });
}
