/** Shown on the webhooks page and in the developer guide. */
export const CHECK_SIGNATURE = `import { createHmac, timingSafeEqual } from "node:crypto";

// rawBody: the bytes as they arrived, before any JSON parsing.
function isFromProofMart(rawBody, signature) {
  const expected = "sha256=" + createHmac("sha256", process.env.PROOFMART_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature ?? "");
  return a.length === b.length && timingSafeEqual(a, b);
}`;
