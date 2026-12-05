# Replaces the private values from BackEnd/.env, and personal email addresses, with [REDACTED] in an exported conversation file.
# Usage: python3 redact_secrets.py <path/to/BackEnd/.env> <file> [<file> ...]
# The values are read from .env, so they never have to be typed into a command or a chat.
import re, sys
from urllib.parse import urlsplit

env_path, files = sys.argv[1], sys.argv[2:]
env = {}
for line in open(env_path, encoding="utf8"):
    line = line.strip()
    if line and not line.startswith("#") and "=" in line:
        key, value = line.split("=", 1)
        env[key.strip()] = value.strip().strip('"').strip("'")

secrets = set()
if env.get("JWT_SECRET"):
    secrets.add(env["JWT_SECRET"])
if env.get("MONGODB_URI"):
    parts = urlsplit(env["MONGODB_URI"].split(",")[0])
    secrets.update(s for s in (parts.username, parts.password) if s)
secrets = sorted((s for s in secrets if len(s) >= 6), key=len, reverse=True)

# Personal mailboxes; the demo accounts (@heatshield.test) and tool addresses are kept
PERSONAL_EMAIL = re.compile(r"[A-Za-z0-9._%+-]+@(?:gmail|googlemail|hotmail|outlook|live|yahoo|icloud|me|proton|protonmail)\.[a-z.]+|[A-Za-z0-9._%+-]+@kfupm\.edu\.sa", re.I)

for path in files:
    text = open(path, encoding="utf8").read()
    count = sum(text.count(s) for s in secrets)
    for s in secrets:
        text = text.replace(s, "[REDACTED]")
    text, emails = PERSONAL_EMAIL.subn("[REDACTED]", text)
    open(path, "w", encoding="utf8").write(text)
    left = [s for s in secrets if s in text]
    print(f"{path}: {count} secret occurrences and {emails} personal emails replaced, {len(left)} secrets left")
