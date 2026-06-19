import fs from 'fs';
import path from 'path';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type LogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  worker: string;
  message: string;
  context?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Returns today's date string in YYYY-MM-DD (local time) for log file naming. */
function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Resolves the absolute path to the daily log file. */
function getLogFilePath(date: string): string {
  // process.cwd() == reachvo-app/ when npm run worker is invoked
  const logsDir = path.join(process.cwd(), 'storage', 'logs');
  return path.join(logsDir, `${date}.log`);
}

/** Ensures the storage/logs directory exists (created on first write). */
function ensureLogDirExists(logPath: string): void {
  const dir = path.dirname(logPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ---------------------------------------------------------------------------
// Console colour helpers (strip on non-TTY for clean file output)
// ---------------------------------------------------------------------------

const COLOURS: Record<LogLevel, string> = {
  DEBUG: '\x1b[90m', // grey
  INFO:  '\x1b[36m', // cyan
  WARN:  '\x1b[33m', // yellow
  ERROR: '\x1b[31m', // red
};
const RESET = '\x1b[0m';
const BOLD  = '\x1b[1m';

function colourLevel(level: LogLevel): string {
  if (!process.stdout.isTTY) return level.padEnd(5);
  return `${BOLD}${COLOURS[level]}${level.padEnd(5)}${RESET}`;
}

// ---------------------------------------------------------------------------
// WorkerLogger
// ---------------------------------------------------------------------------

/**
 * Structured, date-rotating file logger for BullMQ workers.
 *
 * Each log entry is written as a single JSON line to:
 *   storage/logs/YYYY-MM-DD.log
 *
 * The file rotates automatically at midnight — a new file is opened whenever
 * the current date changes (checked on every write, so no cron needed).
 *
 * Every entry is also echoed to the console with colour-coded level labels.
 *
 * Usage:
 *   const log = getWorkerLogger('cron-dispatcher');
 *   log.info('Phase A complete', { postsProcessed: 5 });
 *   log.warn('Slow response from Unipile', { durationMs: 4200 });
 *   log.error('Failed to promote candidate', { candidateId, error: err.message });
 */
export class WorkerLogger {
  private readonly workerName: string;

  constructor(workerName: string) {
    this.workerName = workerName;
  }

  // ── Public logging interface ───────────────────────────────────────────────

  debug(message: string, context?: Record<string, unknown>): void {
    this.write('DEBUG', message, context);
  }

  info(message: string, context?: Record<string, unknown>): void {
    this.write('INFO', message, context);
  }

  warn(message: string, context?: Record<string, unknown>): void {
    this.write('WARN', message, context);
  }

  error(message: string, context?: Record<string, unknown>): void {
    this.write('ERROR', message, context);
  }

  // ── Internal write ─────────────────────────────────────────────────────────

  private write(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    const timestamp = new Date().toISOString();
    const today = getTodayDateString();
    const logPath = getLogFilePath(today);

    // Build structured log entry
    const entry: LogEntry = {
      timestamp,
      level,
      worker: this.workerName,
      message,
      ...(context && Object.keys(context).length > 0 ? { context } : {}),
    };

    // ── Write to file (append, UTF-8) ──────────────────────────────────────
    try {
      ensureLogDirExists(logPath);
      fs.appendFileSync(logPath, JSON.stringify(entry) + '\n', 'utf8');
    } catch (fileErr) {
      // Logging must never crash the worker — fall through to console only
      console.error('[WorkerLogger] Failed to write to log file:', fileErr);
    }

    // ── Mirror to console ──────────────────────────────────────────────────
    const prefix = `${timestamp} ${colourLevel(level)} [${this.workerName}]`;
    const contextStr = context ? ' ' + JSON.stringify(context) : '';
    const line = `${prefix} ${message}${contextStr}`;

    if (level === 'ERROR' || level === 'WARN') {
      console.error(line);
    } else {
      console.log(line);
    }
  }
}

// ---------------------------------------------------------------------------
// Factory / registry (returns a singleton per worker name)
// ---------------------------------------------------------------------------

const loggerRegistry = new Map<string, WorkerLogger>();

/**
 * Returns a cached WorkerLogger instance for the given worker name.
 * Calling this multiple times with the same name returns the same instance.
 */
export function getWorkerLogger(workerName: string): WorkerLogger {
  if (!loggerRegistry.has(workerName)) {
    loggerRegistry.set(workerName, new WorkerLogger(workerName));
  }
  return loggerRegistry.get(workerName)!;
}
