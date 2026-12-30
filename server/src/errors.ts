/**
 * An error the API reports to the client as `{ error: { code, message, details? } }` with this HTTP status.
 * `code` is stable and meant for programs; `message` is written for people and may change.
 */
export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;
  /** For a 405: the methods the path accepts, sent as the Allow header. */
  allow?: string;
  constructor(status: number, code: string, message: string, details?: unknown, allow?: string) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
    this.allow = allow;
  }
}
