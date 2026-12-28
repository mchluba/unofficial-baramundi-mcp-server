# baramundi MCP Server

> [!IMPORTANT]
> This is an unofficial community project. It is not affiliated with, endorsed
> by, or maintained by baramundi software GmbH.

Built by [Marco Chluba](https://chluba-engineering.ch/ueber-mich/), founder of
[chlubaEngineering](https://chluba-engineering.ch/) in Zurich, Switzerland. chlubaEngineering builds AI
solutions, automation and system integrations for Swiss SMEs. Background and use cases are described in the
[project reference (German)](https://chluba-engineering.ch/referenzen/baramundi-mcp-server/).

## WARNING

By default, this project ignores gateway CA validation (`BARAMUNDI_IGNORE_GATEWAY_CA=true`).
Use this only in controlled environments. Set it to `false` once proper CA trust is configured.
You can also provide `BARAMUNDI_GATEWAY_CA_BASE64` to enable TLS verification using a custom CA.

TypeScript-based MCP server that exposes baramundi bConnect v2 operations as MCP tools with a fixed operation catalog embedded in code.

Transport mode: Streamable HTTP only (stdio removed).

## Features

- Uses a fixed, hardcoded operation catalog in `src/operations.ts`
- Auto-registers one MCP tool per OpenAPI operation, strips the `baramundi_` prefix, and shortens names to max. 60 characters when required
- Uses client certificate authentication for gateway calls (mTLS)
- Write methods are blocked by default (`ALLOW_WRITE_OPERATIONS=false`)

## Requirements

- Docker Desktop or Docker Engine with Docker Compose (recommended)
- Node.js 20+ (only required when running without Docker)
- Access to baramundi Gateway / bConnect v2 endpoint
- Client certificate material for internet access

## Configuration

Copy `.env.example` to `.env` and set at least:

- `BARAMUNDI_SERVER_URL`
- `BARAMUNDI_CLIENT_CERT_BASE64` + `BARAMUNDI_CLIENT_KEY_BASE64`

### Add the client certificate to `.env`

The values in `.env` must be single-line Base64 strings. Do not paste the PEM
text, the `-----BEGIN ...-----` / `-----END ...-----` lines, or line breaks
directly into `.env`.

Encode the complete certificate and private-key files in PowerShell:

```powershell
$certBase64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes("certs\bConnect-internet-client.crt"))
$keyBase64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes("certs\bConnect-internet-client.key"))

"BARAMUNDI_CLIENT_CERT_BASE64=$certBase64"
"BARAMUNDI_CLIENT_KEY_BASE64=$keyBase64"
```

Copy the two output lines into `.env`. They will look like this, without
certificate headers and without quotation marks:

```dotenv
BARAMUNDI_CLIENT_CERT_BASE64=LS0tLS1CRUdJTi...
BARAMUNDI_CLIENT_KEY_BASE64=LS0tLS1CRUdJTi...
```

Alternatively, run `./create-baramundi-client-cert.ps1`; the script generates
the files and prints both ready-to-copy `.env` lines. Keep the private key and
the resulting Base64 value secret.

Optional:

- `MCP_HTTP_HOST`, `MCP_HTTP_PORT`, `MCP_HTTP_PATH`
- `BARAMUNDI_GATEWAY_CA_BASE64` (Base64-encoded CA certificate)
- `BARAMUNDI_IGNORE_GATEWAY_CA=false` (recommended once CA trust is available)
- `ALLOW_WRITE_OPERATIONS=true`
- `REQUEST_TIMEOUT_MS`

## Run with Docker Compose (recommended)

From the project root, create the local environment file:

```powershell
Copy-Item .env.example .env
```

On Linux or macOS, use:

```bash
cp .env.example .env
```

Open `.env` and enter the server URL, client certificate and private key as
described above. Keep `MCP_HTTP_HOST=0.0.0.0` so the service is reachable
through Docker's port mapping.

Build and start the complete stack in the background:

```bash
docker compose up --build -d
```

The MCP endpoint is then available locally at:

`http://localhost:3001/mcp`

From another device, connect using the Docker host's IP address or DNS name:

`http://<docker-host-ip>:3001/mcp`

If `MCP_HTTP_PORT` is changed in `.env`, use that port instead. The provided
Compose stack binds the port to `0.0.0.0`, making it available on every host
network interface. `0.0.0.0` is a listen address and must not be used as the
client URL.

> [!WARNING]
> The MCP server does not provide inbound authentication. Restrict access with
> a firewall, VPN, or authenticated reverse proxy. Do not expose the port
> directly to the public internet.

Useful commands:

```bash
# Follow server logs
docker compose logs -f server

# Show container status
docker compose ps

# Rebuild and restart after code changes
docker compose up --build -d

# Stop and remove the stack
docker compose down
```

The `.env` file is passed to the container at runtime and is excluded from both
Git and the Docker image.

## Run without Docker

```bash
npm install
npm run build
npm run start
```

Default MCP endpoint for local clients:

`http://localhost:3001/mcp`

For development:

```bash
npm run dev
```

## baramundi Gateway setup (from guide)

1. In bMS, enable bConnect module and `Allow calls via Gateway (v2)`.
2. Create a minimal security profile for certificate access.
3. Import the generated client certificate public key (`.cer`) under certificate management.
4. Assign the profile in security management and enable internet access for that certificate.
5. Restart baramundi Server and Gateway.
6. Ensure calling clients trust `bMD Certificate Authority`.

## Safety

This server exposes many API operations. Keep `ALLOW_WRITE_OPERATIONS=false` until you explicitly need write calls.
