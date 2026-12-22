import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { listingChecks } from "../scripts/mcpize-verify.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const FIX = (name) => readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8");

// Plans as the live Market Pulse service reports them (pulse_account), pinned here so
// this test runs offline against recorded MCPize fixtures.
const PLANS = {
  pro: { tier: "pro", name: "Pro", pricePerMonthUsd: 49 },
  max: { tier: "max", name: "Max", pricePerMonthUsd: 149 },
  operator: { tier: "operator", name: "Operator", pricePerMonthUsd: 299 },
};

test("mcpize-verify listingChecks pass against recorded fixtures for every tier", () => {
  const cases = [
    { tier: "pro", file: "mcpize-pro.html" },
    { tier: "max", file: "mcpize-max.html" },
    { tier: "operator", file: "mcpize-operator.html" },
  ];
  for (const { tier, file } of cases) {
    const checks = listingChecks(FIX(file), PLANS[tier]);
    const failing = checks.filter((c) => !c.ok);
    assert.equal(failing.length, 0, `${tier} listing check failures: ${JSON.stringify(failing.map((c) => c.name))}`);
    assert.ok(checks.some((c) => /the plan costs/.test(c.name) && c.ok), `${tier} must carry a passing price check`);
  }
});

test("listingChecks fails on a stale page whose price diverges from the service (red without the fix)", () => {
  // A fixture where the only plan price does not match the service's price for that tier.
  const wrong = { tier: "max", name: "Max", pricePerMonthUsd: 999 };
  const checks = listingChecks(FIX("mcpize-max.html"), wrong);
  const priceCheck = checks.find((c) => /the plan costs/.test(c.name));
  assert.ok(priceCheck && !priceCheck.ok, "a page whose price does not match the service must fail the price check");
});
