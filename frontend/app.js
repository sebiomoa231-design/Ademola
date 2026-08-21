const $ = (id) => document.getElementById(id);
const messages = $("messages");

function addMessage(text, role) {
  const element = document.createElement("div");
  element.className = `message ${role}-message`;
  element.textContent = text;
  messages.appendChild(element);
  messages.scrollTop = messages.scrollHeight;
}

async function request(path, options = {}) {
  const response = await fetch(path, {headers: {"Content-Type": "application/json"}, ...options});
  const data = await response.json();
  if (!response.ok) throw new Error(data.detail?.message || data.detail || "Request failed");
  return data;
}

async function refreshStatus() {
  try {
    const status = await request("/status");
    $("provider-count").textContent = status.providers.length;
    $("tool-count").textContent = status.tools.length;
    $("tool-status").textContent = `${status.tools.length} READY`;
    $("tools").innerHTML = status.tools.map(tool => `<div class="list-item"><strong>${escapeHtml(tool.name)}</strong><small>${escapeHtml(tool.permission)} · ${escapeHtml(tool.description)}</small></div>`).join("") || '<div class="empty">No tools available.</div>';
  } catch (error) {
    $("tool-status").textContent = "OFFLINE";
  }
}

async function refreshTasks() {
  try {
    const tasks = await request("/tasks?limit=6");
    $("task-count").textContent = tasks.length;
    $("tasks").innerHTML = tasks.map(task => `<div class="list-item"><strong>${escapeHtml(task.status.toUpperCase())}</strong><small>${escapeHtml(task.request.slice(0, 100))}</small></div>`).join("") || '<div class="empty">No tasks yet.</div>';
  } catch (_) {}
}

async function refreshMemory() {
  try {
    const records = await request("/memory?query=completed&limit=4");
    $("memory").innerHTML = records.map(item => `<div class="list-item"><strong>${escapeHtml(item.memory_type)}</strong><small>${escapeHtml(item.content.slice(0, 120))}</small></div>`).join("") || '<div class="empty">No matching memory records.</div>';
  } catch (_) {}
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#039;"}[char]));
}

$("chat-form").addEventListener("submit", async event => {
  event.preventDefault();
  const input = $("message-input");
  const submit = event.submitter;
  const message = input.value.trim();
  if (!message) return;
  addMessage(message, "user");
  input.value = "";
  submit.disabled = true;
  $("agent-state").textContent = "PROCESSING REQUEST";
  try {
    const data = await request("/chat", {method: "POST", body: JSON.stringify({message})});
    addMessage(data.response, "assistant");
  } catch (error) {
    addMessage(error.message, "system");
  } finally {
    submit.disabled = false;
    $("agent-state").textContent = "READY FOR INSTRUCTION";
    await Promise.all([refreshStatus(), refreshTasks(), refreshMemory()]);
  }
});

refreshStatus();
refreshTasks();
refreshMemory();
