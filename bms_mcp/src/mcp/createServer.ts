import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import type { AppContext } from "../appContext.js";
import { controlJobInstance, renderControlJobInstanceResult } from "../search/controlJobInstance.js";
import {
  findDevicesByVariable,
  renderDevicesByVariableResult
} from "../search/findDevicesByVariable.js";
import {
  findDevicesWithUpdateProblems,
  renderDevicesWithUpdateProblemsResult
} from "../search/findDevicesWithUpdateProblems.js";
import { findInstalledWindowsSoftware, renderFindInstalledWindowsSoftwareResult } from "../search/findInstalledWindowsSoftware.js";
import { findJobDefinitions, renderJobDefinitionsResult } from "../search/findJobDefinitions.js";
import {
  findJobDefinitionsByFolder,
  renderJobDefinitionsByFolderResult
} from "../search/findJobDefinitionsByFolder.js";
import { findWindowsDevices } from "../search/findWindowsDevices.js";
import {
  findWindowsDevicesWithMissingUpdates,
  renderWindowsDevicesWithMissingUpdatesResult
} from "../search/findWindowsDevicesWithMissingUpdates.js";
import {
  getWindowsDeviceDetails,
  renderWindowsDeviceDetailsResult
} from "../search/getWindowsDeviceDetails.js";
import {
  getWindowsDeviceInstalledSoftware,
  renderWindowsDeviceInstalledSoftwareResult
} from "../search/getWindowsDeviceInstalledSoftware.js";
import {
  getWindowsDeviceVariables,
  renderWindowsDeviceVariablesResult
} from "../search/getWindowsDeviceVariables.js";
import {
  getWindowsDeviceJobs,
  renderWindowsDeviceJobsResult
} from "../search/getWindowsDeviceJobs.js";
import {
  getJobInstancesForJobDefinition,
  renderJobInstancesForJobDefinitionResult
} from "../search/getJobInstancesForJobDefinition.js";
import {
  listInstalledWindowsSoftwareCatalog,
  renderInstalledWindowsSoftwareCatalogResult
} from "../search/listInstalledWindowsSoftwareCatalog.js";
import {
  renderStartWindowsJobDefinitionOnDevicesResult,
  startWindowsJobDefinitionOnDevices
} from "../search/startWindowsJobDefinitionOnDevices.js";

export function createMcpServer(context: AppContext): McpServer {
  const server = new McpServer({
    name: "baramundi-mcp-server",
    version: "0.1.0"
  });

  server.registerTool(
    "find_windows_devices",
    {
      title: "Find Windows Devices",
      description:
        "INPUT query -> OUTPUT unique Windows host names. Find Windows devices by registered user, last logged-on user, host name, or display name. Pass only the actual search value or fragment, not the full natural-language question. Use this when you need the devices for a person or when searching for a laptop, PC, client, or computer by name.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe(
            "INPUT query -> OUTPUT unique Windows host names. Pass only the search value or fragment, not the full user question. Examples: Alex Example, LAPTOP-001, Alex, Finance Laptop."
          )
      }
    },
    async ({ query }) => {
      context.logger.info("tool.find_windows_devices.started", {
        query
      });

      const result = await findWindowsDevices(query, context.baramundiClient);

      context.logger.info("tool.find_windows_devices.completed", {
        query,
        hostnames: result.hostnames
      });

      return {
        content: [
          {
            type: "text",
            text: renderResultText(result.query, result.hostnames)
          }
        ]
      };
    }
  );

  server.registerTool(
    "get_windows_device_details",
    {
      title: "Get Windows Device Details",
      description:
        "INPUT hostNameOrDisplayName -> OUTPUT one or more Windows device detail dossiers without software and jobs. Use only a host name, display name, or fragment. The output contains Overview, Hardware, Network, Variables, and Windows Update for each matching Windows device.",
      inputSchema: {
        hostNameOrDisplayName: z
          .string()
          .min(1)
          .describe(
            "INPUT hostNameOrDisplayName -> OUTPUT Windows device detail dossier blocks without software and jobs. Pass only the host name, display name, or fragment. Do not pass the full natural-language question. Examples: LAPTOP-001, Finance Laptop, CLIENT-42."
          )
      }
    },
    async ({ hostNameOrDisplayName }) => {
      context.logger.info("tool.get_windows_device_details.started", {
        hostNameOrDisplayName
      });

      const result = await getWindowsDeviceDetails(
        hostNameOrDisplayName,
        context.baramundiClient,
        context.logger
      );

      context.logger.info("tool.get_windows_device_details.completed", {
        hostNameOrDisplayName,
        matchCount: result.devices.length,
        hostnames: result.devices.map((device) => device.matchedEndpoint.hostName).filter(Boolean)
      });

      return {
        content: [
          {
            type: "text",
            text: renderWindowsDeviceDetailsResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "get_windows_device_installed_software",
    {
      title: "Get Windows Device Installed Software",
      description:
        "INPUT hostNameOrDisplayName -> OUTPUT installed software lists for one or more matching Windows devices. Use this when you specifically need software inventory without the rest of the device details.",
      inputSchema: {
        hostNameOrDisplayName: z
          .string()
          .min(1)
          .describe(
            "INPUT hostNameOrDisplayName -> OUTPUT installed software lists for matching Windows devices. Pass only the host name, display name, or fragment. Examples: LAPTOP-001, Finance Laptop, CLIENT-42."
          )
      }
    },
    async ({ hostNameOrDisplayName }) => {
      context.logger.info("tool.get_windows_device_installed_software.started", {
        hostNameOrDisplayName
      });

      const result = await getWindowsDeviceInstalledSoftware(
        hostNameOrDisplayName,
        context.baramundiClient,
        context.logger
      );

      context.logger.info("tool.get_windows_device_installed_software.completed", {
        hostNameOrDisplayName,
        matchCount: result.devices.length,
        hostnames: result.devices.map((device) => device.endpoint.hostName).filter(Boolean)
      });

      return {
        content: [
          {
            type: "text",
            text: renderWindowsDeviceInstalledSoftwareResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "get_windows_device_variables",
    {
      title: "Get Windows Device Variables",
      description:
        "INPUT hostNameOrDisplayName -> OUTPUT variable lists for one or more matching Windows devices. Use this when you specifically need device variables without the rest of the device details.",
      inputSchema: {
        hostNameOrDisplayName: z
          .string()
          .min(1)
          .describe(
            "INPUT hostNameOrDisplayName -> OUTPUT variable lists for matching Windows devices. Pass only the host name, display name, or fragment. Examples: LAPTOP-001, Finance Laptop, CLIENT-42."
          )
      }
    },
    async ({ hostNameOrDisplayName }) => {
      context.logger.info("tool.get_windows_device_variables.started", {
        hostNameOrDisplayName
      });

      const result = await getWindowsDeviceVariables(
        hostNameOrDisplayName,
        context.baramundiClient,
        context.logger
      );

      context.logger.info("tool.get_windows_device_variables.completed", {
        hostNameOrDisplayName,
        matchCount: result.devices.length,
        hostnames: result.devices.map((device) => device.endpoint.hostName).filter(Boolean)
      });

      return {
        content: [
          {
            type: "text",
            text: renderWindowsDeviceVariablesResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "get_windows_device_jobs",
    {
      title: "Get Windows Device Jobs",
      description:
        "INPUT hostNameOrDisplayName -> OUTPUT job instance lists for one or more matching Windows devices. Use this when you specifically need job assignments and execution states without the rest of the device details.",
      inputSchema: {
        hostNameOrDisplayName: z
          .string()
          .min(1)
          .describe(
            "INPUT hostNameOrDisplayName -> OUTPUT job instance lists for matching Windows devices. Pass only the host name, display name, or fragment. Examples: LAPTOP-001, Finance Laptop, CLIENT-42."
          )
      }
    },
    async ({ hostNameOrDisplayName }) => {
      context.logger.info("tool.get_windows_device_jobs.started", {
        hostNameOrDisplayName
      });

      const result = await getWindowsDeviceJobs(
        hostNameOrDisplayName,
        context.baramundiClient,
        context.logger
      );

      context.logger.info("tool.get_windows_device_jobs.completed", {
        hostNameOrDisplayName,
        matchCount: result.devices.length,
        hostnames: result.devices.map((device) => device.endpoint.hostName).filter(Boolean)
      });

      return {
        content: [
          {
            type: "text",
            text: renderWindowsDeviceJobsResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_windows_devices_with_missing_updates",
    {
      title: "Find Windows Devices With Missing Updates",
      description:
        "INPUT none -> OUTPUT Windows devices with missing updates. Returns devices where missing critical, security, or other update counts are greater than zero.",
      inputSchema: {}
    },
    async () => {
      context.logger.info("tool.find_windows_devices_with_missing_updates.started");

      const result = await findWindowsDevicesWithMissingUpdates(context.baramundiClient);

      context.logger.info("tool.find_windows_devices_with_missing_updates.completed", {
        matchCount: result.devices.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderWindowsDevicesWithMissingUpdatesResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_devices_with_update_problems",
    {
      title: "Find Devices With Update Problems",
      description:
        "INPUT optional logicalGroup -> OUTPUT Windows devices with missing updates, blocked updates, deferred updates, or problematic update states. Use this for update-compliance and update-health questions.",
      inputSchema: {
        logicalGroup: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Optional. INPUT logicalGroup -> OUTPUT Windows devices with update problems in that exact logical group. Pass the exact logical group name or exact logical group ID."
          )
      }
    },
    async ({ logicalGroup }) => {
      context.logger.info("tool.find_devices_with_update_problems.started", {
        logicalGroup
      });

      const result = await findDevicesWithUpdateProblems(logicalGroup, context.baramundiClient);

      context.logger.info("tool.find_devices_with_update_problems.completed", {
        logicalGroup,
        matchCount: result.devices.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderDevicesWithUpdateProblemsResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_devices_by_variable",
    {
      title: "Find Devices By Variable",
      description:
        "INPUT variableName and optional value -> OUTPUT matching Windows devices where that endpoint variable is set. Use this when searching devices by custom variable assignments.",
      inputSchema: {
        variableName: z
          .string()
          .min(1)
          .describe(
            "INPUT variableName -> OUTPUT matching Windows devices where that exact endpoint variable name is set. Pass the exact variable name only. Examples: CostCenter, MaintenanceWindow, DeploymentRing."
          ),
        value: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Optional. INPUT value -> OUTPUT matching Windows devices narrowed to that exact variable value. Matching is case-insensitive after trimming."
          )
      }
    },
    async ({ variableName, value }) => {
      context.logger.info("tool.find_devices_by_variable.started", {
        variableName,
        value
      });

      const result = await findDevicesByVariable(variableName, value, context.baramundiClient);

      context.logger.info("tool.find_devices_by_variable.completed", {
        variableName,
        value,
        matchCount: result.groups.reduce((count, group) => count + group.matches.length, 0)
      });

      return {
        content: [
          {
            type: "text",
            text: renderDevicesByVariableResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_job_definitions",
    {
      title: "Find Job Definitions",
      description:
        "INPUT query and optional folderQuery -> OUTPUT matching job definitions. Use this when searching jobs by name, display name, category, description, comment, or folder.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe(
            "INPUT query -> OUTPUT matching job definitions. Pass only the job search term. Examples: Patch Tuesday, Inventory Scan, Adobe Reader."
          ),
        folderQuery: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Optional folder filter. OUTPUT remains matching job definitions narrowed by folder name or folder path. Examples: Clients, Software/Patching."
          )
      }
    },
    async ({ query, folderQuery }) => {
      context.logger.info("tool.find_job_definitions.started", {
        query,
        folderQuery
      });

      const result = await findJobDefinitions(query, folderQuery, context.baramundiClient);

      context.logger.info("tool.find_job_definitions.completed", {
        query,
        folderQuery,
        matchCount: result.jobDefinitions.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderJobDefinitionsResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_job_definitions_by_folder",
    {
      title: "Find Job Definitions By Folder",
      description:
        "INPUT folderQuery -> OUTPUT all job definitions in that folder and its subfolders. Use this when you already know the job folder and want the complete job list below it.",
      inputSchema: {
        folderQuery: z
          .string()
          .min(1)
          .describe(
            "INPUT folderQuery -> OUTPUT all job definitions in that exact folder and its subfolders. Pass the exact folder name or the exact full folder path. Examples: Patching, Software/Production/Patching."
          )
      }
    },
    async ({ folderQuery }) => {
      context.logger.info("tool.find_job_definitions_by_folder.started", {
        folderQuery
      });

      const result = await findJobDefinitionsByFolder(folderQuery, context.baramundiClient);

      context.logger.info("tool.find_job_definitions_by_folder.completed", {
        folderQuery,
        matchCount: result.jobDefinitions.length,
        resolvedFolderPath: result.resolvedFolderPath
      });

      return {
        content: [
          {
            type: "text",
            text: renderJobDefinitionsByFolderResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "get_job_instances_for_job_definition",
    {
      title: "Get Job Instances For Job Definition",
      description:
        "INPUT jobDefinitionId -> OUTPUT job instances for that job definition. Use this after selecting a concrete job definition.",
      inputSchema: {
        jobDefinitionId: z
          .string()
          .min(1)
          .describe(
            "INPUT jobDefinitionId -> OUTPUT job instances for that job definition. Pass an exact job definition ID."
          )
      }
    },
    async ({ jobDefinitionId }) => {
      context.logger.info("tool.get_job_instances_for_job_definition.started", {
        jobDefinitionId
      });

      const result = await getJobInstancesForJobDefinition(jobDefinitionId, context.baramundiClient);

      context.logger.info("tool.get_job_instances_for_job_definition.completed", {
        jobDefinitionId,
        matchCount: result.jobInstances.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderJobInstancesForJobDefinitionResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "start_windows_job_definition_on_devices",
    {
      title: "Start Windows Job Definition On Devices",
      description:
        "INPUT jobDefinitionId and exact hostNames -> OUTPUT start results per device. This assigns a job definition to the exact Windows devices and starts it, reusing an existing assignment when configured.",
      inputSchema: {
        jobDefinitionId: z
          .string()
          .min(1)
          .describe(
            "INPUT jobDefinitionId -> OUTPUT start results per device. Pass an exact job definition ID."
          ),
        hostNames: z
          .array(z.string().min(1))
          .min(1)
          .describe(
            "INPUT hostNames -> OUTPUT start results per device. Pass exact Windows host names or exact display names only. Do not pass fragments."
          ),
        startIfAlreadyAssigned: z
          .boolean()
          .optional()
          .describe(
            "Optional. OUTPUT remains start results per device. Default is true, which starts an already assigned existing job instance."
          )
      }
    },
    async ({ jobDefinitionId, hostNames, startIfAlreadyAssigned }) => {
      context.logger.info("tool.start_windows_job_definition_on_devices.started", {
        jobDefinitionId,
        hostNames,
        startIfAlreadyAssigned
      });

      const result = await startWindowsJobDefinitionOnDevices(
        jobDefinitionId,
        hostNames,
        startIfAlreadyAssigned ?? true,
        context.baramundiClient,
        context.logger
      );

      context.logger.info("tool.start_windows_job_definition_on_devices.completed", {
        jobDefinitionId,
        hostNames,
        results: result.results.map((item) => ({
          hostName: item.hostName,
          status: item.status,
          jobInstanceId: item.jobInstance?.id
        }))
      });

      return {
        content: [
          {
            type: "text",
            text: renderStartWindowsJobDefinitionOnDevicesResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "control_job_instance",
    {
      title: "Control Job Instance",
      description:
        "INPUT jobInstanceId and action -> OUTPUT refreshed job instance state. Use this to start, stop, or resume an existing job instance.",
      inputSchema: {
        jobInstanceId: z
          .string()
          .min(1)
          .describe(
            "INPUT jobInstanceId -> OUTPUT refreshed job instance state. Pass an exact job instance ID."
          ),
        action: z
          .enum(["start", "stop", "resume"])
          .describe(
            "INPUT action -> OUTPUT refreshed job instance state. Allowed values: start, stop, resume."
          )
      }
    },
    async ({ jobInstanceId, action }) => {
      context.logger.info("tool.control_job_instance.started", {
        jobInstanceId,
        action
      });

      const result = await controlJobInstance(jobInstanceId, action, context.baramundiClient);

      context.logger.info("tool.control_job_instance.completed", {
        jobInstanceId,
        action,
        state: result.jobInstance.state
      });

      return {
        content: [
          {
            type: "text",
            text: renderControlJobInstanceResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "list_installed_windows_software_catalog",
    {
      title: "List Installed Windows Software Catalog",
      description:
        "INPUT none -> OUTPUT aggregated installed Windows software catalog across the environment. Use this for broad software inventory questions.",
      inputSchema: {}
    },
    async () => {
      context.logger.info("tool.list_installed_windows_software_catalog.started");

      const result = await listInstalledWindowsSoftwareCatalog(context.baramundiClient);

      context.logger.info("tool.list_installed_windows_software_catalog.completed", {
        matchCount: result.softwareCatalog.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderInstalledWindowsSoftwareCatalogResult(result)
          }
        ]
      };
    }
  );

  server.registerTool(
    "find_installed_windows_software",
    {
      title: "Find Installed Windows Software",
      description:
        "INPUT query -> OUTPUT matching installed software groups with device counts and host names. Use this when searching for a specific software product in the environment.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe(
            "INPUT query -> OUTPUT matching installed software groups with device counts and host names. Pass only the software search term. Examples: Microsoft 365, Adobe Reader, Firefox."
          )
      }
    },
    async ({ query }) => {
      context.logger.info("tool.find_installed_windows_software.started", {
        query
      });

      const result = await findInstalledWindowsSoftware(query, context.baramundiClient);

      context.logger.info("tool.find_installed_windows_software.completed", {
        query,
        matchCount: result.softwareGroups.length
      });

      return {
        content: [
          {
            type: "text",
            text: renderFindInstalledWindowsSoftwareResult(result)
          }
        ]
      };
    }
  );

  return server;
}

function renderResultText(query: string, hostnames: string[]): string {
  if (hostnames.length === 0) {
    return `No Windows devices found for "${query}".`;
  }

  return [`Windows devices for "${query}":`, ...hostnames.map((hostName) => `- ${hostName}`)].join(
    "\n"
  );
}
