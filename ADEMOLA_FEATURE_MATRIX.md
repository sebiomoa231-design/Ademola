# ADEMOLA Feature Matrix

| Feature | Jarvis | Core | PocketPaw |
| :--- | :--- | :--- | :--- |
| **AI/AGENT** | | | |
| Agent loop | Basic (`agent.py`) | MCP-driven | Advanced (`loop.py`, `deep_agents.py`) |
| Planner | Implicit | Task-based | Advanced (`deep_work_planner.py`) |
| Orchestrator | `agent_roles.py` | Gateway | Mission Control (`mission_control.py`) |
| Sub-agents | Yes (`subagent.py`) | Unclear | Yes (`deep_agents.py`) |
| Multi-agent | Yes | Unclear | Yes (`multi-agent` tests) |
| Model routing | Basic | Provider abstraction | Advanced (`model_router.py`) |
| Context | `chat_history.py` | Context engine | Memory tools |
| Memory | `knowledge_sync.py` | Prisma DB | `mem0_store.py`, `memory.py` |
| Task management | `short_tracks.py` | `tasks.json` | `deep_work_human_tasks.py` |
| Proactive execution | `scheduler.py` | Automations | `test_proactive.py` |
| **TOOLS** | | | |
| Browser | `browser_control` skill | Unclear | `test_browser` |
| Computer | `desktop_control.py` | Unclear | `test_remote_access.py` |
| Terminal | `sandbox.py` | Unclear | `test_run_python.py` |
| Filesystem | `filesystem` skill | Unclear | `test_edit_file.py` |
| Code execution | `sandbox_python.py` | Unclear | `test_opencode_backend.py` |
| Vision | `jarvis-vision` skill | Unclear | `test_image_gen.py` |
| Screenshots | `screenshot` skill | Unclear | Unclear |
| MCP | `mcp_client.py` | `mcp-proxy` | `mcp_manager.py` |
| Skills | Extensive (`skills/`) | Documented | `skills_api.py` |
| **COMMUNICATION** | | | |
| Web | `portal.html` | `webapp` | Svelte client |
| Voice | Windows Go client | ElevenLabs | `test_voice.py` |
| Email | `mail_client.py` | Resend | `test_email_rules.py` |
| Gmail | Google Auth | Gmail integration | `test_gmail.py` |
| WhatsApp | `whatsapp-bridge` | Unclear | `test_whatsapp_adapter.py` |
| Telegram | `telegram` skill | Unclear | `test_telegram_adapter.py` |
| Discord | Unclear | Discord integration | `test_discord_adapter.py` |
| Slack | Unclear | Slack integration | `test_slack_adapter.py` |
| Other channels | SAP, Jira | Linear, Hubspot | Matrix, Signal |
| **AUTOMATION** | | | |
| Scheduler | `scheduler.py` | Automations | `test_scheduler_cron.py` |
| Recurring tasks | `cron` skill | Automations | APScheduler |
| Background tasks | `short_tracks_runner` | Tasks | Daemon |
| Webhooks | Unclear | Unclear | `test_webhook_routes.py` |
| Event bus | `broker_client.py` | Unclear | `test_bus.py` |
| Proactive workflows | Yes | Yes | Yes |
| **CREATIVE** | | | |
| Image generation | `image_gen` (implied) | Unclear | `test_image_gen.py` |
| Video generation | Unclear | Unclear | Unclear |
| Audio | Windows Go client | Spotify | `test_audio.py` |
| TTS | `stt_local.go` | ElevenLabs | `test_stt.py` |
| STT | `stt_local.go` | Fireflies | `test_stt.py` |
| Media processing | Unclear | Unclear | `test_media_downloader.py` |
| FFmpeg | `go2rtc_setup` | Unclear | Unclear |
| **SECURITY** | | | |
| Authentication | `google_auth.py` | NextAuth/similar | `test_api_oauth2.py` |
| Authorization | `security_guard.py` | Access Core | `test_endpoint_rights.py` |
| Permissions | `license_enforce.py` | Unclear | `test_headless_permissions.py` |
| Sandboxing | `sandbox_guard.py` | Unclear | `test_sandbox.py` |
| Prompt injection | Unclear | Unclear | `test_injection_scanner.py` |
| Tool policies | Unclear | Unclear | `test_tool_policy.py` |
| Approval workflows | Unclear | Unclear | `test_guardian.py` |
| Audit logs | `audit_log.py` | Telemetry | `test_audit.py` |
| Secret management | `.env` | Env vars | `test_credentials.py` |
| **UI** | | | |
| Web UI | HTML/JS | React/Next.js | Svelte |
| Responsive UI | Yes | Yes | Yes |
| Desktop UI | Windows Go client | Tauri | Tauri |
| Mobile UI | Android PWA | Unclear | Unclear |
| Voice UI | Windows Go client | Unclear | Unclear |
| Agent activity | `userchat.html` | Unclear | `test_status_tracker.py` |
| AI visualization | `jarvis.jpg` | Unclear | `paw.png` |
| Central AI core | Avatar | Unclear | Unclear |
