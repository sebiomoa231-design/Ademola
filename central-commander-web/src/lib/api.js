const apiBaseUrl = (import.meta.env.VITE_ADEMOLA_API_URL || "").replace(/\/$/, "");

export const apiConfiguration = {
  configured: Boolean(apiBaseUrl),
  baseUrl: apiBaseUrl,
};

export async function getBackendHealth() {
  if (!apiConfiguration.configured) return { state: "unconfigured" };
  try {
    const response = await fetch(`${apiBaseUrl}/v1/health`);
    if (!response.ok) throw new Error("Health route returned an error.");
    return { state: "online" };
  } catch {
    return { state: "offline" };
  }
}

export async function sendCommand(content, accessToken) {
  if (!apiConfiguration.configured) throw new Error("The FastAPI URL has not been configured for this web build.");
  if (!accessToken) throw new Error("Connect the owner profile before sending a protected command.");
  const response = await fetch(`${apiBaseUrl}/v1/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${accessToken}` },
    body: JSON.stringify({ messages: [{ role: "user", content }] }),
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.detail || `Command failed with status ${response.status}.`);
  return payload;
}
