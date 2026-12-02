type JsonBodyResult =
    | { success: true; data: unknown }
    | { success: false };

export async function readJsonBody(
    request: Pick<Request, "json">,
): Promise<JsonBodyResult> {
    try {
        return {
            success: true,
            data: await request.json(),
        };
    } catch (error) {
        if (error instanceof SyntaxError || error instanceof TypeError) {
            return { success: false };
        }

        throw error;
    }
}
