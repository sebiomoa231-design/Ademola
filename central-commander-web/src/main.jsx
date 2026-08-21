import { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { getBackendHealth, sendCommand } from "./lib/api";
import { supabase, supabaseConfiguration } from "./lib/supabase";

const capabilities = [
  ["Command", "⌘"],
  ["Projects", "◫"],
  ["Memory", "◌"],
  ["Files", "□"],
  ["Voice", "≈"],
  ["Research", "⌁"],
  ["Create", "✦"],
  ["Approvals", "✓"],
];

const sampleActivity = [
  { time: "NOW", title: "Central Commander preview active", kind: "system" },
  { time: "READY", title: "Supabase owner memory boundary defined", kind: "safe" },
  { time: "QUEUE", title: "Secure FastAPI service foundation", kind: "pending" },
];

function App() {
  const [active, setActive] = useState("Command");
  const [command, setCommand] = useState("");
  const [mode, setMode] = useState("STANDBY");
  const [activity, setActivity] = useState(sampleActivity);
  const [notice, setNotice] = useState("The commander is ready for a protected backend connection.");
  const [backendState, setBackendState] = useState("checking");
  const [session, setSession] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [email, setEmail] = useState("");

  const modeCopy = useMemo(() => ({
    STANDBY: "Ademola is available",
    LISTENING: "Intent surface open",
    THINKING: "Mapping a governed plan",
    RESPONSE: "Response channel prepared",
  }), []);

  useEffect(() => {
    getBackendHealth().then((result) => setBackendState(result.state));
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
    return () => listener.subscription.unsubscribe();
  }, []);

  const handleCommand = async (event) => {
    event.preventDefault();
    const clean = command.trim();
    if (!clean) return;
    setMode("THINKING");
    setActivity((entries) => [{ time: "NOW", title: clean, kind: "command" }, ...entries].slice(0, 5));
    setCommand("");
    try {
      const result = await sendCommand(clean, session?.access_token);
      setActivity((entries) => [{ time: "REPLY", title: result.reply, kind: "safe" }, ...entries].slice(0, 5));
      setNotice(result.reply);
      setMode("RESPONSE");
    } catch (error) {
      setMode("STANDBY");
      setNotice(error instanceof Error ? error.message : "The command could not be completed.");
    }
  };

  const connectOwner = async (event) => {
    event.preventDefault();
    if (!supabase) { setNotice("Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY before connecting the owner profile."); return; }
    if (!email.includes("@")) { setNotice("Enter the owner email address to request a secure sign-in link."); return; }
    const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
    setNotice(error ? error.message : "Secure owner sign-in link sent. Return here after verification to unlock protected commands.");
    if (!error) setAuthOpen(false);
  };

  const changePanel = (name) => {
    setActive(name);
    setMode("LISTENING");
    setNotice(`${name} panel selected. This preview keeps the visual structure interactive while its protected service is being built.`);
  };

  return (
    <main className="shell">
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />
      <aside className="rail" aria-label="Central Commander navigation">
        <div className="brand-mark" aria-label="Ademola">A</div>
        <div className="rail-rule" />
        <nav>
          {capabilities.map(([label, glyph]) => (
            <button key={label} className={`rail-item ${active === label ? "selected" : ""}`} onClick={() => changePanel(label)}>
              <span className="rail-glyph">{glyph}</span><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="rail-bottom"><span className="status-light" /> PRIVATE</div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div><p className="eyebrow">ADEMOLA / CENTRAL COMMANDER</p><h1>One command center. Governed intelligence.</h1></div>
          <div className="top-actions"><button className="secure-chip owner-button" onClick={() => setAuthOpen((value) => !value)}><i /> {session ? `OWNER: ${session.user.email}` : "CONNECT OWNER"}</button><button className="quiet-button" onClick={() => changePanel("Approvals")}>APPROVALS <b>0</b></button></div>
        </header>

        <div className="content-grid">
          <section className="core-stage" aria-label="Ademola holographic core">
            <div className="core-annotation left-note"><span className="note-rule" />INTENT ROUTER<br/><small>BACKEND-GOVERNED</small></div>
            <div className="core-annotation right-note"><span className="note-rule" />MEMORY BOUNDARY<br/><small>OWNER-SCOPED</small></div>
            <div className={`holo-mode ${mode.toLowerCase()}`}>
              <div className="orbit orbit-wide" />
              <div className="orbit orbit-tall" />
              <div className="orbit orbit-shift" />
              <div className="pulse-field pulse-one" />
              <div className="pulse-field pulse-two" />
              <div className="orb-shell"><div className="orb-inner"><div className="orb-core" /></div></div>
            </div>
            <div className="mode-label"><span className="mode-line" />{mode}<span className="mode-line" /></div>
            <p className="mode-copy">{modeCopy[mode]}</p>
            <div className="command-card">
              <div className="card-kicker"><span /> NATURAL-LANGUAGE COMMAND</div>
              <form onSubmit={handleCommand} className="composer">
                <input value={command} onChange={(event) => setCommand(event.target.value)} placeholder="Ask Ademola to plan, create, research, organize, or explain…" aria-label="Command Ademola" />
                <button type="submit">SEND <span>↗</span></button>
              </form>
              <p className="notice">{notice}</p>
              {authOpen ? <form className="auth-panel" onSubmit={connectOwner}><label>Owner email<input value={email} onChange={(event) => setEmail(event.target.value)} type="email" placeholder="owner@email.com" /></label><button type="submit">SEND SECURE LINK</button></form> : null}
            </div>
          </section>

          <aside className="right-panel">
            <div className="panel-heading"><div><p className="eyebrow">ACTIVE SURFACE</p><h2>{active}</h2></div><span className="panel-state">LIVE</span></div>
            <div className="focus-card"><p>COMMANDER STATUS</p><strong>{backendState === "online" ? "Protected backend online" : backendState === "offline" ? "Backend connection unavailable" : backendState === "unconfigured" ? "Backend URL required" : "Checking backend"}</strong><span>{supabaseConfiguration.configured ? "Owner authentication configuration detected." : "Add public Supabase browser configuration to enable owner sign-in."}</span><div className="meter"><i className={backendState === "online" ? "" : "dim"} /><i className={supabaseConfiguration.configured ? "" : "dim"} /><i className="dim" /><i className="dim" /></div></div>
            <div className="activity-heading"><p className="eyebrow">ACTIVITY STREAM</p><button onClick={() => setActivity(sampleActivity)}>RESET</button></div>
            <div className="activity-list">
              {activity.map((item, index) => <article className="activity" key={`${item.title}-${index}`}><span className={`activity-dot ${item.kind}`} /><div><p>{item.title}</p><small>{item.time}</small></div></article>)}
            </div>
            <div className="approval-card"><span className="shield">◆</span><div><p>Permission engine</p><small>External, sensitive, and consequential actions remain owner-approved.</small></div></div>
          </aside>
        </div>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
