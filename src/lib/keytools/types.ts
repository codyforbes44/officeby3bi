import { z } from "zod";

/** `full` is the account owner's reach over their own Mail, Calendar and Drive, deletes included. */
export type Scope = "read" | "send" | "organize" | "full";
export const SCOPES = ["read", "send", "organize", "full"] as const;
/** keyId and keyName are set for real keys; with them every call is counted and recorded. */
export type KeyCtx = { ownerId: string; scopes: Scope[]; keyId?: string; keyName?: string };
export type Tool = {
  name: string;
  description: string;
  /** `any` is open to every valid key, whatever its permissions. */
  scope: Scope | "any";
  schema: z.ZodTypeAny;
  inputSchema: object;
  run: (db: any, c: KeyCtx, a: any) => Promise<unknown>;
};

/** A full key passes every check; a limited key never reaches full-only actions. */
export const allows = (scopes: readonly string[], need: Scope | "any") => need === "any" || scopes.includes("full") || (need !== "full" && scopes.includes(need));

export const uuid = z.string().uuid();
export const ids = z.array(uuid).min(1).max(100);
export const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required, additionalProperties: false });
export const idsProp = { type: "array", items: { type: "string", format: "uuid" }, minItems: 1, maxItems: 100 };
export const permanentProp = { type: "boolean", default: false, description: "false moves to Trash; true deletes forever and cannot be undone" };
