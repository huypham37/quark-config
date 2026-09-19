---
name: traffic-inspect
description: Intercept and inspect outbound HTTPS traffic from any app using mitmproxy
metadata:
  tool: mitmproxy
  workflow: traffic-capture
---

## What I do

Set up mitmproxy to capture and inspect outbound HTTPS requests from any application (CLI, GUI, native binary, or browser-based). Hands you the full decrypted request/response bodies — headers, JSON payloads, WebSocket frames.

## When to use me

- User asks to "watch", "sniff", "intercept", or "capture" traffic from an app
- Debugging API calls — what exactly is being sent and received?
- Investigating auth flows, headers, or payload structure
- Checking which endpoints an app actually hits vs what you assume
- Reverse-engineering a closed-source app's API surface

## Core principles

### 1. Discovery before setup

Before configuring the proxy, answer these four questions about the target app:

| Question | How to answer |
|---|---|
| **CLI or GUI?** | CLI → env vars (`HTTPS_PROXY`). GUI → system proxy (`networksetup`). |
| **What TLS library?** | `otool -L /path/to/binary \| rg -i 'ssl\|tls\|rustls\|boringssl\|libressl'`. Also check `strings /path/to/binary \| rg -i 'SSL_CERT_FILE\|CURL_CA_BUNDLE\|NODE_EXTRA_CA_CERTS\|REQUESTS_CA_BUNDLE'` for CA env var hints. |
| **What endpoints?** | Default to the most likely (e.g. `api.openai.com`), but validate with actual traffic. Don't assume. |
| **HTTP or WebSocket?** | Watch for `101 Switching Protocols` in mitmproxy output — the app may use persistent WebSocket connections for streaming. |

### 2. Use mitmdump for body capture, not mitmweb

- **`mitmweb`**: Good for live browsing in a browser. Its REST API does **not** expose request/response bodies. Don't use it when the user wants to see payload content.
- **`mitmdump --flow-detail 4`**: Prints full request/response bodies to stdout.
- **`mitmdump -w /tmp/flows.mitm`**: Saves all flows to a file for offline analysis with `mitmdump -nr /tmp/flows.mitm --flow-detail 4`.

```bash
# Best default: capture everything to file with full detail on stdout
mitmdump --flow-detail 4 -w /tmp/capture.mitm -p 8080
```

### 3. Cert trust varies by TLS library

The mitmproxy CA cert (`~/.mitmproxy/mitmproxy-ca-cert.pem`) must be trusted by the app's TLS stack. Different stacks need different approaches:

| TLS Library | Trust mechanism | Command |
|---|---|---|
| **rustls** | `SSL_CERT_FILE` env var | `export SSL_CERT_FILE=$HOME/.mitmproxy/mitmproxy-ca-cert.pem` |
| **OpenSSL / LibreSSL** | `SSL_CERT_FILE` env var | Same as above |
| **curl / libcurl** | `CURL_CA_BUNDLE` env var | `export CURL_CA_BUNDLE=$HOME/.mitmproxy/mitmproxy-ca-cert.pem` |
| **Node.js** | `NODE_EXTRA_CA_CERTS` env var | `export NODE_EXTRA_CA_CERTS=$HOME/.mitmproxy/mitmproxy-ca-cert.pem` |
| **Python requests** | `REQUESTS_CA_BUNDLE` env var | `export REQUESTS_CA_BUNDLE=$HOME/.mitmproxy/mitmproxy-ca-cert.pem` |
| **macOS Security.framework** | Keychain trust | `sudo security add-trusted-cert -d -p ssl -k /Library/Keychains/System.keychain ~/.mitmproxy/mitmproxy-ca-cert.pem` |
| **Go (native)** | `SSL_CERT_FILE` on macOS, or keychain on older versions | Try `SSL_CERT_FILE` first |

**NEVER** assume keychain trust works. For CLI apps and native binaries, check the TLS library first.

If the app supports a custom CA flag (e.g. `--cacert`, `CODEX_CA_CERTIFICATE`), prefer that over global env vars.

### 4. Protocol matters — WebSocket vs HTTP

Many modern apps use WebSocket for streaming/chat. Key signs:
- `GET /path → 101 Switching Protocols` in mitmproxy
- Binary/text frames instead of request/response pairs
- The actual payload is in `{"type":"response.create","input":[...]}` frames, NOT in POST bodies

When you see a 101 upgrade, stop looking for POST bodies and extract WebSocket frames instead. Use `mitmdump -nr /tmp/capture.mitm --flow-detail 4` and grep for frame content.

### 5. Always save flows to disk

The proxy session is ephemeral. Always save flows so you can re-analyze without re-capturing:

```bash
mitmdump -w /tmp/capture.mitm -p 8080
# ... capture traffic ...
# Later, offline analysis:
mitmdump -nr /tmp/capture.mitm --flow-detail 4 | less
```

## Workflow

### Step 1: Install and verify mitmproxy

```bash
which mitmdump || brew install mitmproxy
mitmdump --version
```

### Step 2: Ensure CA cert exists

```bash
ls ~/.mitmproxy/mitmproxy-ca-cert.pem || mitmdump --version  # first run generates certs
```

### Step 3: Discover the target app

Answer the four discovery questions (see Core Principle 1). If the user hasn't specified:
- Ask "Are you using a CLI tool or a GUI app?"
- Check running processes: `ps aux | rg -i <app-name>`
- For CLI: check `which <app>` and `file $(which <app>)` to understand the binary

### Step 4: Start mitmdump in tmux

Always run the proxy in a tmux session so it persists:

```bash
tmux new-session -d -s mitmproxy-agent 'mitmdump --flow-detail 4 -w /tmp/capture.mitm -p 8080'
```

### Step 5: Configure proxy routing

**For CLI apps:**
```bash
export HTTPS_PROXY=http://127.0.0.1:8080
export HTTP_PROXY=http://127.0.0.1:8080
```

**For GUI/macOS apps:**
```bash
networksetup -setwebproxy "Wi-Fi" 127.0.0.1 8080
networksetup -setsecurewebproxy "Wi-Fi" 127.0.0.1 8080
```

### Step 6: Configure cert trust

Based on the TLS library discovered in Step 3, set the appropriate env var or install the cert.

### Step 7: Launch the target app and trigger traffic

Tell the user to perform the action that generates the traffic. Monitor mitmdump output for connections.

### Step 8: Extract and present results

```bash
# Extract specific flows from the saved file
mitmdump -nr /tmp/capture.mitm --flow-detail 4 | rg -A 50 '<pattern>'

# Or use mitmproxy's Python API for programmatic extraction:
python3 -c "
from mitmproxy import io
from mitmproxy.exceptions import FlowReadException
with open('/tmp/capture.mitm', 'rb') as f:
    reader = io.FlowReader(f)
    for flow in reader.stream():
        if hasattr(flow, 'request') and flow.request:
            print(flow.request.method, flow.request.url)
"
```

### Step 9: Cleanup

```bash
# CLI proxy
unset HTTPS_PROXY HTTP_PROXY SSL_CERT_FILE

# System proxy
networksetup -setwebproxystate "Wi-Fi" off
networksetup -setsecurewebproxystate "Wi-Fi" off

# Stop proxy
tmux kill-session -t mitmproxy-agent
```

## Common patterns

### Pattern 1: Unknown TLS library → try SSL_CERT_FILE first

When you can't determine the TLS library, `SSL_CERT_FILE` is the most widely supported env var. Try it first, then fall back to the others.

### Pattern 2: "UnknownIssuer" error → cert trust gap

If the user reports `invalid peer certificate: UnknownIssuer`, the app does not trust mitmproxy's CA. Revisit Step 3 (TLS library discovery) and Step 6 (cert trust). The `UnknownIssuer` message usually means you picked the wrong trust mechanism for that library.

### Pattern 3: Proxy connected but no traffic → WebSocket persistence

If the app seems connected through the proxy but no new requests appear, it may be using a **persistent WebSocket** established before the proxy started. Ask the user to restart the app with proxy env vars set so the WebSocket handshake is captured from the beginning.

### Pattern 4: Huge responses swamp the output

Save to file (`-w`) and use `mitmdump -nr` with grep to extract only the relevant flows. Don't try to read gigabytes of streaming output in real time.

## Gotchas

- **mitmweb REST API has no body endpoint.** If the user wants to see request/response bodies, you MUST use `mitmdump`, not `mitmweb`.
- **Restart the app after setting proxy env vars.** Running processes don't pick up new env vars. They must be launched with the vars already set.
- **Some apps hardcode CA bundles or use certificate pinning.** If nothing works, the app may not be proxy-able without patching.
- **System proxy only affects apps that use the macOS network stack.** Many CLI tools and native binaries ignore it. When in doubt, use env vars.
- **tmux sessions accumulate.** Clean up with `tmux kill-session -t mitmproxy-agent` when done, or check for stale sessions with `tmux ls`.

## Examples

### ✅ Good: CLI app, discovered rustls, used SSL_CERT_FILE

```
User: "watch outbound traffic from codex"
Agent: checks `file $(which codex)` → Mach-O binary
Agent: checks `otool -L $(which codex)` → sees librustls
Agent: starts mitmdump in tmux
Agent: exports HTTPS_PROXY + SSL_CERT_FILE
Agent: tells user to run codex with those vars
→ Traffic captured. Full bodies visible.
```

### ❌ Bad: Assumed GUI, used system proxy, assumed keychain trust

```
User: "watch outbound traffic from codex"
Agent: configures system proxy via networksetup
Agent: installs CA in keychain
Agent: keeps waiting for traffic that never routes through proxy
→ User corrects: "I'm using the terminal version"
→ Wasted 3 rounds on wrong approach
```

### ❌ Bad: Used mitmweb to find body content

```
User: "what does the POST look like?"
Agent: tries mitmweb REST API, finds no body endpoint
Agent: switches to mitmdump, restarts proxy
Agent: asks user to send prompt again
→ Wasted 2 rounds + user had to re-trigger the request
```

### ✅ Good: Started with mitmdump, saved to file

```
User: "what does the POST look like?"
Agent: already saved flows with mitmdump -w
Agent: runs mitmdump -nr /tmp/capture.mitm --flow-detail 4 | rg -A 50 'POST'
→ Immediate answer, no re-capture needed
```
