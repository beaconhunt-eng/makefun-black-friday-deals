// HTML for each page, built from the deal data. Every value is escaped before
// it goes into the page. Verdict badges carry their evidence in plain words.

import { CHECKED_LABEL, categories, deals, stores } from "./data.js";

export const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const usd = (n) => `$${Number(n).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
export const save = (d) => Math.round((d.was - d.price) * 100) / 100;
export const checkedLabel = (iso) =>
  new Date(iso).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }) + " UTC";

const verdictClass = (v) =>
  v === "NEW LOW" ? "new-low" : v === "STRONG DEAL" ? "strong" : v === "GOOD DEAL" ? "good" : "routine";

export function dealCard(d) {
  const pct = percentOff(d);
  const compare =
    d.also.length > 0
      ? `<p class="compare">Also at ${d.also.map((a) => `<strong>${escape(a.store)} ${usd(a.price)}</strong>`).join(" · ")}</p>`
      : "";
  return `<article class="card">
  <div class="card-top"><span class="store">${escape(d.store)}</span><span class="cat">${escape(d.category)}</span></div>
  <h3><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h3>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">−${pct}%</span></p>
  <p class="deal-meta"><span class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</span> <span class="save">Save ${usd(save(d))}</span></p>
  ${compare}
  <p class="why">${escape(d.why)}</p>
  <p class="source">Checked ${checkedLabel(d.checked)} · read in ${escape(d.source)}</p>
  <p><a class="cta" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a></p>
</article>`;
}

export function sortDeals(list, sort) {
  const rank = { "NEW LOW": 0, "STRONG DEAL": 1, "GOOD DEAL": 2, "ROUTINE SALE": 3 };
  const copy = [...list];
  if (sort === "saving") copy.sort((a, b) => save(b) - save(a));
  else if (sort === "price") copy.sort((a, b) => a.price - b.price);
  else if (sort === "discount") copy.sort((a, b) => percentOff(b) - percentOff(a));
  else copy.sort((a, b) => rank[a.verdict] - rank[b.verdict] || percentOff(b) - percentOff(a));
  return copy;
}

function dealMatchesQuery(deal, query) {
  const searchable = [deal.title, deal.store, deal.category, deal.why].join(" ").toLowerCase();
  return searchable.includes(query);
}

export function filterDeals(state) {
  const q = state.q.trim().toLowerCase();
  return deals.filter((d) => {
    if (q && !dealMatchesQuery(d, q)) return false;
    if (state.category !== "all" && d.category !== state.category) return false;
    if (state.store !== "all" && d.store !== state.store) return false;
    if (state.minOff > 0 && percentOff(d) < state.minOff) return false;
    if (state.newLowOnly && d.verdict !== "NEW LOW") return false;
    return true;
  });
}

function option(value, current, label) {
  return `<option value="${escape(value)}"${value === current ? " selected" : ""}>${escape(label)}</option>`;
}

export function controls(state) {
  return `<form class="controls" id="controls">
  <label>Search <input type="search" name="q" value="${escape(state.q)}" placeholder="TV, AirPods, Dyson…"></label>
  <label>Category <select name="category">
    ${option("all", state.category, "All categories")}
    ${categories.map((c) => option(c, state.category, c)).join("")}
  </select></label>
  <label>Store <select name="store">
    ${option("all", state.store, "All stores")}
    ${stores.map((s) => option(s, state.store, s)).join("")}
  </select></label>
  <label>Discount <select name="minOff">
    ${option("0", String(state.minOff), "Any discount")}
    ${option("25", String(state.minOff), "25% off or more")}
    ${option("40", String(state.minOff), "40% off or more")}
    ${option("50", String(state.minOff), "50% off or more")}
  </select></label>
  <label>Sort by <select name="sort">
    ${option("best", state.sort, "Best deal first")}
    ${option("saving", state.sort, "Biggest saving $")}
    ${option("price", state.sort, "Lowest price")}
    ${option("discount", state.sort, "Highest % off")}
  </select></label>
  <label class="check"><input type="checkbox" name="newLowOnly"${state.newLowOnly ? " checked" : ""}> New lows only</label>
</form>`;
}

export function topPickBanner() {
  const pick = [...deals].sort((a, b) => percentOff(b) - percentOff(a) || save(b) - save(a))[0];
  return `<aside class="toppick">
  <div class="toppick-text">
  <p class="toppick-title"><span class="toppick-label">Best deal on the board · ${escape(pick.verdict)}</span> <a href="#/deal/${encodeURIComponent(pick.id)}">${escape(pick.title)}</a> — <strong>${usd(pick.price)}</strong> <s>${usd(pick.was)}</s> <span class="off">−${percentOff(pick)}%</span> · save ${usd(save(pick))} at ${escape(pick.store)}</p>
  </div>
  <p class="toppick-cta"><a class="cta" href="${escape(pick.url)}" target="_blank" rel="noopener">View at ${escape(pick.store)} ↗</a></p>
</aside>`;
}

export function listPage(state) {
  const shown = sortDeals(filterDeals(state), state.sort);
  const avg = Math.round(deals.reduce((s, d) => s + percentOff(d), 0) / deals.length);
  const biggest = Math.max(...deals.map((d) => save(d)));
  const strong = deals.filter((d) => d.verdict === "STRONG DEAL" || d.verdict === "NEW LOW").length;
  const newLows = deals.filter((d) => d.verdict === "NEW LOW").length;
  const cards = shown.length > 0 ? shown.map(dealCard).join("") : `<p class="empty">No deal matches those filters. Try clearing the search or lowering the discount.</p>`;
  return `<section class="hero">
  <h1>Black Friday deals, checked by hand</h1>
  <p class="lede">${deals.length} real deals from ${stores.length} stores, each price read on ${CHECKED_LABEL}.</p>
  ${topPickBanner()}
</section>
${controls(state)}
<p class="count">${shown.length} of ${deals.length} deals shown · sorted best deal first</p>
<div class="grid">${cards}</div>
<ul class="stats">
    <li><strong>${deals.length}</strong> deals</li>
    <li><strong>${stores.length}</strong> stores</li>
    <li><strong>${newLows}</strong> new all-time lows</li>
    <li><strong>${avg}%</strong> average discount</li>
    <li><strong>${strong}</strong> strong deals or new lows</li>
    <li><strong>${usd(biggest)}</strong> biggest single saving</li>
  </ul>
<section class="method">
  <h2>How these deals were checked</h2>
  <p>Every price on this board was read again on 28 November 2026 (evening, UTC) in the deals source named on the deal, which names the store selling it; 24 deals from six new stores — Kohl's, Costco, Home Depot, Lowe's, Newegg and B&H — were added tonight, and any deal whose price could not be confirmed today was removed. The discount is worked out from the two prices shown, so it always adds up. A verdict of NEW LOW means a source called the price an all-time low; STRONG DEAL means 40% off or more; GOOD DEAL 25–39% off; ROUTINE SALE under 25% — a small cut, listed honestly instead of dressed up. Prices change fast on Black Friday and stock runs out, so check the price at the store before you buy.</p>
</section>`;
}

export function dealPage(d) {
  const pct = percentOff(d);
  const compareRows =
    d.also.length > 0
      ? `<h2>Same product, other stores</h2>
<table class="compare-table">
<thead><tr><th>Store</th><th>Price</th><th>Against this deal</th></tr></thead>
<tbody>
<tr><td>${escape(d.store)}</td><td><strong>${usd(d.price)}</strong></td><td>This deal</td></tr>
${d.also.map((a) => `<tr><td>${escape(a.store)}</td><td>${usd(a.price)}</td><td>${a.price > d.price ? `${usd(Math.round((a.price - d.price) * 100) / 100)} more` : a.price < d.price ? `${usd(Math.round((d.price - a.price) * 100) / 100)} less` : "Same price"}</td></tr>`).join("")}
</tbody></table>`
      : `<p>No other store price was found for this product, so there is nothing to compare it with.</p>`;
  return `<p><a href="#/">&larr; All deals</a></p>
<h1>${escape(d.title)}</h1>
<p class="verdict ${verdictClass(d.verdict)}">${escape(d.verdict)}</p>
<p class="why">${escape(d.why)}</p>
<dl class="facts">
  <dt>Store</dt><dd>${escape(d.store)}</dd>
  <dt>Category</dt><dd>${escape(d.category)}</dd>
  <dt>Sale price</dt><dd><strong>${usd(d.price)}</strong></dd>
  <dt>Usual price</dt><dd><s>${usd(d.was)}</s></dd>
  <dt>Discount</dt><dd>${pct}% off, saving ${usd(save(d))}</dd>
  <dt>Checked</dt><dd>${checkedLabel(d.checked)}</dd>
  <dt>Read in</dt><dd>${escape(d.source)}</dd>
</dl>
<p><a class="cta big" href="${escape(d.url)}" target="_blank" rel="noopener">View at ${escape(d.store)} ↗</a></p>
${compareRows}
<p class="note">The discount is ${usd(d.was)} − ${usd(d.price)} = ${usd(save(d))} off, which is ${pct}%. Prices were read again on 28 November 2026 and can change or sell out; check the price at the store before you buy.</p>`;
}

export function missingPage() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
