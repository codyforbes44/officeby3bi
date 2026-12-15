import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MiniMap } from "@/components/maps/MiniMap";

describe("Booking location fallback", () => {
  it("keeps external directions available before geocoding or when no place is available", () => {
    const html = renderToStaticMarkup(<MiniMap address="123 Main St & 2nd" page="public-page" type="visit" />);
    expect(html).toContain("Open in Google Maps");
    expect(html).toContain("destination=123%20Main%20St%20%26%202nd");
  });
});
