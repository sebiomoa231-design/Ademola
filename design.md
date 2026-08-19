# Ademola Mobile Design Plan

## Product Direction

Ademola is an Android-first personal AI assistant designed for one-handed portrait use. The interface presents a simulated volumetric holographic spatial-intelligence environment rather than a conventional dashboard. The visual center is an animated intelligence core that changes its motion language when Ademola is on standby, listening, thinking, speaking, requesting approval, or carrying out a task. The interaction model follows mainstream mobile conventions: clear hierarchy, large touch targets, visible privacy status, bottom sheets for secondary choices, and a small number of high-confidence primary actions.

## Screen List

| Screen | Primary content | Primary functions |
|---|---|---|
| Home / Command Core | Holographic Ademola core, current state, quick command field, wake-word and privacy status | Start a typed command, view the active state, open capability shortcuts, pause listening, inspect current task |
| Conversation | Conversation timeline, voice playback status, response actions | Ask questions, interrupt playback, continue a task, save a response to memory, open generated results |
| Capabilities | Ordered set of capability cards for Research, Website, Video, Voice, Files, Coding, Memory, and Automations | Navigate by touch or future voice command; see which capabilities are available, configured, or awaiting backend support |
| Voice Library | Selected voice card, available voice entries, preview control, voice behavior settings | Preview a safe sample through the future backend, select the active default voice, choose a fallback voice, adjust speaking preference |
| Memory and Files | Search bar, memory cards, recently created files, generated artifacts, retrieval states | Review, search, save, delete, and open stored conversation memories and files once cloud persistence is connected |
| Settings and Permissions | Owner profile, provider status, privacy controls, wake phrase, action approvals, device preferences | View owner identity, control microphone/privacy behavior, inspect provider readiness, configure mixed permission rules |

## Portrait Layout and One-Handed Use

The Home screen uses a compact header, a vertically centered holographic core, and a thumb-reachable command tray anchored in the lower third. The main navigation appears as a small bottom tab bar with Home, Capabilities, Memory, and Settings. Voice selection, provider details, and permission confirmations open from bottom sheets so users can dismiss them naturally with a downward gesture. Primary controls must be at least 44 points tall with enough spacing to avoid accidental actions.

## Key User Flows

| Flow | Steps |
|---|---|
| Ask Ademola | User opens Home → types a command or, after backend support, says the wake phrase → core changes from standby to listening/thinking → response appears in Conversation and future voice playback animates the core → user can save, continue, or open a result |
| Open a capability | User taps a capability card or says a future voice command such as “Ademola, open video generation” → core transitions toward the selected node → capability screen opens with its status and next action |
| Choose a voice | User opens Voice Library → previews a configured voice through the future secure backend → taps a voice card → confirms active default → preference is saved to the user profile → core performs a restrained speaking-state confirmation |
| Retrieve past work | User opens Memory and Files → searches a conversation, memory, or artifact → opens the matching record → returns to the relevant capability or conversation context |
| Approve an action | Ademola requests an external action → approval card opens as a bottom sheet with target, impact, and action buttons → user approves, declines, or edits the scope → status is recorded in task history |

## State-specific Intelligence Core

The core is never static. On standby it rotates slowly with a cool cyan breathing light. When listening, the ring structure performs a more active scan and reacts to captured audio. Thinking uses focused violet convergence and directional particle flow. Speaking uses continuous rotation plus a waveform-driven pulse that follows actual audio playback. Approval changes the state to amber attention motion, while success settles to a restrained mint release and errors use a controlled crimson warning state. Privacy mode visibly stops microphone-reactive behavior while preserving low-energy ambient movement.

## Color Choices

| Role | Color | Hex | Usage |
|---|---|---|---|
| Obsidian background | Near-black graphite | `#070A0F` | Main background and depth field |
| Graphite surface | Blue-black | `#0D1420` | Cards, sheets, and panel structure |
| Primary intelligence | Electric cyan | `#28E7FF` | Active core, focus, listening, and default interaction |
| Premium highlight | Platinum white | `#EAF7FF` | Primary text, core sheen, and visual contrast |
| Reasoning accent | Controlled violet | `#8B6CFF` | Thinking, creative tools, and advanced processing |
| Approval | Amber | `#FFB84D` | Mixed-permission confirmations and caution |
| Verified success | Mint | `#72F6C3` | Completed tasks and healthy provider states |
| Error | Crimson | `#FF4D6D` | Errors and blocked actions only |

## Initial Domain Model

| Entity | Key fields | Purpose |
|---|---|---|
| OwnerProfile | id, displayName, role, activeVoiceId, fallbackVoiceId, wakePhrase | Stores owner preferences and owner/creator presentation |
| VoiceProfile | id, provider, providerVoiceId, label, isDefault, isFallback | Represents selectable ElevenLabs voices without storing provider secrets in the client |
| AssistantState | mode, activeCapability, permissionStatus, taskId, updatedAt | Drives the holographic motion and current task UI |
| Conversation | id, title, createdAt, updatedAt | Groups messages and result artifacts |
| MemoryItem | id, content, sourceConversationId, tags, createdAt | Enables future recall and semantic search |
| Artifact | id, kind, title, storagePath, metadata, createdAt | Represents files, generated output, and uploaded resources |
| ProviderStatus | provider, role, state, lastCheckedAt | Displays configuration readiness without exposing credentials |
| ApprovalRequest | id, action, target, impact, status, createdAt | Supports mixed-permission decisions |

## Accessibility and Privacy

The app must support reduced motion, high contrast, readable type scaling, visible microphone status, explicit privacy mode, and non-audio fallback controls. Voice input will remain opt-in and must never be represented as active when microphone access is disabled. Sensitive operations will be surfaced through clear approval cards rather than hidden automation.
