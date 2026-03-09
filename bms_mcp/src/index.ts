import "dotenv/config";

import { createAppContext } from "./appContext.js";
import { loadConfig } from "./config.js";
import { createLogger } from "./logger.js";
import { startHttpServer } from "./mcp/httpServer.js";

const logger = createLogger("baramundi-mcp");

await main();

async function main(): Promise<void> {
  try {
    const config = loadConfig(process.env);
    const context = createAppContext(config, logger);

    logger.info("baramundi.startup_check.started");
    await context.baramundiClient.verifyStartupAccess();
    logger.info("baramundi.startup_check.completed");

    const server = await startHttpServer(context);

    const shutdown = (signal: NodeJS.Signals): void => {
      logger.info("process.shutdown", {
        signal
      });

      server.close((error) => {
        if (error) {
          logger.error("process.shutdown.failed", {
            error
          });
          process.exitCode = 1;
          return;
        }

        process.exitCode = 0;
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    logger.error("process.startup.failed", {
      error
    });
    process.exitCode = 1;
  }
}
