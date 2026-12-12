import { describe, expect, it, vi } from "vitest";
const { select, eq, single } = vi.hoisted(() => ({ select: vi.fn(), eq: vi.fn(), single: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select }) } }));
import { QueryClient } from "@tanstack/react-query";
import { emailBodyOptions, MAIL_LIST_COLUMNS } from "@/lib/mail-data";

describe("Mail body loading", () => {
  it("keeps large bodies out of list projections while retaining searchable snippets", () => {
    const fields = MAIL_LIST_COLUMNS.split(",");
    expect(fields).not.toContain("*");
    expect(fields).not.toContain("html");
    expect(fields).not.toContain("text_body");
    expect(fields).toEqual(expect.arrayContaining(["id", "snippet", "subject", "from_address", "to_addresses", "alias_id"]));
  });
  it("fetches and caches only the selected message body, including draft text", async () => {
    select.mockReturnValue({ eq }); eq.mockReturnValue({ single });
    const body = { html: "<p>Full message</p>", text_body: "Full draft text" };
    single.mockResolvedValue({ data: body, error: null });
    const client = new QueryClient();
    expect(await client.fetchQuery(emailBodyOptions("chosen-message"))).toEqual(body);
    expect(await client.fetchQuery(emailBodyOptions("chosen-message"))).toEqual(body);
    expect(select).toHaveBeenCalledWith("html,text_body");
    expect(eq).toHaveBeenCalledWith("id", "chosen-message");
    expect(single).toHaveBeenCalledTimes(1);
    client.clear();
  });
  it("does not turn a failed body request into an empty draft", async () => {
    select.mockReturnValue({ eq }); eq.mockReturnValue({ single });
    single.mockResolvedValue({ data: null, error: new Error("Body unavailable") });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    await expect(client.fetchQuery(emailBodyOptions("failed-message"))).rejects.toThrow("Body unavailable");
    expect(client.getQueryData(["emails", "body", "failed-message"])).toBeUndefined();
    client.clear();
  });
});