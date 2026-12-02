import { randomUUID } from "crypto";

/* Reuse an upstream id when a proxy supplies one; otherwise mint a fresh id
   so every log line for this request can be tied together. */
export function getRequestId(request: Request){
    return request.headers.get("x-request-id") ?? randomUUID();
}