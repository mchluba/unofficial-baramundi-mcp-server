# Unofficial baramundi MCP Server

This repository contains an unofficial MCP server for baramundi.
It is a focused integration layer for LLM-driven workflows around endpoints, jobs, updates, and software inventory.

This project is unofficial. It is not affiliated with, endorsed by, or maintained by baramundi.
I am not part of baramundi and have no official relationship with the company. I am simply a customer and a fan.

## Technical Overview

- Runtime: Node.js
- Language: TypeScript
- Transport: Streamable HTTP
- Protocol: Model Context Protocol (MCP)
- Authentication: mTLS via environment variables
- Configuration: `.env`
- Startup behavior: the server performs real baramundi read checks before accepting requests
- Design: use-case oriented MCP tools instead of a raw API mirror

## Configuration

Required environment variables:

- `BARAMUNDI_SERVER_URL`
- `BARAMUNDI_CLIENT_CERT_BASE64`
- `BARAMUNDI_CLIENT_KEY_BASE64`

Optional environment variables:

- `BARAMUNDI_IGNORE_GATEWAY_CA`
- `BARAMUNDI_GATEWAY_CA_BASE64`
- `ALLOW_WRITE_OPERATIONS`
- `MCP_HTTP_HOST`
- `MCP_HTTP_PORT`
- `MCP_HTTP_PATH`

Write tools are blocked unless `ALLOW_WRITE_OPERATIONS=true`.

## Available MCP Tools

- `find_windows_devices`
  - Input: search value or fragment
  - Output: unique Windows host names

- `get_windows_device_details`
  - Input: `HOSTNAME/DISPLAYNAME` or fragment
  - Output: matching Windows devices with overview, hardware, network, variables, and Windows Update status

- `get_windows_device_installed_software`
  - Input: `HOSTNAME/DISPLAYNAME` or fragment
  - Output: installed software for matching Windows devices

- `get_windows_device_variables`
  - Input: `HOSTNAME/DISPLAYNAME` or fragment
  - Output: variables for matching Windows devices

- `get_windows_device_jobs`
  - Input: `HOSTNAME/DISPLAYNAME` or fragment
  - Output: job instances for matching Windows devices

- `find_windows_devices_with_missing_updates`
  - Input: none
  - Output: Windows devices with missing critical, security, or other updates

- `find_devices_with_update_problems`
  - Input: optional exact logical group name or logical group ID
  - Output: Windows devices with missing, blocked, deferred, or otherwise problematic update states

- `find_devices_by_variable`
  - Input: exact `variableName`, optional exact `value`
  - Output: devices where that endpoint variable is set

- `find_job_definitions`
  - Input: `query`, optional `folderQuery`
  - Output: matching job definitions with folder context

- `find_job_definitions_by_folder`
  - Input: exact folder name or exact full folder path
  - Output: all job definitions in that folder and its subfolders

- `get_job_instances_for_job_definition`
  - Input: `jobDefinitionId`
  - Output: job instances for the selected job definition

- `start_windows_job_definition_on_devices`
  - Input: `jobDefinitionId`, exact `hostNames[]`, optional `startIfAlreadyAssigned`
  - Output: per-device job assignment/start result

- `control_job_instance`
  - Input: `jobInstanceId`, `action`
  - Output: refreshed job instance state after `start`, `stop`, or `resume`

- `list_installed_windows_software_catalog`
  - Input: none
  - Output: aggregated Windows software catalog grouped by vendor and name

- `find_installed_windows_software`
  - Input: `query`
  - Output: matching software groups with device counts, host names, and seen versions

## Notes

- Secrets, customer URLs, certificates, and keys must stay in environment variables and must not be committed.
- New functionality should be added as focused MCP tools.
