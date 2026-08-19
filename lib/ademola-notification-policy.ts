export const ADEMOLA_NOTIFICATION_CHANNEL = "ademola-operations";

export function notificationCapabilityLabel(granted: boolean) {
  return granted ? "Notifications available" : "Notifications require Android permission";
}
