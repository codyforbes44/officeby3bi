import { describe, expect, it, vi } from "vitest";
import { folderName, folderPatch, folderPath } from "@/lib/mail-folders";
vi.mock("@/lib/send.server", () => ({ sendAsOwner: vi.fn() }));
import { handleRpc, TOOLS } from "@/lib/mcp.server";

const billing = "11111111-1111-4111-8111-111111111111";
const priority = "22222222-2222-4222-8222-222222222222";
describe("Mail subfolders", () => {
  it("represents Inbox > Billing", () => expect(folderPath(billing, [{ id: billing, name: "Billing", parent_id: null, parent_system: "inbox" }])).toBe("Inbox / Billing"));
  it("represents Inbox > High Priority", () => expect(folderPath(priority, [{ id: priority, name: "High Priority", parent_id: null, parent_system: "inbox" }])).toBe("Inbox / High Priority"));
  it("represents folders nested under custom folders", () => expect(folderPath(priority, [{ id: billing, name: "Billing", parent_id: null, parent_system: "inbox" }, { id: priority, name: "Invoices", parent_id: billing, parent_system: null }])).toBe("Inbox / Billing / Invoices"));
  it("files mail into a custom folder without changing the system enum", () => expect(folderPatch(billing)).toEqual({ folder: "inbox", custom_folder_id: billing }));
  it("clears custom filing when restoring to Inbox", () => expect(folderPatch("inbox")).toEqual({ folder: "inbox", custom_folder_id: null }));
  it("rejects empty folder names", () => expect(folderName.safeParse("  ").success).toBe(false));
  it("exposes folder reads with read scope", async () => {
    const result = await handleRpc({}, { ownerId: billing, scopes: ["read"] }, { jsonrpc: "2.0", id: 1, method: "tools/list" });
    expect(JSON.stringify(result)).toContain('"name":"list_folders"');
    expect(JSON.stringify(result)).not.toContain('"name":"create_folder"');
  });
  it("blocks folder creation without organize scope", async () => {
    const db = { from: vi.fn() };
    const result = await handleRpc(db, { ownerId: billing, scopes: ["read"] }, { jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "create_folder", arguments: { name: "Billing", parent: "inbox" } } });
    expect(JSON.stringify(result)).toContain('"isError":true'); expect(db.from).not.toHaveBeenCalled();
  });
  it("accepts custom destination IDs in organize tools", () => expect(TOOLS.find((t) => t.name === "move_emails")?.schema.safeParse({ ids: [priority], folder: billing }).success).toBe(true));
});