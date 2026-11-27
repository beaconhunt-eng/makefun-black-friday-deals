// Deal Scout: the list with working search and filters, and a page per deal,
// on hash routes. All state lives in the page, so a screenshot script knows
// the page is ready from window.__shotReady.
//
//   #/            the list, with search, filters and sorting
//   #/deal/<id>   one deal, with its cross-store comparison

import { deals } from "./data.js";
import { dealPage, listPage, missingPage } from "./views.js";

const app = document.getElementById("app");

const state = { q: "", category: "all", store: "all", minOff: 0, sort: "best", newLowOnly: false };

function readControls() {
  const form = app.querySelector("#controls");
  if (!form) return;
  state.q = form.q.value;
  state.category = form.category.value;
  state.store = form.store.value;
  state.minOff = Number(form.minOff.value);
  state.sort = form.sort.value;
  state.newLowOnly = form.newLowOnly.checked;
}

function renderList(keepFocus) {
  const active = document.activeElement;
  const focusName = keepFocus && active && active.name ? active.name : null;
  const caret = focusName === "q" && active.selectionStart != null ? active.selectionStart : null;
  app.innerHTML = listPage(state);
  const form = app.querySelector("#controls");
  form.addEventListener("input", () => {
    readControls();
    renderList(true);
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  if (focusName) {
    const next = form.querySelector(`[name="${focusName}"]`);
    if (next) {
      next.focus();
      if (caret != null && next.setSelectionRange) next.setSelectionRange(caret, caret);
    }
  }
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | Deal Scout`;
    app.innerHTML = found ? dealPage(found) : missingPage();
  } else {
    document.title = "Deal Scout — Black Friday 2026";
    renderList(false);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
