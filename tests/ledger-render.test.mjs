import "./ledger-hosts.mjs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { Statistics } from "../components/statistics";
import { Wallets } from "../components/wallets";
import { ledgerFixtures, instant } from "../dev/ledger-fixtures";

const feed = { loading: false, error: null, retry: vi.fn() };
it.each([0, 10, 100, 1000])("renders accessible wallet and chart headers for %i rows", count => {
  const { wallets, data } = ledgerFixtures(count);
  const props = { wallets: { ...feed, data: wallets }, transactions: { ...feed, data },
    history: { ...feed, data }, period: "weekly", now: instant };
  const start = performance.now();
  const overview = renderToStaticMarkup(h(Wallets, props));
  const stats = renderToStaticMarkup(h(Statistics, props));
  console.info("Mock wallet + statistics render", count, (performance.now() - start).toFixed(2), "ms");
  expect(overview).toContain("Hide balances");
  expect(overview).toContain("Currency unconfirmed");
  expect(overview).toContain("view history");
  expect(stats).toContain("UTC");
  if (count) {
    expect(stats).toContain("Spending by category");
    expect(stats).toMatch(/aria-label="[^"]+income INR [^"]+, expenses INR /);
    expect(stats).toContain("Net cash flow");
  } else expect(stats).toContain("No confirmed activity");
});

it("keeps loading, empty, retry and unconfirmed history states distinct", () => {
  const { wallets, data } = ledgerFixtures(10);
  const props = { wallets: { ...feed, data: wallets }, history: { ...feed, data } };
  const view = extra => renderToStaticMarkup(h(Wallets, { ...props, ...extra }));
  expect(view({ selected: wallets[3] })).toContain("Currency unconfirmed");
  expect(view({ wallets: { ...feed, data: [], loading: true } })).toContain("Loading wallets");
  expect(view({ wallets: { ...feed, data: [], error: "offline" } })).toContain("Try again");
  expect(view({ wallets: { ...feed, data: [] } })).toContain("Your first wallet");
});
