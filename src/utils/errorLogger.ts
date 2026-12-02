import { File, Paths } from "expo-file-system";
import axios from "axios";

const LOG_NAME = "digiforce-errors.log";
const MAX_BYTES = 400_000;
const KEEP_BYTES = 200_000;

let writeQueue: Promise<void> = Promise.resolve();
let installed = false;

export function redactSecrets(value: string): string {
  return String(value || "")
    .replace(/bearer\s+[a-z0-9._~+/-]+=*/gi, "Bearer [redacted]")
    .replace(/("(?:password|token|accessToken|refreshToken|authorization)"\s*:\s*")[^"]*/gi, "$1[redacted]")
    .replace(/((?:token|password|access_token)=)[^&\s]+/gi, "$1[redacted]");
}

function errorText(error: unknown): { message: string; stack: string } {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as { message?: string } | undefined;
    const method = String(error.config?.method || "get").toUpperCase();
    const url = String(error.config?.url || error.config?.baseURL || "");
    const message = data?.message || error.message || "Request failed";
    return {
      message: redactSecrets(`${method} ${url} ${status ?? error.code ?? "network"} — ${message}`),
      stack: redactSecrets(error.stack || "")
    };
  }
  if (error instanceof Error) {
    return {
      message: redactSecrets(error.message || "Error"),
      stack: redactSecrets(error.stack || "")
    };
  }
  return { message: redactSecrets(typeof error === "string" ? error : "Unknown error"), stack: "" };
}

function logFile(): File {
  return new File(Paths.document, LOG_NAME);
}

async function appendLine(line: string): Promise<void> {
  const file = logFile();
  if (!file.exists) {
    file.create({ intermediates: true });
  }
  const info = file.info();
  const size = typeof info.size === "number" ? info.size : 0;
  if (size > MAX_BYTES) {
    const current = await file.text();
    const trimmed = current.slice(Math.max(0, current.length - KEEP_BYTES));
    const cut = trimmed.indexOf("\n");
    file.write(cut >= 0 ? trimmed.slice(cut + 1) : trimmed);
  }
  file.write(`${line}\n`, { append: true });
}

export function logError(error: unknown, context?: Record<string, unknown>): void {
  const { message, stack } = errorText(error);
  const extra = context
    ? redactSecrets(
        Object.entries(context)
          .filter(([, value]) => value != null && value !== "")
          .map(([key, value]) => `${key}=${typeof value === "string" ? value : JSON.stringify(value)}`)
          .join(" ")
      )
    : "";
  const line = `[${new Date().toISOString()}] ${message}${extra ? ` | ${extra}` : ""}${stack ? `\n${stack}` : ""}`;
  if (__DEV__) {
    // Do not print Axios stacks: LogBox treats them as a red ERROR overlay on axios.js.
    const summary = `[DigiForce] ${message}${extra ? ` | ${extra}` : ""}`;
    const expectedClientError =
      axios.isAxiosError(error) &&
      error.response != null &&
      Number(error.response.status) < 500;
    if (expectedClientError) {
      console.warn(summary);
    } else {
      console.error(summary);
    }
  }
  writeQueue = writeQueue
    .then(() => appendLine(line))
    .catch(() => undefined);
}

export function logApiError(error: unknown): void {
  if (axios.isAxiosError(error) && error.code === "ERR_CANCELED") return;
  logError(error, { source: "api" });
}

/** Capture uncaught JS errors into digiforce-errors.log. Safe to call once at startup. */
export function installErrorLogger(): void {
  if (installed) return;
  installed = true;

  const utils = (
    global as typeof globalThis & {
      ErrorUtils?: {
        getGlobalHandler?: () => (error: unknown, isFatal?: boolean) => void;
        setGlobalHandler?: (handler: (error: unknown, isFatal?: boolean) => void) => void;
      };
    }
  ).ErrorUtils;

  const previous = utils?.getGlobalHandler?.();
  utils?.setGlobalHandler?.((error, isFatal) => {
    logError(error, { source: "uncaught", fatal: Boolean(isFatal) });
    previous?.(error, isFatal);
  });
}

export function errorLogFileName(): string {
  return LOG_NAME;
}
