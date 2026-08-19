import AsyncStorage from "@react-native-async-storage/async-storage";

export type LocalMemoryRecord = {
  id: string;
  title: string;
  content: string;
  createdAt: string;
  source: "local_command";
};

const LOCAL_MEMORY_KEY = "ademola.local-memories.v1";

export async function listLocalAdemolaMemories(): Promise<LocalMemoryRecord[]> {
  const raw = await AsyncStorage.getItem(LOCAL_MEMORY_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((item): item is LocalMemoryRecord => Boolean(item) && typeof item === "object" && typeof (item as LocalMemoryRecord).content === "string") : [];
  } catch {
    return [];
  }
}

export async function addLocalAdemolaMemory(content: string): Promise<LocalMemoryRecord> {
  const clean = content.trim();
  const record: LocalMemoryRecord = {
    id: `memory-${Date.now()}`,
    title: clean.length > 58 ? `${clean.slice(0, 55)}…` : clean,
    content: clean,
    createdAt: new Date().toISOString(),
    source: "local_command",
  };
  const existing = await listLocalAdemolaMemories();
  await AsyncStorage.setItem(LOCAL_MEMORY_KEY, JSON.stringify([record, ...existing].slice(0, 200)));
  return record;
}
