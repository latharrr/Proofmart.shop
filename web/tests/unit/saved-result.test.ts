import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it, vi } from "vitest";
import { verifyEnvelope } from "@/lib/api/envelope";
import { runVerify } from "@/lib/api/pipeline";
import { formatBytes, fromEnvelope } from "@/lib/pdf/saved-result";

vi.mock("server-only", () => ({}));

it("reads a saved result back exactly as the check returned it", async () => {
  const pdf = readFileSync(path.join(__dirname, "../../public/sample-statement.pdf"));
  const { document, verification } = await runVerify(pdf, { filename: "sample-statement.pdf", sizeBytes: pdf.length });
  const saved = JSON.parse(JSON.stringify(verifyEnvelope(document, verification)));
  expect(fromEnvelope(saved)).toEqual(JSON.parse(JSON.stringify({ document, verification })));
});

it("says no when the stored result is incomplete", () => {
  expect(fromEnvelope({ document: null } as never)).toBeNull();
});

it("formats file sizes", () => {
  expect([500, 40_000, 2_500_000].map(formatBytes)).toEqual(["500 B", "39 KB", "2.4 MB"]);
});
