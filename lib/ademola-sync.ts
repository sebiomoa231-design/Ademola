import { requireSupabase } from "@/lib/supabase";
import { sanitizeArtifactName } from "@/lib/ademola";
import { File as ExpoFile } from "expo-file-system";
import { Platform } from "react-native";

export type AdemolaMemoryRecord = {
  id: string;
  title: string;
  content: string;
  source: string;
  tags: string[];
  created_at: string;
};

export type AdemolaArtifactRecord = {
  id: string;
  title: string;
  kind: string;
  storage_path: string;
  created_at: string;
};

export type OwnerProfileInput = {
  activeVoiceId: string;
  fallbackVoiceId: string;
  wakePhrase: string;
  privacyMode: boolean;
};

type PickedArtifact = {
  name: string;
  uri: string;
  mimeType?: string | null;
  size?: number | null;
  file?: { arrayBuffer: () => Promise<ArrayBuffer> };
};

export async function syncOwnerProfile(input: OwnerProfileInput) {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData.session?.user;
  if (!user) return false;

  const { error } = await client.from("ademola_owner_profiles").upsert(
    {
      id: user.id,
      display_name: "Demola Sebiomo",
      role: "owner_creator",
      active_voice_id: input.activeVoiceId,
      fallback_voice_id: input.fallbackVoiceId,
      wake_phrase: input.wakePhrase,
      privacy_mode: input.privacyMode,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );
  if (error) throw error;
  return true;
}

export async function listAdemolaMemories(): Promise<AdemolaMemoryRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("ademola_memories")
    .select("id,title,content,source,tags,created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

export async function listAdemolaArtifacts(): Promise<AdemolaArtifactRecord[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from("ademola_artifacts")
    .select("id,title,kind,storage_path,created_at")
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) throw error;
  return data ?? [];
}

export async function uploadAdemolaArtifact(asset: PickedArtifact): Promise<AdemolaArtifactRecord> {
  const client = requireSupabase();
  const { data: sessionData, error: sessionError } = await client.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData.session?.user;
  if (!user) throw new Error("Sign in as the owner before importing files.");
  if (asset.size && asset.size > 25 * 1024 * 1024) throw new Error("Choose a file smaller than 25 MB for this mobile import flow.");

  const bytes = Platform.OS === "web" && asset.file
    ? await asset.file.arrayBuffer()
    : await new ExpoFile(asset as never).arrayBuffer();
  const storagePath = `${user.id}/${Date.now()}-${sanitizeArtifactName(asset.name)}`;
  const { error: uploadError } = await client.storage
    .from("ademola-assets")
    .upload(storagePath, bytes, { contentType: asset.mimeType ?? "application/octet-stream", upsert: false });
  if (uploadError) throw uploadError;

  const { data, error: recordError } = await client
    .from("ademola_artifacts")
    .insert({
      owner_id: user.id,
      kind: "file",
      title: asset.name,
      storage_path: storagePath,
      mime_type: asset.mimeType ?? null,
      metadata: { size: asset.size ?? null },
    })
    .select("id,title,kind,storage_path,created_at")
    .single();
  if (recordError) throw recordError;
  return data;
}
