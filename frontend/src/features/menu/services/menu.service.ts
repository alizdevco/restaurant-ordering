import { z } from "zod";
import { getMenuResponseSchema } from "../schemas/menu.schema";
const apiErrorBodySchema = z.object({ code: z.string().min(1) });
export class ApiError extends Error {
  constructor(
    public readonly status: number | null,
    public readonly code: string,
    options?: ErrorOptions,
  ) {
    super(code, options);
    this.name = "ApiError";
  }
}
export async function getMenu() {
  const baseUrl = process.env.API_BASE_URL;
  if (!baseUrl) {
    throw new Error("API_BASE_URL is missing");
  }
  const url = new URL("/menu", baseUrl);
  let response: Response;
  try {
    response = await fetch(url, { cache: "no-store" });
  } catch (cause) {
    throw new ApiError(null, "NETWORK_ERROR", { cause });
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    const parsedError = apiErrorBodySchema.safeParse(body);
    const code = parsedError.success ? parsedError.data.code : "HTTP_ERROR";
    throw new ApiError(response.status, code);
  }
  const data: unknown = await response.json();
  return getMenuResponseSchema.parse(data);
}
