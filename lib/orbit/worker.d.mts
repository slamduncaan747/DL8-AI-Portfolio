declare const worker: { fetch(req: Request, env: Record<string, string | undefined>): Promise<Response> };
export default worker;
