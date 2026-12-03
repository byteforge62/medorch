import { randomUUID } from "crypto";

// Printable ids only: a caller-supplied value reaches every log line and the response
const ACCEPTED_REQUEST_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{7,127}$/;

// Reuse an upstream request id when a proxy sends a usable one, otherwise mint one
export function getRequestId(request: Request) {
  const supplied = request.headers.get("x-request-id")?.trim();

  if (supplied && ACCEPTED_REQUEST_ID.test(supplied)) {
    return supplied;
  }

  return randomUUID();
}
