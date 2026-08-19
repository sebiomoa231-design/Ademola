import AsyncStorage from "@react-native-async-storage/async-storage";

export type WorkspaceProject = {
  id: string;
  title: string;
  description: string;
  createdAt: string;
};

export type WorkspaceTask = {
  id: string;
  title: string;
  state: "open" | "done";
  createdAt: string;
};

export type WorkspaceActivity = {
  id: string;
  kind: "command" | "project" | "task" | "file" | "system";
  title: string;
  detail: string;
  createdAt: string;
};

export type AdemolaWorkspace = {
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  activity: WorkspaceActivity[];
};

const WORKSPACE_KEY = "ademola.workspace.v1";

export const EMPTY_WORKSPACE: AdemolaWorkspace = { projects: [], tasks: [], activity: [] };

function isWorkspace(value: unknown): value is AdemolaWorkspace {
  return Boolean(value) && typeof value === "object" && Array.isArray((value as AdemolaWorkspace).projects) && Array.isArray((value as AdemolaWorkspace).tasks) && Array.isArray((value as AdemolaWorkspace).activity);
}

export async function loadWorkspace(): Promise<AdemolaWorkspace> {
  const raw = await AsyncStorage.getItem(WORKSPACE_KEY);
  if (!raw) return EMPTY_WORKSPACE;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return isWorkspace(parsed) ? parsed : EMPTY_WORKSPACE;
  } catch {
    return EMPTY_WORKSPACE;
  }
}

export async function saveWorkspace(next: AdemolaWorkspace) {
  await AsyncStorage.setItem(WORKSPACE_KEY, JSON.stringify(next));
}

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function withActivity(workspace: AdemolaWorkspace, activity: WorkspaceActivity): AdemolaWorkspace {
  return { ...workspace, activity: [activity, ...workspace.activity].slice(0, 100) };
}

export async function addWorkspaceProject(workspace: AdemolaWorkspace, title: string, description: string): Promise<AdemolaWorkspace> {
  const project: WorkspaceProject = { id: id("project"), title, description, createdAt: new Date().toISOString() };
  const next = withActivity({ ...workspace, projects: [project, ...workspace.projects] }, { id: id("activity"), kind: "project", title: "Project created", detail: title, createdAt: new Date().toISOString() });
  await saveWorkspace(next);
  return next;
}

export async function addWorkspaceTask(workspace: AdemolaWorkspace, title: string): Promise<AdemolaWorkspace> {
  const task: WorkspaceTask = { id: id("task"), title, state: "open", createdAt: new Date().toISOString() };
  const next = withActivity({ ...workspace, tasks: [task, ...workspace.tasks] }, { id: id("activity"), kind: "task", title: "Task added", detail: title, createdAt: new Date().toISOString() });
  await saveWorkspace(next);
  return next;
}

export async function toggleWorkspaceTask(workspace: AdemolaWorkspace, taskId: string): Promise<AdemolaWorkspace> {
  const task = workspace.tasks.find((item) => item.id === taskId);
  if (!task) return workspace;
  const state = task.state === "open" ? "done" : "open";
  const next = withActivity({ ...workspace, tasks: workspace.tasks.map((item) => item.id === taskId ? { ...item, state } : item) }, { id: id("activity"), kind: "task", title: state === "done" ? "Task completed" : "Task reopened", detail: task.title, createdAt: new Date().toISOString() });
  await saveWorkspace(next);
  return next;
}

export async function captureWorkspaceCommand(workspace: AdemolaWorkspace, command: string, detail = command): Promise<AdemolaWorkspace> {
  const clean = command.trim();
  if (!clean) return workspace;
  const next = withActivity(workspace, { id: id("activity"), kind: "command", title: "Command saved", detail, createdAt: new Date().toISOString() });
  await saveWorkspace(next);
  return next;
}
