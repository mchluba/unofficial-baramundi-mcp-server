# Baramundi MCP Server - Complete Project Guide

## WARNING

This project is currently configured to ignore gateway CA verification by default (`BARAMUNDI_IGNORE_GATEWAY_CA=true`).
This is insecure and should only be used in controlled environments.
Set `BARAMUNDI_IGNORE_GATEWAY_CA=false` after you establish proper CA trust.
Alternative: provide `BARAMUNDI_GATEWAY_CA_BASE64` so the server can verify the gateway using that CA.

## 1. Purpose

This repository contains a Node.js/TypeScript MCP server for baramundi bConnect v2.

Important project decisions:
- The server uses a fixed operation catalog in code (`src/operations.ts`).
- Runtime does not load OpenAPI JSON files from `baramundi_schema`.
- Authentication uses mTLS client certificates.

This design is GitHub-friendly because the runtime does not depend on external schema files.

## 2. Repository Structure

- `create-baramundi-client-cert.ps1`: One-command script that generates client cert/key and prints Base64 env values.
- `certs/`: Generated local certificate artifacts (`.crt`, `.key`). Ignored by git.
- `compose.yaml`: Local Docker Compose stack that loads the root `.env`.
- `Dockerfile`: Multi-stage production image for the MCP server.
- `src/index.ts`: MCP server bootstrap and tool registration.
- `src/operations.ts`: Hardcoded operation catalog used at runtime.
- `src/baramundi-client.ts`: HTTPS client with mTLS support.
- `src/config.ts`: Environment parsing and validation.
- `.env.example`: Minimal required environment template.

## 3. Security Model

### 3.1 Authentication
The server expects:
- `BARAMUNDI_CLIENT_CERT_BASE64`
- `BARAMUNDI_CLIENT_KEY_BASE64`

These values are decoded and used as mTLS client credentials for outbound HTTPS calls.

### 3.2 Secret Handling
Never commit secrets:
- `.env` is ignored by git.
- `certs/` is ignored by git.
- Cert/key files (`.crt`, `.key`, `.pem`, `.pfx`, `.cer`) are ignored by git.

### 3.3 Write Safety
`ALLOW_WRITE_OPERATIONS=false` by default.
This blocks non-GET operations to reduce accidental impact.

## 4. How Certificate Generation Works

Run:

```powershell
.\create-baramundi-client-cert.ps1
```

What the script does:
1. Uses OpenSSL from `C:\Program Files\OpenSSL-Win64\bin\openssl.exe` (or `OPENSSL_PATH` env override).
2. Generates a client certificate and private key.
3. Outputs Base64 values for:
- `BARAMUNDI_CLIENT_CERT_BASE64`
- `BARAMUNDI_CLIENT_KEY_BASE64`
4. Cleans up output folder so only `.crt` and `.key` remain.

## 5. Environment Configuration

Create the root `.env` from `.env.example` and set:

```dotenv
BARAMUNDI_SERVER_URL=https://gateway.example.com/
BARAMUNDI_CLIENT_CERT_BASE64=<base64 cert>
BARAMUNDI_CLIENT_KEY_BASE64=<base64 key>
BARAMUNDI_GATEWAY_CA_BASE64=<base64 ca cert>
BARAMUNDI_IGNORE_GATEWAY_CA=true
ALLOW_WRITE_OPERATIONS=false
REQUEST_TIMEOUT_MS=30000
```

CA behavior:
- If `BARAMUNDI_GATEWAY_CA_BASE64` is set and `BARAMUNDI_IGNORE_GATEWAY_CA` is not set, the server automatically enables verification (`false`).
- If no CA is provided and no flag is set, it defaults to insecure mode (`true`).


Notes:
- `BARAMUNDI_SERVER_URL` is normalized to include `/bconnect` if missing.
- Keep `ALLOW_WRITE_OPERATIONS=false` unless write operations are explicitly required.

## 6. Build and Run

### Docker Compose (recommended)

Run these commands from the repository root:

```powershell
Copy-Item .env.example .env
# Edit .env and enter the required values.
docker compose up --build -d
```

The service is available locally at `http://localhost:3001/mcp` and from other
devices at `http://<docker-host-ip>:3001/mcp`. The Compose stack loads `.env`
at runtime and binds the configured port to `0.0.0.0` on all host network
interfaces. Because the MCP server does not provide inbound authentication,
restrict access with a firewall, VPN, or authenticated reverse proxy. Use
`docker compose logs -f server` to view logs and `docker compose down` to stop
and remove the stack.

### Without Docker

From the repository root:

```bash
npm install
npm run build
npm run start
```

Dev mode:

```bash
npm run dev
```

## 7. MCP Runtime Behavior

At startup, the server:
1. Validates env variables.
2. Loads the fixed operation catalog from `src/operations.ts`.
3. Registers one MCP tool per operation.
4. Enforces write guard for non-GET methods unless enabled.
5. Serves over Streamable HTTP transport for MCP clients.

## 8. Baramundi Gateway Setup Checklist

Use this high-level checklist in baramundi:
1. Enable bConnect and allow gateway calls for v2.
2. Create a minimal security profile for certificate-authenticated access.
3. Import the certificate public key for your client certificate.
4. Assign that certificate to security management and allow internet access.
5. Restart baramundi server/gateway if required by your setup.
6. Ensure the calling device trusts the relevant CA chain.

## 9. GitHub Publishing Checklist

Before publishing:
1. Ensure no secrets are committed (`.env`, certs, keys).
2. Confirm `.gitignore` is present at repository root.
3. Run `npm run build` successfully.
4. Validate startup with non-secret placeholder config if needed.
5. Review commit history for accidental secret exposure.

## 10. Future Maintenance

If APIs change later, update `src/operations.ts` directly (or regenerate internally before commit), then rebuild and test.

The key operational rule stays the same:
- Runtime must stay self-contained and should not rely on `baramundi_schema` directory.
