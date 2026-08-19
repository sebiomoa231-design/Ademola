import { supabase } from "./supabase";
import { resolveAdemolaBackendRoute, type BackendRoute } from "./ademola-backend-contract";

export type { BackendRoute } from "./ademola-backend-contract";

const configuredUrl = process.env.EXPO_PUBLIC_ADEMOLA_BACKEND_URL?.trim().replace(/\/$/, "") ?? "";

export const ademolaBackend = {
  baseUrl: configuredUrl,
  configured: configuredUrl.length > 0,
  version: "v1",
} as const;

export function ademolaBackendRoute(route: BackendRoute) {
  return resolveAdemolaBackendRoute(ademolaBackend.baseUrl, route);
}

export type AdemolaConversationMessage = {
  role: "user" | "assistant";
  content: string;
};

export type AdemolaConversationReply = {
  reply: string;
  state?: string;
  message?: string;
  approval_required?: boolean;
};

export async function sendAdemolaConversation(messages: AdemolaConversationMessage[]) {
  const url = ademolaBackendRoute("chat");
  if (!url) throw new Error("The dedicated Ademola backend has not been configured for this build.");
  if (!supabase) throw new Error("Supabase is not configured for this app build.");

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  const accessToken = data.session?.access_token;
  if (!accessToken) throw new Error("Connect the owner profile before using protected cloud intelligence.");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messages,
      client: { platform: "android", app: "ademola", version: "1.0.0" },
    }),
  });

  const payload = (await response.json().catch(() => null)) as AdemolaConversationReply | { detail?: string } | null;
  if (!response.ok) {
    const detail = payload && "detail" in payload ? payload.detail : undefined;
    throw new Error(detail || `Backend request failed (${response.status}).`);
  }
  if (!payload || !("reply" in payload) || typeof payload.reply !== "string") {
    throw new Error("The backend returned an invalid conversation response.");
  }
  return payload;
}
