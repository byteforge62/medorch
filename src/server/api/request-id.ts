import { randomUUID } from "crypto";

// Reuse an upstream request id when a proxy sends one, otherwise mint one
export function getRequestId(request: Request){
    return request.headers.get("x-request-id") ?? randomUUID();
}