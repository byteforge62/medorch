import { NextResponse } from "next/server";


/* Every route answers with the same envelope, so the browser client can check
   `success` once instead of guessing at each endpoint's shape. */
export function apiSuccess<T>(
    data: T,
    status: number = 200,
) {
    return NextResponse.json(
        {
            success: true,
            data,
        },
        { status },
    );
}



/* requestId is echoed on failures so a user can quote it when reporting a
   problem and the server log can be searched for the same value. */
export function apiError(
    message: string,
    status: number,
    details?: unknown,
    requestId?: string,
) {
    return NextResponse.json({
        success: false,
        message,
        ...(details !== undefined ? { details } : {}),
        ...(requestId !== undefined ? { requestId } : {}),
    },
        { status })
}