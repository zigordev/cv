import { type Logger, logProcessCrashes, logStarted } from '@zigordev/otel';
import { webFlags } from './flags.ts';
import { getLogger } from './logger.ts';

function loggerOrStop(): Logger {
  try {
    return getLogger();
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    return process.exit(1);
  }
}

async function flagsOrStop(logger: Logger): Promise<void> {
  try {
    await webFlags();
  } catch (error) {
    logger.error({ event: 'service.start_failed', error });
    process.exit(1);
  }
}

export async function start(): Promise<void> {
  const logger = loggerOrStop();
  logProcessCrashes(logger);
  await flagsOrStop(logger);
  logStarted(logger);
}
