# Central Commander Interaction Model

The rebuilt command field uses the approved holographic image as Ademola’s visual body and places functional controls directly around it. The screen is not a generic dashboard: the intelligence body remains the focus while all work begins with a command, capability selection, file attachment, or voice action.

| Surface | Immediate working behavior | Secure/live behavior when configured |
|---|---|---|
| Command | Creates a visible conversation turn; routes local commands such as “open files” and “create project”; returns a truthful local response when owner access is absent | Sends authenticated conversation messages to `POST /v1/chat` and renders the protected provider reply |
| Files | Opens the browser file picker, displays file name/type/size, and lets the owner remove it | Transfers selected files only through the protected upload contract after owner sign-in |
| Projects | Creates, selects, and persists projects/tasks in browser local storage | Synchronizes to owner-scoped Supabase records when live persistence is connected |
| Voice | Records a browser microphone clip, plays it back, and can speak the latest response through browser speech synthesis | Transfers audio for server-side transcription and ElevenLabs speech after the protected voice service is configured |
| Research, Website, Video | Opens a working action card that gathers the intended task in the composer and records it in the conversation | Routes the request to the matching approved generation/research provider adapter |
| Memory and Approvals | Presents explicit local status and task actions | Reads/writes owner-scoped Supabase records via the FastAPI API |

The first real response layer is intentionally hybrid: local interface commands can respond immediately without pretending to be a cloud AI; general reasoning requires an authenticated owner session and the protected backend. This prevents a silent composer while preserving the security boundary.

## Rebuild verification

The live rebuilt interface was checked by selecting **Projects**, creating a project named “Ademola command center rebuild,” and verifying that it became the active project with a visible local-persistence confirmation. The command flow also routed an “open files” request to the Files surface and returned a visible local Ademola response instead of silently failing.

The Files surface now exposes both an explicit **Attach file** action and a visible native browser file input. Neither control uploads a file automatically.

A harmless text document was selected through the native Files input. Ademola displayed its name, type, size, local-only status, and a removal control. The Voice surface was also verified: selecting Voice changed the intelligence-body state to listening, and **Speak response** invoked the browser’s installed speech voice while clearly labelling it as distinct from the future ElevenLabs service.

The Research and Create capabilities were verified as task-preparation surfaces with a direct focus action for the command field. Memory and Approvals share the same explicit owner-gated preparation pattern; no capability now presents a silent or decorative-only panel.
