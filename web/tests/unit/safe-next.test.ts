import { expect, it } from "vitest";
import { safeNext } from "@/lib/safe-next";

it("keeps paths on this site", () => {
  expect(safeNext("/check")).toBe("/check");
  expect(safeNext("/account/api-keys?page=2#new")).toBe("/account/api-keys?page=2#new");
});

it("refuses anything that could leave the site", () => {
  for (const raw of [undefined, null, "", "check", "https://evil.test", "//evil.test", "/\\evil.test", "/\t/evil.test", "/.//evil.test", "javascript:alert(1)", ["/check"]]) {
    expect(safeNext(raw), String(raw)).toBe("/documents");
  }
});
