---
name: ae-mcp-windows-setup
description: Complete Windows 10/11 setup, configuration, and troubleshooting guide for connecting Adobe After Effects 2026 (26.0+) to AI coding agents (Antigravity, Claude, Cursor) via AfterEffects-MCP-IMT.
---

# Adobe After Effects 2026 MCP — Windows Setup & Troubleshooting Skill

Follow this exact checklist to wire `tools/aftereffects-mcp-imt` to a live **Adobe After Effects 2026** instance on Windows with full scripting & visual frame inspection (`ae_render_frame`).

---

## 1. Build `aftereffects-mcp-imt` (Bypassing PowerShell ExecutionPolicy)

On Windows, calling `npm` directly in PowerShell often fails with `npm.ps1 cannot be loaded because running scripts is disabled`. Always invoke `npm.cmd`:

```powershell
cd C:\DevLock\Sources\AetherFlow-AMV\tools\aftereffects-mcp-imt
npm.cmd install
npm.cmd run build
```

Verify `dist\index.js` exists after build.

---

## 2. Enable After Effects Scripting & Network Access

After Effects blocks ExtendScript file/network I/O by default. Either toggle **Edit → Preferences → Scripting & Expressions → Allow Scripts to Write Files and Access Network**, or patch the prefs file directly (backing it up first while AE is closed):

- Prefs path (AE 2026):
  `%APPDATA%\Adobe\After Effects\26.0\Adobe After Effects 26.0 Prefs.txt`
- Required setting:
  `"Pref_SCRIPTING_FILE_NETWORK_SECURITY" = "1"`

---

## 3. Register MCP Server (`mcp_config.json`)

Point the `command` directly to `C:\Program Files\nodejs\node.exe` (never `npx.ps1`) and pass `dist\index.js` + environment variables:

```json
{
  "mcpServers": {
    "aftereffects": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\DevLock\\Sources\\AetherFlow-AMV\\tools\\aftereffects-mcp-imt\\dist\\index.js"
      ],
      "env": {
        "AE_MCP_EXE": "C:\\Program Files\\Adobe\\Adobe After Effects 2026\\Support Files\\AfterFX.exe",
        "AE_MCP_ENABLE_EVAL": "1",
        "MCP_TIMEOUT": "120000"
      }
    }
  }
}
```

> Copy `config/mcp_config.example.json` into your agent's MCP config location (e.g., `C:\Users\<USER>\.gemini\config\mcp_config.json`) and restart the agent.

---

## 4. Known Windows Gotchas & Verified Fixes

| Symptom | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| `DIALOG_OPEN: Unable to execute script. The Scripting plugin is not installed.` | `AfterFX.exe -r` fired during cold startup before `Scripting.aex` finished registering. | Wait until After Effects 2026 finishes opening its main workspace, then call `ae_version_info` (`~200–400 ms` once warm). |
| `render.list_templates` errors: `"add a comp to the render queue first"` | AE cannot enumerate templates until at least 1 Render Queue item exists. | Call `app.project.renderQueue.items.add(comp)` first, then read `rqi.templates` & `om.templates`. |
| MCP times out during full 1080p 60fps render | `MCP_TIMEOUT` is `120s`, while 1,100+ 16-bit Pixel Motion + 240° MB frames take ~10–18 minutes. | Save `.aep` with Render Queue configured, then invoke `aerender.exe -project <aep> -rqindex 1 -mfr ON 100` in a background shell task. |
| `PermissionError: [WinError 5]` replacing `.mp4` after remux | User's media player (VLC / WMP / Explorer preview) holds an open handle on the `.mp4`. | Retry briefly, then fall back cleanly to writing `*_v2_60fps.mp4` rather than crashing. |
