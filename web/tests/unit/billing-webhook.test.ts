import { createHmac } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

const upsert = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/service", () => ({ createServiceClient: () => ({ from: () => ({ upsert }) }) }));
vi.mock("@/lib/audit", () => ({ recordAuditEvent: vi.fn() }));

async function send() {
  const { POST } = await import("@/app/api/billing/webhook/route");
  const body = JSON.stringify({ event: "order.paid", payload: { order: { entity: { id: "order_1", notes: { userId: "user-1" } } } } });
  const signature = createHmac("sha256", "test-secret").update(body).digest("hex");
  return POST(new Request("https://example.com/api/billing/webhook", { method: "POST", body, headers: { "x-razorpay-signature": signature } }));
}

describe("billing webhook", () => {
  beforeEach(() => vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", "test-secret"));

  it("confirms a saved upgrade", async () => {
    upsert.mockResolvedValue({ error: null });
    expect((await send()).status).toBe(200);
  });

  it("answers 503 when the upgrade can't be saved, so Razorpay retries", async () => {
    upsert.mockResolvedValue({ error: { message: "database unavailable" } });
    expect((await send()).status).toBe(503);
  });
});
