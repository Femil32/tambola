---
project_name: "tambola"
user_name: "femil"
date: "2026-01-21"
status: "draft"
feature_type: "growth"
---

# Product Brief: Host Manual Number Control

**Author:** femil
**Date:** 2026-01-21

---

## Executive Summary

This feature enables game hosts to manually select which numbers are called during a Tambola game, instead of relying on the automatic random number calling system. This is a **power-user feature** for professional event hosts who want full control over game pacing and dramatic reveals.

---

## User Problem

**Current State:** The MVP only supports auto-call mode where numbers are randomly called at fixed intervals (7s/10s/15s). Hosts have no control over which number appears next.

**Desired State:** Some hosts (corporate event managers, professional game organizers) want to:

- Build suspense by controlling reveals
- Pace the game according to audience energy
- Create dramatic moments by selecting specific numbers
- Run the game at their own speed without timer pressure

---

## Proposed Solution

### Configuration Option

Add a **"Number Calling Mode"** toggle during game creation:

| Mode               | Behavior                                             |
| ------------------ | ---------------------------------------------------- |
| **Auto** (Default) | System randomly calls numbers at configured interval |
| **Manual**         | Host selects each number from a 1-90 grid            |

### Manual Mode Behavior

1. **Game Creation:** Host toggles "Manual Control" ON
2. **Player View:** Shows indicator "🎯 Host is selecting next number..."
3. **Host View:** Shows 1-90 number grid with already-called numbers grayed out
4. **Number Selection:** Host clicks a number → Broadcasts immediately to all players
5. **Timer Behavior:**
   - Timer starts AFTER host selects a number (informational countdown to next selection)
   - If host doesn't select in time, system picks randomly (fallback)
   - **OR** Pure manual mode with no timer enforcement (host fully controls pace)

---

## User Stories

| Story | Description                                                             |
| ----- | ----------------------------------------------------------------------- |
| 8.1   | Add "Calling Mode" toggle to game creation form (Auto/Manual)           |
| 8.2   | Store `callingMode` field in Game schema (`AUTO` / `MANUAL`)            |
| 8.3   | Host Number Selection UI (1-90 grid with called numbers disabled)       |
| 8.4   | Broadcast manually selected number via existing Pusher channel          |
| 8.5   | Player indicator: "Host is selecting next number" banner                |
| 8.6   | Optional timer display showing time since last call (host pacing guide) |

---

## Technical Requirements

### Database Changes

- Add `callingMode` enum: `AUTO | MANUAL`
- Add field to `Game` model: `callingMode CallingMode @default(AUTO)`

### API Changes

- Update game creation endpoint to accept `callingMode`
- Add `/api/game/[gameId]/call-number` endpoint for manual number selection

### Real-time Events

- Use existing `number:called` Pusher event format
- Add `mode:waiting` event to show "Host is selecting..." indicator

### UI Components

- Number Grid component (1-90, responsive, touch-friendly)
- Manual mode indicator banner for players
- Mode toggle in game creation form

---

## Success Criteria

1. **Host can create game with Manual mode** and see number selection grid
2. **Players see indicator** when host is controlling numbers
3. **Number selection broadcasts** within 500ms to all players
4. **Already-called numbers are disabled** in selection grid
5. **Existing auto-mode games** are not affected (backward compatible)

---

## Out of Scope (v1)

- Keyboard shortcuts for number selection
- Voice-activated number calling
- Undo/rollback last called number
- Hybrid mode switching mid-game
- Multiple hosts controlling numbers

---

## Dependencies

- Requires Epic 1-4 to be complete (working gameplay system)
- Uses existing Pusher infrastructure
- Uses existing game creation flow

---

## Open Questions

1. Should timer enforcement be ON by default, or should hosts choose between "Manual + Timer" vs "Pure Manual"?
2. What happens if host disconnects during Manual mode? Auto-fallback or pause game?
