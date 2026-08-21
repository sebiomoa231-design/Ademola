import { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { getBackendHealth, sendCommand } from "./lib/api";
import { supabase, supabaseConfiguration } from "./lib/supabase";

const capabilities = [
  { id: "Command", icon: "⌘", detail: "Conversation control" },
  { id: "Projects", icon: "◫", detail: "Plans and tasks" },
  { id: "Files", icon: "□", detail: "Attach local files" },
  { id: "Voice", icon: "≈", detail: "Record and speak" },
  { id: "Research", icon: "⌁", detail: "Investigate a question" },
  { id: "Create", icon: "✦", detail: "Prepare a generation task" },
  { id: "Memory", icon: "◌", detail: "Owner-scoped memory" },
  { id: "Approvals", icon: "✓", detail: "Review consequential actions" },
];

const initialMessage = {
  id: "welcome",
  role: "assistant",
  content: "I am Ademola. The command field, project workspace, local attachment flow, and voice controls are ready. Connect the owner profile when the protected service is deployed for live AI reasoning.",
};

function formatBytes(size) {
  if (!size) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const index = Math.min(Math.floor(Math.log(size) / Math.log(1024)), units.length - 1);
  return `${(size / 1024 ** index).toFixed(index ? 1 : 0)} ${units[index]}`;
}

function readProjects() {
  try {
    return JSON.parse(window.localStorage.getItem("ademola.projects") || "[]");
  } catch {
    return [];
  }
}

function routeLocalCommand(text) {
  const normalized = text.toLowerCase();
  if (/(file|attach|document|upload)/.test(normalized)) return { surface: "Files", reply: "I opened Files. Choose Attach file to select a local document; it will stay local until secure upload is available." };
  if (/(project|task|plan)/.test(normalized)) return { surface: "Projects", reply: "I opened Projects. Create a project or add a task; both are saved locally in this browser now." };
  if (/(voice|speak|record|microphone)/.test(normalized)) return { surface: "Voice", reply: "I opened Voice. You can record a local clip or have the browser speak the latest response." };
  if (/(research|search|find out)/.test(normalized)) return { surface: "Research", reply: "Research is prepared. Describe the question in the command field and connect the owner profile for protected research routing." };
  if (/(create|generate|image|video|website)/.test(normalized)) return { surface: "Create", reply: "Create is prepared. I recorded your request locally; protected generation providers will require owner authentication." };
  if (/(memory|remember)/.test(normalized)) return { surface: "Memory", reply: "Memory is owner-scoped. Connect the owner profile before creating a cloud memory record." };
  if (/(approval|approve|publish|send|pay)/.test(normalized)) return { surface: "Approvals", reply: "I opened Approvals. Consequential actions remain blocked until you explicitly approve them." };
  return { surface: "Command", reply: "I received your command. To provide a protected AI answer, connect the owner profile after the Render service is configured. You can still use Projects, Files, and Voice locally now." };
}

function App() {
  const [active, setActive] = useState("Command");
  const [command, setCommand] = useState("");
  const [mode, setMode] = useState("STANDBY / READY");
  const [messages, setMessages] = useState([initialMessage]);
  const [backendState, setBackendState] = useState("checking");
  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [projects, setProjects] = useState(readProjects);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [projectDraft, setProjectDraft] = useState("");
  const [taskDraft, setTaskDraft] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState(null);
  const [voiceNotice, setVoiceNotice] = useState("Record a private browser clip, then play it back. Server transcription is owner-gated.");
  const fileInputRef = useRef(null);
  const recorderRef = useRef(null);
  const audioChunksRef = useRef([]);

  const currentProject = useMemo(() => projects.find((project) => project.id === selectedProjectId) || null, [projects, selectedProjectId]);
  const latestAssistantReply = useMemo(() => [...messages].reverse().find((message) => message.role === "assistant")?.content || "Ademola is available.", [messages]);

  useEffect(() => {
    getBackendHealth().then((result) => setBackendState(result.state));
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    window.localStorage.setItem("ademola.projects", JSON.stringify(projects));
  }, [projects]);

  useEffect(() => () => {
    if (recordingUrl) URL.revokeObjectURL(recordingUrl);
  }, [recordingUrl]);

  const appendConversation = (userText, assistantText) => {
    setMessages((items) => [
      ...items,
      { id: crypto.randomUUID(), role: "user", content: userText },
      { id: crypto.randomUUID(), role: "assistant", content: assistantText },
    ].slice(-10));
  };

  const activateSurface = (surface, prompt = "") => {
    setActive(surface);
    setMode(surface === "Voice" ? "LISTENING" : "STANDBY / READY");
    if (prompt) setCommand(prompt);
  };

  const handleCommand = async (event) => {
    event.preventDefault();
    const clean = command.trim();
    if (!clean) return;
    setMode("THINKING");
    setCommand("");
    if (!session?.access_token) {
      const local = routeLocalCommand(clean);
      activateSurface(local.surface);
      appendConversation(clean, local.reply);
      setMode(local.surface === "Voice" ? "LISTENING" : "STANDBY / READY");
      return;
    }
    try {
      const result = await sendCommand(clean, session.access_token);
      appendConversation(clean, result.reply);
      setMode("RESPONSE");
    } catch (error) {
      appendConversation(clean, error instanceof Error ? error.message : "The protected command could not be completed.");
      setMode("ERROR");
    }
  };

  const connectOwner = async (event) => {
    event.preventDefault();
    if (!supabase) {
      appendConversation("Connect owner", "Browser-safe Supabase configuration is not present in this build. The interface is working locally, but secure sign-in cannot start yet.");
      return;
    }
    if (!email.includes("@")) return;
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    appendConversation("Connect owner", error ? error.message : "A secure owner sign-in link has been sent. Return here after verification.");
    if (!error) setAuthOpen(false);
  };

  const createProject = (event) => {
    event.preventDefault();
    const title = projectDraft.trim();
    if (!title) return;
    const project = { id: crypto.randomUUID(), title, tasks: [], createdAt: new Date().toISOString() };
    setProjects((items) => [project, ...items]);
    setSelectedProjectId(project.id);
    setProjectDraft("");
    appendConversation("Create project", `Project “${title}” is now active and saved locally in this browser.`);
  };

  const addTask = (event) => {
    event.preventDefault();
    const title = taskDraft.trim();
    if (!title || !currentProject) return;
    setProjects((items) => items.map((project) => project.id === currentProject.id ? { ...project, tasks: [...project.tasks, { id: crypto.randomUUID(), title, done: false }] } : project));
    setTaskDraft("");
  };

  const toggleTask = (taskId) => {
    if (!currentProject) return;
    setProjects((items) => items.map((project) => project.id === currentProject.id ? { ...project, tasks: project.tasks.map((task) => task.id === taskId ? { ...task, done: !task.done } : task) } : project));
  };

  const handleFile = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setSelectedFile({ name: file.name, size: file.size, type: file.type || "Unknown file type", lastModified: file.lastModified });
    appendConversation("Attach file", `“${file.name}” is attached locally. It has not been uploaded or shared.`);
  };

  const recordVoice = async () => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => audioChunksRef.current.push(event.data);
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || "audio/webm" });
        if (recordingUrl) URL.revokeObjectURL(recordingUrl);
        setRecordingUrl(URL.createObjectURL(blob));
        setVoiceNotice(`Private recording captured (${formatBytes(blob.size)}). It remains in this browser until you choose a secure upload.`);
        stream.getTracks().forEach((track) => track.stop());
        setIsRecording(false);
      };
      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setVoiceNotice("Recording in this browser. Press Stop recording when you finish.");
      setMode("LISTENING");
    } catch {
      setVoiceNotice("Microphone access was not granted or is unavailable in this browser.");
      setMode("ERROR");
    }
  };

  const speakLatest = () => {
    if (!("speechSynthesis" in window)) {
      setVoiceNotice("Browser speech synthesis is not available here. Server-side ElevenLabs speech remains owner-gated.");
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(latestAssistantReply);
    utterance.rate = 1;
    window.speechSynthesis.speak(utterance);
    setVoiceNotice("Speaking the latest response with this browser’s installed voice. This is not the ElevenLabs voice yet.");
    setMode("RESPONSE");
  };

  const renderWorkSurface = () => {
    if (active === "Projects") {
      return <section className="work-surface"><div className="surface-heading"><div><span>LOCAL PROJECT WORKSPACE</span><h2>Projects and tasks</h2></div></div><div className="project-grid"><form className="project-create" onSubmit={createProject}><label>NEW PROJECT<input value={projectDraft} onChange={(event) => setProjectDraft(event.target.value)} placeholder="e.g. Ademola launch plan" /></label><button type="submit">CREATE PROJECT</button></form><div className="project-list">{projects.length ? projects.map((project) => <button key={project.id} className={`project-row ${project.id === selectedProjectId ? "active" : ""}`} onClick={() => setSelectedProjectId(project.id)}><span>{project.title}</span><b>{project.tasks.length} TASKS</b></button>) : <p className="empty-copy">No projects yet. Create one above.</p>}</div><div className="task-card">{currentProject ? <><p>ACTIVE PROJECT</p><h3>{currentProject.title}</h3><form onSubmit={addTask} className="task-form"><input value={taskDraft} onChange={(event) => setTaskDraft(event.target.value)} placeholder="Add a task" /><button type="submit">ADD</button></form><div className="task-list">{currentProject.tasks.length ? currentProject.tasks.map((task) => <label key={task.id}><input checked={task.done} onChange={() => toggleTask(task.id)} type="checkbox" /> <span className={task.done ? "done" : ""}>{task.title}</span></label>) : <p className="empty-copy">Add the first task for this project.</p>}</div></> : <><p>ACTIVE PROJECT</p><h3>Select or create a project</h3><span className="empty-copy">Projects are saved only in this browser until owner sync is configured.</span></>}</div></div></section>;
    }
    if (active === "Files") {
      return <section className="work-surface"><div className="surface-heading"><div><span>LOCAL FILE HAND-OFF</span><h2>Attach a file</h2></div><button className="surface-action" onClick={() => fileInputRef.current?.click()}>ATTACH FILE</button></div><div className="file-drop" onClick={() => fileInputRef.current?.click()} role="button" tabIndex="0" onKeyDown={(event) => event.key === "Enter" && fileInputRef.current?.click()}><strong>Choose a local file</strong><span>Your browser opens the file picker. Nothing uploads automatically.</span><input ref={fileInputRef} className="file-picker" onChange={handleFile} type="file" aria-label="Choose a local file to attach" /></div>{selectedFile ? <div className="file-meta"><div><span>ATTACHED LOCALLY</span><h3>{selectedFile.name}</h3><p>{selectedFile.type} · {formatBytes(selectedFile.size)}</p></div><button className="remove" onClick={() => setSelectedFile(null)}>REMOVE</button></div> : <p className="empty-copy">After owner sign-in, selected files can be handed to a protected upload route. This build does not pretend to upload a file before that route exists.</p>}</section>;
    }
    if (active === "Voice") {
      return <section className="work-surface"><div className="surface-heading"><div><span>VOICE CONTROL</span><h2>Record and respond</h2></div></div><div className="voice-grid"><div className="voice-card"><p>MICROPHONE</p><h3>{isRecording ? "Recording in progress" : "Private browser recording"}</h3><span>{voiceNotice}</span><button className={`record-button ${isRecording ? "stop" : ""}`} onClick={recordVoice}>{isRecording ? "STOP RECORDING" : "START RECORDING"}</button>{recordingUrl ? <audio controls src={recordingUrl} /> : null}</div><div className="voice-card"><p>RESPONSE VOICE</p><h3>Speak latest reply</h3><span>Use the browser voice now; the chosen ElevenLabs voice becomes available only through the protected backend.</span><button className="surface-action" onClick={speakLatest}>SPEAK RESPONSE</button></div></div></section>;
    }
    if (["Research", "Create", "Memory", "Approvals"].includes(active)) {
      const labels = { Research: ["RESEARCH BRIEF", "What should Ademola investigate?"], Create: ["CREATION BRIEF", "What should Ademola create?"], Memory: ["OWNER MEMORY", "What should be remembered?"], Approvals: ["APPROVAL CONTROL", "What action needs owner approval?"] };
      const [eyebrow, title] = labels[active];
      return <section className="work-surface action-surface"><span>{eyebrow}</span><h2>{title}</h2><p>Describe the task in the command field. Ademola will respond locally to interface requests now, and will send protected work to the backend after owner connection.</p><button className="surface-action" onClick={() => document.querySelector("#ademola-command")?.focus()}>FOCUS COMMAND FIELD</button></section>;
    }
    return <section className="work-surface conversation-surface"><div className="surface-heading"><div><span>CONVERSATION CHANNEL</span><h2>Ademola replies here</h2></div><button className="surface-action" onClick={() => setMessages([initialMessage])}>CLEAR CHAT</button></div><div className="conversation-list">{messages.map((message) => <article key={message.id} className={`message ${message.role}`}><span>{message.role === "assistant" ? "ADEMOLA" : "YOU"}</span><p>{message.content}</p></article>)}</div></section>;
  };

  return <main className="commander-shell">
    <div className="starfield" />
    <header className="commander-header"><button className="wordmark" onClick={() => activateSurface("Command")}>ADEMOLA <span>CENTRAL COMMANDER</span></button><div className="header-status"><span className={backendState === "online" ? "online-dot" : "offline-dot"} />{backendState === "online" ? "PROTECTED BACKEND ONLINE" : backendState === "unconfigured" ? "BACKEND URL REQUIRED" : "BACKEND CONNECTION UNAVAILABLE"}<button onClick={() => setAuthOpen((value) => !value)} className="owner-control">{session ? `OWNER: ${session.user.email}` : "CONNECT OWNER"}</button></div></header>

    <section className="holographic-field" aria-label="Ademola holographic intelligence body">
      <div className="intelligence-body"><img src="/assets/ademola-holographic-intelligence-body.png" alt="Ademola holographic intelligence body" /><div className="scan-line scan-one" /><div className="scan-line scan-two" /><div className={`state-halo ${mode.replaceAll(" ", "-").replaceAll("/", "").toLowerCase()}`} /></div>
      <aside className="status-module"><span>SYSTEM STATUS</span><strong>{mode}</strong><p>{latestAssistantReply}</p></aside>
      <aside className="capability-module"><span>ACTIVE CAPABILITIES</span>{capabilities.map((capability) => <button key={capability.id} className={active === capability.id ? "selected" : ""} onClick={() => activateSurface(capability.id)}><i>{capability.icon}</i><b>{capability.id}</b><small>{capability.id === "Files" && selectedFile ? "1" : active === capability.id ? "●" : ""}</small></button>)}</aside>
      <div className="holo-bracket left-bracket" /><div className="holo-bracket right-bracket" />
      <section className="command-module"><div className="command-label"><i /> NATURAL-LANGUAGE COMMAND <span>{active.toUpperCase()} SURFACE</span></div><form className="command-composer" onSubmit={handleCommand}><button type="button" className="attach-button" onClick={() => { activateSurface("Files"); window.setTimeout(() => fileInputRef.current?.click(), 0); }} aria-label="Attach a file">＋</button><input id="ademola-command" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="Ask Ademola to plan, organize, research, create, or explain…" /><button type="button" className="mic-button" onClick={() => activateSurface("Voice")} aria-label="Open voice controls">◉</button><button type="submit" className="send-button">SEND</button></form>{authOpen ? <form className="auth-module" onSubmit={connectOwner}><label>OWNER EMAIL<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="owner@email.com" /></label><button type="submit">SEND SECURE LINK</button></form> : null}</section>
    </section>

    <nav className="capability-dock" aria-label="Ademola capability dock">{capabilities.map((capability) => <button key={capability.id} className={active === capability.id ? "active" : ""} onClick={() => activateSurface(capability.id)}><i>{capability.icon}</i><span>{capability.id}</span></button>)}</nav>
    {renderWorkSurface()}
  </main>;
}

createRoot(document.getElementById("root")).render(<App />);
