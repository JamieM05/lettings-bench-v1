import { describe, expect, it } from "vitest";
import { callCostUsd } from "./models.js";

describe("what a call cost", () => {
  const usage = { inputTokens: 1_000, outputTokens: 1_000, cachedInputTokens: 100_000 };
  const wrote = { anthropic: { cacheCreationInputTokens: 10_000 } };

  it("costs Sonnet through Vercel as it costs Sonnet direct, cache and all", () => {
    const direct = callCostUsd("anthropic/claude-sonnet-5.5", usage, wrote);
    expect(direct).toBeCloseTo((1_000 * 2 + 100_000 * 0.1 + 10_000 * 2 * 1.25 + 1_000 * 10) / 1_000_000);
    expect(callCostUsd("vercel/anthropic/claude-sonnet-5.5", usage, wrote)).toBeCloseTo(direct);
  });

  it("takes what Vercel says it charged over the list price", () => {
    expect(callCostUsd("vercel/anthropic/claude-sonnet-5.5", usage, { ...wrote, gateway: { cost: "0.0421" } })).toBe(0.0421);
    expect(callCostUsd("vercel/deepseek/deepseek-v4.1-flash", usage, { gateway: { cost: 0.003 } })).toBe(0.003);
  });

  it("falls back to list price when Vercel names no charge, and never trusts one from elsewhere", () => {
    const list = callCostUsd("vercel/deepseek/deepseek-v4.1-flash", { inputTokens: 10_000, outputTokens: 1_000, cachedInputTokens: 4_000 });
    expect(list).toBeCloseTo((6_000 * 0.3 + 4_000 * 0.007 + 1_000 * 1.2) / 1_000_000);
    expect(callCostUsd("vercel/deepseek/deepseek-v4.1-flash", { inputTokens: 10_000, outputTokens: 1_000, cachedInputTokens: 4_000 }, { gateway: { cost: "0" } })).toBeCloseTo(list);
    expect(callCostUsd("anthropic/claude-sonnet-5.5", usage, { ...wrote, gateway: { cost: "0.000001" } })).toBeGreaterThan(0.01);
  });
});
