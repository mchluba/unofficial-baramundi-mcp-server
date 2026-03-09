import type { AppConfig } from "./config.js";
import { BaramundiClient } from "./baramundi/client.js";
import type { Logger } from "./logger.js";

export interface AppContext {
  config: AppConfig;
  logger: Logger;
  baramundiClient: BaramundiClient;
}

export function createAppContext(config: AppConfig, logger: Logger): AppContext {
  return {
    config,
    logger,
    baramundiClient: new BaramundiClient(
      {
        activeDirectoryBaseUrl: config.activeDirectoryBaseUrl,
        endpointsBaseUrl: config.endpointsBaseUrl,
        variablesBaseUrl: config.variablesBaseUrl,
        jobsBaseUrl: config.jobsBaseUrl,
        softwareBaseUrl: config.softwareBaseUrl,
        updateManagementBaseUrl: config.updateManagementBaseUrl,
        clientCertPem: config.clientCertPem,
        clientKeyPem: config.clientKeyPem,
        gatewayCaPem: config.gatewayCaPem,
        ignoreGatewayCa: config.ignoreGatewayCa,
        allowWriteOperations: config.allowWriteOperations,
        requestTimeoutMs: config.requestTimeoutMs
      },
      logger
    )
  };
}
