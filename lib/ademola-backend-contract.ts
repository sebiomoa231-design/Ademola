export type BackendRoute =
  | "chat"
  | "voicePreview"
  | "speech"
  | "transcription"
  | "memory"
  | "tasks"
  | "approvals"
  | "assets"
  | "generation";

const routes: Record<BackendRoute, string> = {
  chat: "/v1/chat",
  voicePreview: "/v1/voice/preview",
  speech: "/v1/voice/speech",
  transcription: "/v1/voice/transcriptions",
  memory: "/v1/memory",
  tasks: "/v1/tasks",
  approvals: "/v1/approvals",
  assets: "/v1/assets",
  generation: "/v1/generation",
};

export function resolveAdemolaBackendRoute(baseUrl: string, route: BackendRoute) {
  const normalizedBaseUrl = baseUrl.trim().replace(/\/$/, "");
  return normalizedBaseUrl ? `${normalizedBaseUrl}${routes[route]}` : null;
}
