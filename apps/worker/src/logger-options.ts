import { LOG_REDACT } from '@jobjam/config/logging';
import type { LoggerOptions } from 'pino';
import type { WorkerConfig } from './config/env.js';

export function workerLogOptions(config: Pick<WorkerConfig, 'LOG_LEVEL'>): LoggerOptions {
  return { level: config.LOG_LEVEL, redact: LOG_REDACT };
}
