import type { AssistantMode } from "@/lib/ademola";

export type AdemolaIntent = {
  kind: "memory" | "device_file" | "cloud_file" | "hybrid_file" | "task" | "general";
  label: string;
  detail: string;
  mode: AssistantMode;
};

export function interpretAdemolaCommand(command: string): AdemolaIntent {
  const value = command.toLowerCase();
  if (value.includes("remember") || value.includes("keep this in memory")) {
    return { kind: "memory", label: "Memory recorded", detail: "Saved as a local memory. Cloud synchronization occurs only when your selected storage policy and secure owner session allow it.", mode: "completed" };
  }
  if ((value.includes("phone") || value.includes("device")) && (value.includes("back up") || value.includes("back it up") || value.includes("backup") || value.includes("cloud"))) {
    return { kind: "hybrid_file", label: "Device + Cloud requested", detail: "Ademola will save the approved file locally and create a private cloud backup when the generation backend returns it.", mode: "saving" };
  }
  if (value.includes("other devices") || value.includes("laptop") || value.includes("cloud")) {
    return { kind: "cloud_file", label: "Cloud storage requested", detail: "Ademola will route the approved file to your private cloud library for cross-device access.", mode: "uploading" };
  }
  if (value.includes("save") || value.includes("download") || value.includes("keep this on my phone")) {
    return { kind: "device_file", label: "Device storage requested", detail: "Ademola will save the approved result to your phone according to the Device Access and storage policy settings.", mode: "saving" };
  }
  if (value.startsWith("task ") || value.startsWith("remind") || value.includes("add a task")) {
    return { kind: "task", label: "Task request recorded", detail: "The request is stored in your local workspace and can be completed or synchronized later.", mode: "completed" };
  }
  return { kind: "general", label: "Command recorded", detail: "Saved in your local workspace. A protected provider router will execute AI reasoning and external tools when the backend connection is configured.", mode: "processing" };
}
