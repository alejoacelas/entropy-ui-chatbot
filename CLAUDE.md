---
human_edit_tracking:
  enabled: true
  history: []
---
# Aerin AI Assistant

## Local Development Setup (Replit SSH)

When running the app locally via SSH on Replit (instead of using the default Replit web runner), use:

```bash
nohup next dev -p 5001 -H 0.0.0.0 > nextjs.log 2>&1 &
```

**Important flags:**
- `-p 5001` - Use port 5001 (port 5000 is used by Replit's default config)
- `-H 0.0.0.0` - Bind to all interfaces (required for browser access, not just localhost)

**Check logs:**
```bash
tail -f nextjs.log
```

**Stop the server:**
```bash
pkill -f "next dev"
```

**Note:** The default Replit configuration runs on port 5000. When running manually via SSH, use a different port to avoid conflicts.
