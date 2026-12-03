import { NextResponse } from "next/server";


// One response envelope, so the client checks success once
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



// Failures echo requestId so a report can be matched to the server log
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