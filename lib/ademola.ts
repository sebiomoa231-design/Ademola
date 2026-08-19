export type AssistantMode =
  | "standby"
  | "listening"
  | "thinking"
  | "speaking"
  | "processing"
  | "generating"
  | "saving"
  | "downloading"
  | "uploading"
  | "synchronizing"
  | "completed"
  | "error"
  | "permission_required"
  | "approval"
  | "privacy"
  | "offline";

export type VoiceProfile = {
  id: string;
  provider: "ElevenLabs";
  label: string;
  role: "primary" | "alternate";
  description: string;
};

export type Capability = {
  id: string;
  title: string;
  description: string;
  status: "configured" | "backend_required" | "planned";
  color: string;
};

export const ADEmola_VOICES: VoiceProfile[] = [
  {
    id: "5hZv9mAOcmcMt1TxA5Iz",
    provider: "ElevenLabs",
    label: "Ademola Voice One",
    role: "primary",
    description: "Initial creator-selected voice. Preview and styling become available through the secure voice backend.",
  },
  {
    id: "pywu1SUjrxSM1ddFHhM7",
    provider: "ElevenLabs",
    label: "Ademola Voice Two",
    role: "alternate",
    description: "Alternate creator-selected voice available from the Voice Library.",
  },
];

export const DEFAULT_VOICE_ID = ADEmola_VOICES[0].id;

export const CAPABILITIES: Capability[] = [
  {
    id: "research",
    title: "Research",
    description: "Evidence-led research, synthesis, and briefing workflows.",
    status: "backend_required",
    color: "#28E7FF",
  },
  {
    id: "website",
    title: "Website",
    description: "Plan, generate, review, and maintain web experiences.",
    status: "backend_required",
    color: "#8B6CFF",
  },
  {
    id: "video",
    title: "Video",
    description: "Create and manage video-generation workflows with explicit approval.",
    status: "backend_required",
    color: "#A879FF",
  },
  {
    id: "voice",
    title: "Voice",
    description: "Manage ElevenLabs voices, speech output, and future wake-word controls.",
    status: "configured",
    color: "#72F6C3",
  },
  {
    id: "files",
    title: "Files",
    description: "Store, retrieve, and open owner-scoped artifacts from Supabase storage.",
    status: "configured",
    color: "#28E7FF",
  },
  {
    id: "coding",
    title: "Coding",
    description: "Prepare structured code tasks and future repository workflows.",
    status: "backend_required",
    color: "#EAF7FF",
  },
  {
    id: "memory",
    title: "Memory",
    description: "Recall saved conversations, preferences, and project knowledge.",
    status: "configured",
    color: "#72F6C3",
  },
  {
    id: "automations",
    title: "Automations",
    description: "Prepare permission-controlled workflows for later secure execution.",
    status: "planned",
    color: "#FFB84D",
  },
];

export const PROVIDER_ROLES = [
  {
    role: "Primary reasoning",
    provider: "OpenAI",
    detail: "Selected as the initial orchestration target; routed only through the future protected backend.",
  },
  {
    role: "Fallback reasoning",
    provider: "Anthropic Claude",
    detail: "Reserved as a quality fallback when the primary provider is unavailable or unsuitable.",
  },
  {
    role: "Fast routing",
    provider: "Groq or Cerebras",
    detail: "Reserved for low-latency classification and short command routing.",
  },
  {
    role: "Semantic memory",
    provider: "Voyage AI",
    detail: "Reserved for future owner-scoped semantic retrieval.",
  },
  {
    role: "Voice",
    provider: "ElevenLabs",
    detail: "Voice profiles are selected in the app; provider calls remain server-side.",
  },
] as const;

export const MODE_COPY: Record<AssistantMode, { label: string; detail: string; color: string }> = {
  standby: { label: "STANDBY", detail: "Ademola is available", color: "#28E7FF" },
  listening: { label: "LISTENING", detail: "Voice capture is active", color: "#28E7FF" },
  thinking: { label: "THINKING", detail: "Preparing a secure task route", color: "#8B6CFF" },
  speaking: { label: "SPEAKING", detail: "Audio-reactive output", color: "#EAF7FF" },
  processing: { label: "PROCESSING", detail: "Preparing a device-aware operation", color: "#8B6CFF" },
  generating: { label: "GENERATING", detail: "Waiting for an approved generation service", color: "#A879FF" },
  saving: { label: "SAVING", detail: "Writing to your selected storage destination", color: "#28E7FF" },
  downloading: { label: "DOWNLOADING", detail: "Receiving an approved asset", color: "#72F6C3" },
  uploading: { label: "UPLOADING", detail: "Synchronizing a cloud copy", color: "#8B6CFF" },
  synchronizing: { label: "SYNCHRONIZING", detail: "Updating owner-scoped cloud data", color: "#72F6C3" },
  completed: { label: "COMPLETED", detail: "The requested local operation finished", color: "#72F6C3" },
  error: { label: "ERROR", detail: "The operation needs attention", color: "#FF4D6D" },
  permission_required: { label: "PERMISSION REQUIRED", detail: "Android approval is needed before continuing", color: "#FFB84D" },
  approval: { label: "APPROVAL", detail: "Owner confirmation required", color: "#FFB84D" },
  privacy: { label: "PRIVACY", detail: "Microphone features are paused", color: "#527394" },
  offline: { label: "OFFLINE", detail: "Waiting for a secure backend connection", color: "#FF4D6D" },
};

export function compactVoiceId(voiceId: string) {
  return `${voiceId.slice(0, 5)}••••${voiceId.slice(-4)}`;
}

export function capabilityStatusLabel(status: Capability["status"]) {
  if (status === "configured") return "Ready";
  if (status === "backend_required") return "Backend required";
  return "Planned";
}

export function sanitizeArtifactName(name: string) {
  const normalized = name
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  return normalized.slice(0, 120) || "untitled-file";
}
