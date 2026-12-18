import "./ledger-hosts.mjs";
import { create } from "react-test-renderer";
import * as analytics from "../utils/analytics";
import { act,createElement as h } from "react";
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

it("reuses partition and report on metadata updates, then recalculates for changed inputs",async()=>{
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT",true);
  const partition=vi.spyOn(analytics,"partition");
  const aggregate=vi.spyOn(analytics,"report");
  const {wallets,data}=ledgerFixtures(100);
  const props={wallets:{...feed,data:wallets},period:"weekly",now:instant};
  let tree;
  const render=(rows,cached=false)=>h(Statistics,{...props,transactions:{...feed,data:rows,cached}});
  try{
    await act(async()=>{tree=create(render(data));});
    await act(async()=>tree.update(render(data,true)));
    expect(JSON.stringify(tree.toJSON())).toContain("Totals may be out of date");
    expect(partition).toHaveBeenCalledOnce();
    expect(aggregate).toHaveBeenCalledOnce();
    await act(async()=>tree.update(render(data.slice(1))));
    expect(partition).toHaveBeenCalledTimes(2);
    expect(aggregate).toHaveBeenCalledTimes(2);
  }finally{
    await act(async()=>tree?.unmount());
    partition.mockRestore();
    aggregate.mockRestore();
    vi.unstubAllGlobals();
  }
});
it("distinguishes cached emptiness from confirmed emptiness and offers reconnection",()=>{
  const stale={...feed,cached:true,data:[]};
  const overview=renderToStaticMarkup(h(Wallets,{wallets:stale,history:stale}));
  expect(overview).not.toContain("Your first wallet");
  expect(overview).toContain("out of date");
  const {wallets,data}=ledgerFixtures(10);
  const detail=renderToStaticMarkup(h(Wallets,{wallets:{...feed,data:wallets},selected:wallets[0],
    history:{...stale,disconnected:true,data}}));
  expect(detail).toContain("Reconnect history");
  const stats=renderToStaticMarkup(h(Statistics,{wallets:stale,transactions:stale,period:"weekly",now:instant}));
  expect(stats).not.toContain("No confirmed activity");
});
