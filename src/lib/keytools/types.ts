import { z } from "zod";

/** `full` is the account owner's reach over their own Mail, Calendar and Drive, deletes included. */
export type Scope = "read" | "send" | "organize" | "full";
export const SCOPES = ["read", "send", "organize", "full"] as const;
export type KeyCtx = { ownerId: string; scopes: Scope[] };
export type Tool = {
  name: string;
  description: string;
  scope: Scope;
  schema: z.ZodTypeAny;
  inputSchema: object;
  run: (db: any, c: KeyCtx, a: any) => Promise<unknown>;
};

/** A full key passes every check; a limited key never reaches full-only actions. */
export const allows = (scopes: readonly string[], need: Scope) => scopes.includes("full") || (need !== "full" && scopes.includes(need));

export const uuid = z.string().uuid();
export const ids = z.array(uuid).min(1).max(100);
export const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
export const idsProp = { type: "array", items: { type: "string", format: "uuid" }, minItems: 1, maxItems: 100 };
export const permanentProp = { type: "boolean", default: false, description: "false moves to Trash; true deletes forever and cannot be undone" };
