import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { SectionCard } from "@/components/ademola/section-card";
import { addWorkspaceProject, addWorkspaceTask, loadWorkspace, toggleWorkspaceTask, type AdemolaWorkspace } from "@/lib/ademola-workspace";
import { haptic } from "@/lib/haptics";

export default function WorkspaceScreen() {
  const [workspace, setWorkspace] = useState<AdemolaWorkspace>({ projects: [], tasks: [], activity: [] });
  const [projectTitle, setProjectTitle] = useState("");
  const [taskTitle, setTaskTitle] = useState("");

  const refresh = useCallback(() => { void loadWorkspace().then(setWorkspace); }, []);
  useEffect(() => { refresh(); }, [refresh]);

  const createProject = async () => {
    const title = projectTitle.trim();
    if (!title) return;
    setWorkspace(await addWorkspaceProject(workspace, title, "A local-first Ademola project workspace."));
    setProjectTitle("");
    haptic.success();
  };

  const createTask = async () => {
    const title = taskTitle.trim();
    if (!title) return;
    setWorkspace(await addWorkspaceTask(workspace, title));
    setTaskTitle("");
    haptic.success();
  };

  return (
    <FlatList
      style={styles.screen}
      contentContainerStyle={styles.content}
      data={workspace.activity}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={<>
        <View style={styles.header}><Text style={styles.eyebrow}>ADEMOLA / WORKSPACE</Text><Text style={styles.title}>Work that stays with you.</Text><Text style={styles.subtitle}>Projects, tasks, and command history are stored on this device now. Cloud synchronization will follow your selected storage policy when the protected backend is connected.</Text></View>

        <SectionCard eyebrow="PROJECTS" title="Start a focused workspace" description="Projects organize future conversations, files, generation work, and task history.">
          <View style={styles.composer}><TextInput value={projectTitle} onChangeText={setProjectTitle} onSubmitEditing={() => void createProject()} placeholder="Project name" placeholderTextColor="#62758D" style={styles.input} returnKeyType="done" /><Pressable onPress={() => void createProject()} style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}><Text style={styles.actionText}>ADD</Text></Pressable></View>
          {workspace.projects.length === 0 ? <Text style={styles.emptyInline}>No projects yet. Create one for a build, research thread, plan, or personal objective.</Text> : workspace.projects.slice(0, 5).map((project) => <View key={project.id} style={styles.projectRow}><View style={styles.projectLight} /><View style={styles.projectCopy}><Text style={styles.projectTitle}>{project.title}</Text><Text style={styles.projectMeta}>{new Date(project.createdAt).toLocaleDateString()}</Text></View></View>)}
        </SectionCard>

        <SectionCard eyebrow="TASKS" title="Keep the next action visible" description="Tasks operate locally now and will later synchronize to the owner-scoped backend.">
          <View style={styles.composer}><TextInput value={taskTitle} onChangeText={setTaskTitle} onSubmitEditing={() => void createTask()} placeholder="Add a task" placeholderTextColor="#62758D" style={styles.input} returnKeyType="done" /><Pressable onPress={() => void createTask()} style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}><Text style={styles.actionText}>ADD</Text></Pressable></View>
          {workspace.tasks.length === 0 ? <Text style={styles.emptyInline}>No tasks yet. Use the command core or add one here.</Text> : workspace.tasks.slice(0, 8).map((task) => <Pressable key={task.id} onPress={() => void toggleWorkspaceTask(workspace, task.id).then(setWorkspace)} style={({ pressed }) => [styles.taskRow, pressed && styles.pressed]}><View style={[styles.taskCheck, task.state === "done" && styles.taskCheckDone]}>{task.state === "done" ? <Text style={styles.taskCheckText}>✓</Text> : null}</View><Text style={[styles.taskTitle, task.state === "done" && styles.taskTitleDone]}>{task.title}</Text></Pressable>)}
        </SectionCard>

        <Text style={styles.activityHeading}>OPERATION HISTORY</Text>
      </>}
      renderItem={({ item }) => <View style={styles.activityCard}><Text style={styles.activityKind}>{item.kind.toUpperCase()}</Text><Text style={styles.activityTitle}>{item.title}</Text><Text style={styles.activityDetail}>{item.detail}</Text><Text style={styles.activityDate}>{new Date(item.createdAt).toLocaleString()}</Text></View>}
      ListEmptyComponent={<View style={styles.emptyHistory}><Text style={styles.emptyHistoryTitle}>No operation history yet</Text><Text style={styles.emptyHistoryCopy}>Commands you submit from the core will appear here immediately, even before the protected AI provider backend is connected.</Text></View>}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#070A0F" },
  content: { padding: 20, paddingBottom: 120, gap: 12 },
  header: { marginBottom: 8 },
  eyebrow: { color: "#28E7FF", fontSize: 10, fontWeight: "800", letterSpacing: 1.8 },
  title: { color: "#EAF7FF", fontSize: 28, letterSpacing: -0.9, fontWeight: "800", marginTop: 10 },
  subtitle: { color: "#8FA4BB", fontSize: 13, lineHeight: 19, marginTop: 9 },
  composer: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  input: { flex: 1, minHeight: 46, color: "#EAF7FF", paddingHorizontal: 12, backgroundColor: "#070A0F", borderWidth: 1, borderColor: "#263B54", borderRadius: 12 },
  actionButton: { minWidth: 55, minHeight: 46, alignItems: "center", justifyContent: "center", backgroundColor: "#28E7FF", borderRadius: 12 },
  actionText: { color: "#061016", fontSize: 10, fontWeight: "900", letterSpacing: 0.8 },
  emptyInline: { color: "#8FA4BB", fontSize: 12, lineHeight: 18, marginTop: 14 },
  projectRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  projectLight: { width: 8, height: 8, borderRadius: 8, backgroundColor: "#8B6CFF" },
  projectCopy: { flex: 1 },
  projectTitle: { color: "#EAF7FF", fontSize: 14, fontWeight: "700" },
  projectMeta: { color: "#778EA6", fontSize: 11, marginTop: 3 },
  taskRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  taskCheck: { width: 22, height: 22, borderRadius: 7, borderWidth: 1, borderColor: "#3D5671", alignItems: "center", justifyContent: "center" },
  taskCheckDone: { backgroundColor: "#72F6C3", borderColor: "#72F6C3" },
  taskCheckText: { color: "#05110D", fontWeight: "900" },
  taskTitle: { color: "#D4E2EF", fontSize: 14, flex: 1 },
  taskTitleDone: { color: "#6F849A", textDecorationLine: "line-through" },
  activityHeading: { color: "#849AB2", fontSize: 10, fontWeight: "900", letterSpacing: 1.2, marginTop: 8 },
  activityCard: { borderRadius: 18, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0D1420", padding: 15 },
  activityKind: { color: "#28E7FF", fontSize: 9, fontWeight: "900", letterSpacing: 1 },
  activityTitle: { color: "#EAF7FF", fontSize: 14, fontWeight: "700", marginTop: 7 },
  activityDetail: { color: "#8FA4BB", fontSize: 12, lineHeight: 18, marginTop: 5 },
  activityDate: { color: "#61768E", fontSize: 10, marginTop: 9 },
  emptyHistory: { borderRadius: 18, borderWidth: 1, borderColor: "#1E3045", backgroundColor: "#0A1019", padding: 17 },
  emptyHistoryTitle: { color: "#EAF7FF", fontSize: 14, fontWeight: "700" },
  emptyHistoryCopy: { color: "#8FA4BB", fontSize: 12, lineHeight: 18, marginTop: 7 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.985 }] },
});
