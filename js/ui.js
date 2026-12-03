import { PRODUCTS, parkSpan } from "./catalog.js";
import { orderLots } from "./dispatch.js";
import { readCardCollapse, resolveCardCollapsed } from "./card-collapse.js";
import { t, applyStaticI18n, LANG_LABEL } from "./i18n.js";
import { fillTermText, findTerms } from "./terms.js";
import { labelMachineCodes, toolLabel, toolTypeName } from "./tool-label.js";
import { buildKpiFromSession } from "./kpi.js";
import { BEATS, STEPS } from "./mes.js";
import { MODULES, PORTS, STAGES, STATIONS, TOOLS, moduleById, recipeById, stageById } from "./route.js";
import { afterActionFigures, buildAfterAction, scenariosForProduct } from "./scenario.js";


export function bindUI() {
  return {
    lotId: document.getElementById("lot-id"),
    lotProduct: document.getElementById("lot-product"),
    lotStatus: document.getElementById("lot-status"),
    lotStep: document.getElementById("lot-step"),
    lotTool: document.getElementById("lot-tool"),
    lotCarrier: document.getElementById("lot-carrier"),
    lotRecipe: document.getElementById("lot-recipe"),
    lotParams: document.getElementById("lot-params"),
    lotSites: document.getElementById("lot-sites"),
    lotYield: document.getElementById("lot-yield"),
    lotMorph: document.getElementById("lot-morph"),
    genealogy: document.getElementById("genealogy"),
    beats: document.getElementById("beat-row"),
    stageRail: document.getElementById("stage-flow"),
    radio: document.getElementById("radio-dock"),
    toolDock: document.getElementById("tool-dock"),
    toolName: document.getElementById("tool-name"),
    toolGroup: document.getElementById("tool-group"),
    toolRecipe: document.getElementById("tool-recipe"),
    toolParams: document.getElementById("tool-params"),
    toolLot: document.getElementById("tool-lot"),
    toolState: document.getElementById("tool-state"),
    toolCarrier: document.getElementById("tool-carrier"),
    toolMorph: document.getElementById("tool-morph"),
    toolHold: document.getElementById("tool-hold"),
    toolContract: document.getElementById("tool-contract"),
    holdLayer: document.getElementById("hold-layer"),
    holdKicker: document.getElementById("hold-kicker"),
    holdTitle: document.getElementById("hold-title"),
    holdSym: document.getElementById("hold-sym"),
    holdActions: document.getElementById("hold-actions"),
    startLayer: document.getElementById("start-layer"),
    catalogList: document.getElementById("catalog-list"),
    catalogBrief: document.getElementById("catalog-brief"),
    runLayer: document.getElementById("run-layer"),
    doneLayer: document.getElementById("done-layer"),
    doneSummary: document.getElementById("done-summary"),
    toast: document.getElementById("toast"),
    btnAdvance: document.getElementById("btn-advance"),
    btnPrev: document.getElementById("btn-prev"),
    btnAuto: document.getElementById("btn-auto"),
    btnReplay: document.getElementById("btn-replay"),
    btnLang: document.getElementById("btn-lang"),
  };
}

export function renderAll(lang, session, els) {
  applyStaticI18n(lang);
  document.documentElement.lang = lang === "en" ? "en" : lang === "zh-CN" ? "zh-Hans" : "zh-Hant";
  els.btnLang.textContent = LANG_LABEL[lang];
  paintProduct(lang, session);
  paintVoice(lang, session);
  paintLotFrame(!session);
  renderLegend(lang, session);
  if (!session) {
    paintNext(lang, null, null);
    paintLegendCollapse(lang);
    return;
  }
  const snap = session.snapshot();
  renderLot(lang, session, snap, els);
  renderBeats(lang, snap, els);
  renderStages(lang, snap, els, session.flow);
  renderHold(lang, session, els);
  const waiting = snap.runChoice == null;
  const terminal = snap.status === "DONE" || snap.status === "SCRAP";
  els.btnAdvance.textContent = t(lang, snap.mode === "beat" ? "btnAdvanceBeat" : "btnAdvance");
  els.btnAuto.setAttribute("aria-pressed", String(!!snap.auto));
  els.btnAuto.textContent = t(lang, snap.auto ? "autoOn" : "autoOff");
  els.btnAuto.disabled = waiting || terminal;
  els.btnPrev.disabled = waiting || snap.mode !== "beat" || snap.busy || !!snap.hold || terminal;
  els.btnAdvance.disabled = waiting || terminal || !!snap.hold || !!snap.busy;
  const assist = document.getElementById("btn-clear-assist-lot");
  if (assist) {
    const eq = snap.eq?.[snap.step.tool];
    assist.hidden = eq !== "ASSIST";
  }
  renderDispatch(lang, session);
  paintLegendCollapse(lang);
}

export function paintLegendCollapse(lang, preset, width, storage) {
  const el = typeof document !== "undefined" ? document.getElementById("park-legend") : null;
  const btn = typeof document !== "undefined" ? document.getElementById("btn-legend-collapse") : null;
  if (!el || !btn) return false;
  const hud = preset || document.body?.dataset?.hud || "overview";
  const viewWidth = Number.isFinite(width) ? width : (typeof window !== "undefined" ? window.innerWidth : 1200);
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);
  const saved = readCardCollapse(store);
  const collapsed = resolveCardCollapsed(
    Object.prototype.hasOwnProperty.call(saved, "legend") ? saved.legend : null,
    "legend",
    hud,
    viewWidth,
  );
  el.classList.toggle("is-collapsed", collapsed);
  btn.setAttribute("aria-expanded", String(!collapsed));
  btn.textContent = t(lang, collapsed ? "legendExpand" : "legendCollapse");
  return collapsed;
}

function setBlock(id, on) {
  const el = document.getElementById(id);
  if (el) el.hidden = !on;
}

function paintLotFrame(empty) {
  setBlock("lot-empty", empty);
  setBlock("lot-body", !empty);
}

function paintVoice(lang, session) {
  const on = session?.voice ? session.voice.enabled !== false : true;
  const text = labelMachineCodes(session?.voice?.caption || "", lang);
  document.querySelectorAll("[data-voice-toggle]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(on));
    const label = t(lang, on ? "voiceOn" : "voiceOff");
    if (btn.textContent !== label) btn.textContent = label;
  });
  paintTerms(document.getElementById("lot-narration"), text, lang, "term-note");
  const ops = document.getElementById("ops-narration");
  if (ops && ops.textContent !== text) ops.textContent = text;
  setBlock("lot-narration-block", text.trim().length > 0);
}

function paintTerms(el, text, lang, noteId) {
  if (!el) return;
  const value = text || "";
  const key = `${lang}\u0000${value}`;
  const hits = findTerms(value, lang).length;
  const have = el.querySelectorAll(".term-help").length;
  if (el.dataset.termKey === key && have === hits) return;
  const changed = el.dataset.termKey !== key;
  el.dataset.termKey = key;
  fillTermText(el, value, lang);
  if (!noteId) return;
  const note = document.getElementById(noteId);
  if (!note) return;
  if (changed) {
    note.hidden = true;
    note.textContent = "";
    note.dataset.term = "";
    return;
  }
  const open = note.dataset.term;
  if (!open || note.hidden) return;
  const btn = el.querySelector(`.term-help[data-term="${open}"]`);
  if (btn) btn.setAttribute("aria-expanded", "true");
}

export function lotTrackLine(lang, session, selectedLotId, companions) {
  if (!session?.lot) return "";
  const mate = selectedLotId && selectedLotId !== session.lot.id && Array.isArray(companions)
    ? companions.find((lot) => lot.id === selectedLotId)
    : null;
  if (mate?.tool) return t(lang, "trackMate", { id: mate.id, tool: toolLabel(mate.tool, lang) });
  const step = typeof session.step === "function" ? session.step() : null;
  if (!step?.tool) return t(lang, "trackNone");
  const park = String(step.module || "").toUpperCase();
  return t(lang, "trackHere", { id: session.lot.id, tool: toolLabel(step.tool, lang), park });
}

function paintProduct(lang, session) {
  const hdr = document.getElementById("hdr-product");
  if (!hdr) return;
  hdr.textContent = session ? t(lang, session.product.nameKey) : t(lang, "hdrNoLot");
}

function productFacts(lang, product) {
  return [
    t(lang, "factModules", { n: product.modules }),
    t(lang, "factStages", { n: product.stages }),
    t(lang, "factSteps", { n: product.steps }),
    t(lang, "factParks", { parks: parkSpan(product.parks) }),
  ];
}

export function renderCatalog(lang, { selectedId = null, scenario = "first" } = {}) {
  const list = document.getElementById("catalog-list");
  const brief = document.getElementById("catalog-brief");
  if (!list) return;
  if (brief) brief.hidden = true;
  const options = document.getElementById("start-options");
  if (options) options.hidden = false;
  const start = document.getElementById("btn-start");
  if (start) start.disabled = !selectedId;
  list.replaceChildren();
  for (const product of PRODUCTS) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "catalog-card";
    card.dataset.product = product.id;
    card.setAttribute("aria-pressed", String(product.id === selectedId));
    const name = document.createElement("strong");
    name.textContent = t(lang, product.nameKey);
    const blurb = document.createElement("span");
    blurb.textContent = t(lang, product.blurbKey);
    const facts = document.createElement("span");
    facts.className = "catalog-facts";
    for (const fact of productFacts(lang, product)) {
      const chip = document.createElement("em");
      chip.textContent = fact;
      facts.append(chip);
    }
    card.append(name, blurb, facts);
    list.append(card);
  }
  const product = PRODUCTS.find((item) => item.id === selectedId) || PRODUCTS[0];
  renderScenarioChoices(lang, product, scenario);
}

export function renderLot(lang, session, snap, els) {
  const { lot, step, status, stepIndex } = snap;
  els.lotId.textContent = lot.id;
  els.lotProduct.textContent = t(lang, session.product.nameKey);
  els.lotStatus.textContent = status;
  els.lotStatus.className = `badge badge-${status}`;
  const stage = stageById(step.stage);
  const mod = moduleById(step.module);
  const langIndex = lang === "en" ? 2 : lang === "zh-CN" ? 1 : 0;
  const stageName = stage ? stage.name[langIndex] : "";
  const modName = mod ? mod.name[langIndex] : "";
  els.lotStep.textContent = `${modName} · ${step.code} ${stageName} · ${stepIndex + 1}/${session.flow.length} ${t(lang, "step_" + step.id)}`;
  const eq = snap.eq?.[step.tool];
  const toolLine = toolLabel(step.tool, lang);
  els.lotTool.textContent = eq ? `${toolLine} · ${t(lang, "eq_" + eq)}` : toolLine;
  if (els.lotYield) {
    const test = lot.tests?.[lot.tests.length - 1];
    els.lotYield.textContent = test
      ? t(lang, "yieldLine", { y: test.yieldPct, bins: test.bins, grade: test.grade })
      : t(lang, "yieldPending");
  }
  els.lotRecipe.textContent = step.recipe;
  if (els.lotParams) fillParams(lang, step.recipe, els.lotParams, session.product.recipes);
  setBlock("lot-params-block", !!(els.lotParams && els.lotParams.childElementCount));
  els.lotSites.textContent = t(lang, "sitesLine", {
    good: lot.goodSites,
    total: lot.totalSites,
    scrap: lot.scrap,
  });
  els.lotCarrier.textContent = t(lang, "carrier_" + session.carrierStation().id);
  if (els.lotMorph && !els.lotMorph.dataset.live) {
    els.lotMorph.textContent = t(lang, "morph_" + snap.morph);
  }

  els.genealogy.innerHTML = "";
  for (const row of session.genealogy()) {
    const li = document.createElement("li");
    const k = document.createElement("span");
    k.className = "g-k";
    k.textContent = t(lang, row.key);
    const v = document.createElement("span");
    v.className = "g-v";
    const value = typeof row.value === "string" && (row.value === "gen_pending" || row.value.startsWith("gen_"))
      ? t(lang, row.value)
      : row.value;
    v.textContent = value;
    li.append(k, v);
    els.genealogy.append(li);
  }
  setBlock("lot-genealogy-block", els.genealogy.childElementCount > 0);
  paintNext(lang, session, snap);
}

/**
 * One next step for the open lot. The lot ticket and the walk chip
 * both read this. It does not open a second ticket.
 */
export function nextAction(snap, extra = {}) {
  if (!snap) return { key: "nextOpen", tone: "idle" };
  if (snap.status === "DONE" || snap.status === "SCRAP" || snap.outcome === "scrap") {
    return { key: "nextReview", tone: "done" };
  }
  const hold = snap.hold;
  if (hold && hold.phase === "disposition") return { key: "nextDisposition", tone: "hold" };
  if (hold && hold.waiting) return { key: "nextMaterial", tone: "hold" };
  if (hold) return { key: "nextHold", tone: "hold" };
  const tool = snap.step?.tool;
  const eq = tool && snap.eq ? snap.eq[tool] : null;
  if (eq === "ASSIST") return { key: "nextAssist", tone: "act" };
  if (eq === "DOWN" || eq === "PM" || eq === "QUAL") return { key: "nextBlocked", tone: "down", vars: { tool } };
  if (snap.facility?.mode === "PAUSE") return { key: "nextCranePaused", tone: "crane" };
  if (extra.awaitingTransport || snap.awaitingTransport) return { key: "nextCrane", tone: "crane" };
  if (snap.voiceHold) return { key: "nextListen", tone: "run" };
  if (snap.busy) return { key: "nextBusy", tone: "run" };
  if (snap.runChoice == null) return { key: "nextChoose", tone: "idle" };
  if (snap.auto) return { key: "nextAuto", tone: "run" };
  return { key: "nextAdvance", tone: "act" };
}

function paintNext(lang, session, snap) {
  const action = nextAction(snap, { awaitingTransport: !!session?.awaitingTransport });
  const vars = { ...(action.vars || {}) };
  if (vars.tool) vars.tool = toolLabel(vars.tool, lang);
  const text = t(lang, action.key, vars);
  for (const id of ["lot-next-action", "walk-next-action"]) {
    const el = document.getElementById(id);
    if (el && el.textContent !== text) el.textContent = text;
  }
  const box = document.getElementById("lot-next");
  if (box) {
    box.classList.toggle("is-hold", action.tone === "hold");
    box.classList.toggle("is-down", action.tone === "down");
  }
  const chip = document.getElementById("walk-chip");
  if (chip) chip.classList.toggle("is-hold", action.tone === "hold" || action.tone === "down");
}

/** Shared-tool census for the five parks. Counts come from the floor, not a feed. */
export function parkToolCounts() {
  const counts = {};
  for (const mod of MODULES) counts[mod.id] = 0;
  for (const tool of TOOLS) {
    if (counts[tool.bay] != null) counts[tool.bay] += 1;
  }
  return counts;
}

/** Five columns and every stage on the line. Off-route stages stay visible. */
export function stageMapColumns(flow = STEPS) {
  const onRoute = new Set(flow.map((step) => step.stage));
  const known = new Set(STAGES.map((stage) => stage.id));
  return MODULES.map((mod) => ({
    id: mod.id,
    onRoute: flow.some((step) => step.module === mod.id),
    stages: mod.stages.filter((id) => known.has(id)).map((id) => ({ id, onRoute: onRoute.has(id) })),
  }));
}

export function renderLegend(lang, session) {
  const list = document.getElementById("legend-parks");
  const crane = document.getElementById("legend-crane");
  if (!list || !crane) return;
  const counts = parkToolCounts();
  const langIndex = lang === "en" ? 2 : lang === "zh-CN" ? 1 : 0;
  const parks = new Set((session?.product?.parks || []).map((id) => String(id).toLowerCase()));
  list.replaceChildren();
  for (const mod of MODULES) {
    const li = document.createElement("li");
    li.className = "legend-park";
    const off = session && parks.size > 0 && !parks.has(mod.id);
    if (off) li.classList.add("is-off-route");
    const id = document.createElement("span");
    id.className = "legend-id";
    id.textContent = mod.id.toUpperCase();
    const name = document.createElement("span");
    name.className = "legend-name";
    name.textContent = mod.name[langIndex];
    const count = document.createElement("span");
    count.className = "legend-count";
    count.textContent = t(lang, "legendTools", { n: counts[mod.id] || 0 });
    li.append(id, name, count);
    if (off) {
      const skip = document.createElement("span");
      skip.className = "legend-skip";
      skip.textContent = t(lang, "legendSkip");
      li.append(skip);
    }
    list.append(li);
  }
  if (!session) {
    crane.textContent = t(lang, "legendCraneIdle");
    return;
  }
  const mode = session.facility?.mode || "AUTO";
  const modeKey = mode === "MANUAL" ? "modeManual" : mode === "PAUSE" ? "modePause" : "modeAuto";
  crane.textContent = t(lang, "legendCrane", { mode: t(lang, modeKey) });
}

export function renderBeats(lang, snap, els) {
  const wrap = document.createElement("div");
  wrap.className = "beats";
  BEATS.forEach((b, i) => {
    const s = document.createElement("span");
    s.className = "beat";
    if (snap.status === "DONE" || i < snap.beatIndex) s.classList.add("is-done");
    if (snap.status !== "DONE" && i === snap.beatIndex) s.classList.add("is-current");
    s.textContent = t(lang, "beat_" + b);
    wrap.append(s);
  });
  els.beats.replaceChildren(wrap);
}

function paramLabel(lang, param) {
  const key = "p_" + param.id;
  const label = t(lang, key);
  return label === key ? param.name : label;
}

export function fillParams(lang, recipeId, el, recipes) {
  el.replaceChildren();
  const recipe = (recipes && recipes[recipeId]) || recipeById(recipeId);
  if (!recipe) return;
  for (const param of recipe.params) {
    const row = document.createElement("span");
    row.className = "param";
    const unit = param.unit ? ` ${param.unit}` : "";
    row.textContent = `${paramLabel(lang, param)}  ${param.value}${unit}`;
    el.append(row);
  }
}

let flowPin = null;
let flowPinStep = null;

export function renderStages(lang, snap, els, flow = STEPS) {
  const current = flow[Math.min(snap.stepIndex, flow.length - 1)];
  if (!current) return;
  if (flowPinStep !== current.id) {
    flowPin = null;
    flowPinStep = current.id;
  }
  const moduleId = flowPin?.module || current.module;
  const stageId = flowPin?.module === current.module || !flowPin ? (flowPin?.stage || current.stage) : (
    flow.find((step) => step.module === moduleId)?.stage
  );
  const rail = document.getElementById("stage-rail");
  if (rail) rail.setAttribute("aria-label", t(lang, "mapLabel"));
  const langIndex = lang === "en" ? 2 : lang === "zh-CN" ? 1 : 0;
  els.stageRail.innerHTML = "";
  const map = document.createElement("div");
  map.className = "flow-map";
  for (const column of stageMapColumns(flow)) {
    const mod = moduleById(column.id);
    const col = document.createElement("section");
    col.className = "flow-col";
    if (!column.onRoute) col.classList.add("is-off-route");
    const head = document.createElement("button");
    head.type = "button";
    head.className = "flow-mod";
    if (column.id === moduleId) head.classList.add("is-current");
    const done = flow.filter((step) => step.module === column.id && (flow.indexOf(step) < snap.stepIndex || snap.status === "DONE")).length;
    const total = flow.filter((step) => step.module === column.id).length;
    const name = mod ? t(lang, "bay_" + column.id) : column.id;
    head.textContent = total ? `${name} ${done}/${total}` : name;
    head.addEventListener("click", (event) => {
      event.stopPropagation();
      const first = flow.find((step) => step.module === column.id);
      if (!first) return;
      flowPin = { module: column.id, stage: first.stage };
      renderStages(lang, snap, els, flow);
    });
    col.append(head);
    for (const item of column.stages) {
      const stage = stageById(item.id);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "flow-stage";
      if (!item.onRoute) btn.classList.add("is-off-route");
      if (item.id === stageId && item.onRoute) btn.classList.add("is-current");
      const stageSteps = flow.filter((step) => step.stage === item.id);
      const stageDone = stageSteps.length > 0 && stageSteps.every((step) => flow.indexOf(step) < snap.stepIndex || snap.status === "DONE");
      if (stageDone) btn.classList.add("is-done");
      if (snap.status === "HOLD" && current.stage === item.id) {
        btn.classList.add("is-hold");
        btn.classList.remove("is-current");
      }
      const stageName = stage ? stage.name[langIndex] : item.id;
      btn.textContent = `${stage?.code || ""} ${stageName}`;
      btn.addEventListener("click", (event) => {
        event.stopPropagation();
        if (!item.onRoute) return;
        flowPin = { module: column.id, stage: item.id };
        renderStages(lang, snap, els, flow);
      });
      col.append(btn);
    }
    map.append(col);
  }
  els.stageRail.append(map);
  const steps = document.createElement("div");
  steps.className = "flow-steps";
  let focus = null;
  flow.forEach((step, index) => {
    if (step.stage !== stageId) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "stage-chip";
    btn.dataset.station = step.id;
    btn.replaceChildren();
    btn.append(`${step.code} ${t(lang, "step_" + step.id)}`);
    const toolTag = document.createElement("span");
    toolTag.className = "stage-tool";
    toolTag.textContent = toolLabel(step.tool, lang);
    btn.append(toolTag);
    if (index === snap.stepIndex && snap.status !== "DONE") {
      btn.classList.add("is-current");
      focus = btn;
    } else if (index < snap.stepIndex || snap.status === "DONE") btn.classList.add("is-done");
    if (snap.status === "HOLD" && index === snap.stepIndex) {
      btn.classList.add("is-hold");
      btn.classList.remove("is-current");
      focus = btn;
    }
    steps.append(btn);
  });
  els.stageRail.append(steps);
  focus?.scrollIntoView({ block: "nearest", inline: "center" });
}

const DISP_RANK = { rework: 0, scrap: 1, release: 2 };

export function renderHold(lang, session, els) {
  const hold = session.hold;
  const phase = document.getElementById("hold-phase");
  if (!hold || hold.waiting) {
    els.holdLayer.hidden = true;
    return;
  }
  els.holdLayer.hidden = false;
  const kicker = labelMachineCodes(t(lang, "holdKicker"), lang);
  const title = labelMachineCodes(t(lang, `hold_${hold.id}_title`), lang);
  const sym = labelMachineCodes(t(lang, `hold_${hold.id}_sym`), lang);
  const phaseText = labelMachineCodes(t(lang, hold.phase === "disposition" ? "holdPhaseChoose" : "holdPhaseContain"), lang);
  paintTerms(els.holdKicker, kicker, lang, "hold-term-note");
  paintTerms(els.holdTitle, title, lang, "hold-term-note");
  paintTerms(els.holdSym, sym, lang, "hold-term-note");
  if (phase) paintTerms(phase, phaseText, lang, "hold-term-note");
  const ocap = document.querySelector("#hold-layer [data-i18n='ocapLabel']");
  if (ocap) paintTerms(ocap, t(lang, "ocapLabel"), lang, "hold-term-note");
  els.holdActions.innerHTML = "";
  if (hold.phase !== "disposition") {
    const contain = document.createElement("button");
    contain.type = "button";
    contain.dataset.action = "contain";
    contain.className = "primary-btn";
    contain.innerHTML = `${t(lang, "dispContain")}<small>${t(lang, "dispContainHint")}</small>`;
    els.holdActions.append(contain);
    return;
  }
  const actions = [...hold.actions].sort((a, b) => (DISP_RANK[a.id] ?? 9) - (DISP_RANK[b.id] ?? 9));
  for (const act of actions) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.action = act.id;
    b.className = act.role === "PE" ? "pe-btn" : "ghost-btn";
    const label = DISP_RANK[act.id] != null ? t(lang, act.id === "rework" ? "dispRework" : act.id === "scrap" ? "dispScrap" : "dispRelease") : t(lang, act.label);
    b.innerHTML = `${label}<small>${t(lang, act.hint)}${act.role ? " · " + act.role : ""}</small>`;
    els.holdActions.append(b);
  }
}

function dockedHere(session, toolId) {
  const carriers = session?.facility?.snapshot?.().carriers || [];
  return carriers.filter((c) => c.location === `tool:${toolId}` || String(c.location).startsWith(`port:${toolId}`));
}

function setMeta(el, text) {
  if (!el) return;
  const blank = text == null || String(text).trim() === "";
  el.textContent = blank ? "" : text;
  const block = el.closest(".meta");
  if (block) block.hidden = blank;
}

function writeLive(els, lang, { state, carrier, morph, hold, lot }) {
  setMeta(els.toolState, state);
  setMeta(els.toolCarrier, carrier);
  setMeta(els.toolMorph, morph);
  setMeta(els.toolHold, hold);
  setMeta(els.toolLot, lot);
}

export function showTool(lang, session, els, toolId) {
  const flow = session?.flow || STEPS;
  const step = (session && session.step().tool === toolId)
    ? session.step()
    : flow.find((s) => s.tool === toolId);
  const equipped = STATIONS.find((s) => s.tool === toolId);
  els.toolDock.classList.add("is-on");
  const assistBtn = document.getElementById("btn-clear-assist");
  if (toolId === "stocker") {
    if (assistBtn) assistBtn.hidden = true;
    const carriers = session?.facility?.snapshot?.().carriers || [];
    const atIo = carriers.filter((c) => String(c.location).startsWith("io:"));
    els.toolName.textContent = t(lang, "stockerName");
    const stockType = document.getElementById("tool-type");
    if (stockType) stockType.textContent = "";
    setMeta(els.toolGroup, t(lang, "whKicker"));
    setMeta(els.toolRecipe, "");
    if (els.toolParams) els.toolParams.replaceChildren();
    setBlock("tool-params-block", false);
    if (els.toolContract) {
      els.toolContract.textContent = ["DBK", "INT", "SUB", "FG"].map((id) => {
        const n = carriers.filter((c) => c.zone === id && c.qty > 0 && String(c.location).startsWith("bin:")).length;
        return `${id} ${n}`;
      }).join(" · ");
    }
    writeLive(els, lang, {
      state: t(lang, "state_idle"),
      carrier: atIo.length ? atIo.map((c) => `${c.id} ${c.type}`).join(" · ") : t(lang, "toolCarrierNone"),
      morph: "",
      hold: session?.hold ? t(lang, `hold_${session.hold.id}_title`) : t(lang, "toolHoldNone"),
      lot: session ? session.lot.id : "",
    });
    return;
  }
  els.toolName.textContent = toolLabel(toolId, lang);
  const typeLine = document.getElementById("tool-type");
  if (typeLine) typeLine.textContent = toolTypeName(toolId, lang);
  const onTool = !!(session && session.step().tool === toolId);
  if (step) {
    setMeta(els.toolGroup, t(lang, "bay_" + step.bay));
    setMeta(els.toolRecipe, step.recipe);
    if (els.toolParams) fillParams(lang, step.recipe, els.toolParams, session?.product?.recipes);
    if (els.toolContract) {
      els.toolContract.textContent = `${t(lang, "chg_" + step.id)} ${t(lang, "out_" + step.id)}`;
    }
  } else if (equipped) {
    setMeta(els.toolGroup, t(lang, "bay_" + equipped.bay));
    setMeta(els.toolRecipe, "");
    if (els.toolParams) els.toolParams.replaceChildren();
    if (els.toolContract) els.toolContract.textContent = t(lang, "toolOffRoute");
  } else {
    setMeta(els.toolGroup, "");
    setMeta(els.toolRecipe, "");
    if (els.toolParams) els.toolParams.replaceChildren();
    if (els.toolContract) els.toolContract.textContent = "";
  }
  setBlock("tool-params-block", !!(els.toolParams && els.toolParams.childElementCount));
  const docked = dockedHere(session, toolId);
  const eq = session?.eqState?.(toolId) || "IDLE";
  if (assistBtn) {
    assistBtn.hidden = eq !== "ASSIST";
    assistBtn.dataset.tool = toolId;
  }
  writeLive(els, lang, {
    state: t(lang, "eq_" + eq),
    carrier: docked.length
      ? docked.map((c) => `${c.type}${c.lotId ? " · " + c.lotId : ""}`).join(" · ")
      : t(lang, "toolCarrierNone"),
    morph: onTool ? t(lang, "morph_" + session.morph) : "",
    hold: onTool && session.hold ? t(lang, `hold_${session.hold.id}_title`) : t(lang, "toolHoldNone"),
    lot: onTool && session.status !== "QUEUE" ? session.lot.id : t(lang, "idleTool"),
  });
}

export function hideTool(els) {
  els.toolDock.classList.remove("is-on");
}

export function showToast(lang, key, vars) {
  const el = document.getElementById("toast");
  const toastVars = { ...(vars || {}) };
  if (toastVars.tool) toastVars.tool = toolLabel(toastVars.tool, lang);
  let text = t(lang, key, toastVars);
  // If vars.step was a key, translate it
  if (vars?.step && String(vars.step).startsWith("step_")) {
    text = t(lang, key, { ...toastVars, step: t(lang, vars.step) });
  }
  if (vars?.reason) {
    text = t(lang, key, { ...toastVars, reason: t(lang, "reason_" + vars.reason) });
  }
  if (vars?.state) {
    const named = t(lang, "eq_" + vars.state);
    if (named !== `eq_${vars.state}`) text = t(lang, key, { ...toastVars, state: named });
  }
  el.textContent = text;
  el.hidden = false;
  clearTimeout(showToast._tm);
  showToast._tm = setTimeout(() => { el.hidden = true; }, 3200);
}

export function showRadio(lang, key) {
  const el = document.getElementById("radio-dock");
  const body = document.getElementById("radio-body");
  const radioText = labelMachineCodes(t(lang, key), lang);
  if (body) body.textContent = radioText;
  else el.textContent = radioText;
  el.classList.add("is-on");
}

function locationText(lang, location) {
  const loc = location || "";
  if (loc.startsWith("bin:")) {
    const [, zone, slot] = loc.split(":");
    return `${t(lang, "loc_bin")} ${zone}/${slot}`;
  }
  if (loc.startsWith("io:")) return `${t(lang, "loc_io")} ${loc.slice(3)}`;
  if (loc.startsWith("transit:")) return `${t(lang, "loc_transit")} ${loc.slice(8)}`;
  if (loc.startsWith("port:")) {
    const port = loc.slice(5).split(":")[0];
    const named = toolTypeName(port, lang) ? toolLabel(port, lang) : loc.slice(5);
    return `${t(lang, "loc_port")} ${named}`;
  }
  if (loc.startsWith("tool:")) {
    const id = loc.slice(5);
    return `${t(lang, "loc_tool")} ${toolTypeName(id, lang) ? toolLabel(id, lang) : id}`;
  }
  if (loc === "stacker") return t(lang, "loc_stacker");
  return loc || "—";
}

export function renderFacility(lang, session, snap = null) {
  const dock = document.getElementById("facility-dock");
  if (!dock) return;
  if (dock.classList.contains("is-hud-hidden")) {
    if (dock.dataset.sig) dock.dataset.sig = "";
    return;
  }
  if (!snap) snap = session?.facility?.snapshot?.();
  if (!snap) {
    dock.dataset.sig = "";
    return;
  }
  const sig = [
    snap.mode,
    snap.vehicles.map((v) => `${v.id}:${v.state}:${v.carrying || ""}:${v.waiting ? 1 : 0}`).join("|"),
    snap.carriers.map((c) => `${c.id}:${c.location}:${c.status}:${c.qty}`).join("|"),
    snap.log.map((e) => e.seq).join(","),
  ].join("~");
  if (dock.dataset.sig === sig && dock.dataset.lang === lang) return;
  dock.dataset.sig = sig;
  dock.dataset.lang = lang;

  const zones = document.getElementById("wh-zones");
  zones.replaceChildren();
  for (const id of ["DBK", "INT", "SUB", "FG"]) {
    const chip = document.createElement("span");
    const rows = snap.carriers.filter((c) => c.zone === id && String(c.location).startsWith(`bin:${id}`));
    const locked = rows.some((c) => c.status === "locked" || c.qty <= 0);
    chip.className = `zone-chip${locked && id === "DBK" ? " is-locked" : ""}`;
    chip.textContent = `${t(lang, "zone_" + id)} ${rows.filter((c) => c.qty > 0).length}`;
    zones.append(chip);
  }

  const body = document.getElementById("wh-body");
  body.replaceChildren();
  for (const carrier of snap.carriers) {
    const tr = document.createElement("tr");
    if (carrier.status === "locked") tr.className = "is-locked";
    if (carrier.status === "transit") tr.className = "is-transit";
    const cells = [
      locationText(lang, carrier.location),
      carrier.lotId || "—",
      carrier.type,
      String(carrier.qty),
      t(lang, "st_" + carrier.status),
    ];
    for (const text of cells) {
      const td = document.createElement("td");
      td.textContent = text;
      tr.append(td);
    }
    body.append(tr);
  }

  document.querySelectorAll("#oht-modes [data-oht]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.oht === snap.mode));
  });
  const fleet = document.getElementById("oht-vehicles");
  fleet.replaceChildren();
  for (const vehicle of snap.vehicles) {
    const row = document.createElement("div");
    row.className = `veh veh-${vehicle.state}`;
    const name = document.createElement("b");
    name.textContent = vehicle.id;
    const state = document.createElement("span");
    state.textContent = t(lang, "veh_" + vehicle.state);
    const load = document.createElement("em");
    load.textContent = vehicle.carrying || (vehicle.waiting ? "…" : "");
    row.append(name, state, load);
    fleet.append(row);
  }

  const src = document.getElementById("oht-src");
  const dst = document.getElementById("oht-dst");
  const keepSrc = src.value;
  const keepDst = dst.value;
  src.replaceChildren();
  for (const carrier of snap.carriers) {
    const opt = document.createElement("option");
    opt.value = carrier.id;
    opt.textContent = `${carrier.id} · ${carrier.type}`;
    src.append(opt);
  }
  if ([...src.options].some((o) => o.value === keepSrc)) src.value = keepSrc;
  const ports = Object.keys(PORTS);
  if (!dst.options.length) {
    for (const port of ports) {
      const opt = document.createElement("option");
      opt.value = port;
      opt.textContent = toolTypeName(port, lang) ? toolLabel(port, lang) : port;
      dst.append(opt);
    }
  }
  if (keepDst) dst.value = keepDst;

  const dispatch = document.getElementById("btn-dispatch");
  dispatch.hidden = snap.mode === "AUTO";
  dispatch.disabled = snap.mode === "PAUSE" || snap.queued.length === 0;

  const log = document.getElementById("wh-log");
  log.replaceChildren();
  for (const entry of [...snap.log].reverse()) {
    const li = document.createElement("li");
    const kind = t(lang, "log_" + entry.kind);
    const why = entry.reason ? ` · ${t(lang, "reason_" + entry.reason)}` : "";
    li.textContent = `${kind} ${entry.carrierId || entry.zone || ""}${entry.type ? " " + entry.type : ""}${why}`;
    log.append(li);
  }
}

export function renderOps(lang, snapshot) {
  const card = document.getElementById("ops-card");
  const advice = document.getElementById("ops-advice");
  const stats = document.getElementById("ops-stats");
  if (!card || !advice || !stats) return;
  if (!snapshot?.bottleneck) {
    card.hidden = true;
    advice.textContent = "";
    stats.replaceChildren();
    return;
  }
  const bottleneck = snapshot.bottleneck;
  const vars = { ...bottleneck.adviceVars };
  if (vars.bayKey) vars.bay = t(lang, vars.bayKey);
  if (vars.tool) vars.tool = toolLabel(vars.tool, lang);
  advice.textContent = t(lang, bottleneck.adviceKey, vars);
  stats.replaceChildren();
  for (const item of (bottleneck.stats || []).slice(0, 2)) {
    const pill = document.createElement("span");
    pill.className = `ops-stat is-${item.tone || "load"}`;
    const itemVars = { ...(item.vars || {}) };
    if (itemVars.tool) itemVars.tool = toolLabel(itemVars.tool, lang);
    pill.textContent = t(lang, item.key, itemVars);
    stats.append(pill);
  }
  card.hidden = false;
}

export function renderKpi(lang, kpi) {
  const card = document.getElementById("kpi-card");
  const cycle = document.getElementById("kpi-cycle");
  const throughput = document.getElementById("kpi-throughput");
  const availability = document.getElementById("kpi-availability");
  const target = document.getElementById("kpi-target");
  if (!cycle || !throughput || !availability) return;
  if (card) card.hidden = !kpi;
  if (!kpi) {
    cycle.textContent = "—";
    throughput.textContent = "—";
    availability.textContent = "—";
    if (target) target.textContent = "—";
    return;
  }
  cycle.textContent = t(lang, "kpiCycleValue", { n: kpi.cycleMin });
  throughput.textContent = t(lang, "kpiThroughputValue", { n: kpi.throughput });
  availability.textContent = t(lang, "kpiAvailabilityValue", { n: kpi.availability });
  if (target) {
    target.textContent = t(lang, "kpiTargetActual", {
      target: kpi.targetOut ?? "—",
      actual: kpi.actualOut ?? kpi.throughput,
    });
  }
}

export function renderDispatch(lang, session) {
  const rule = session?.dispatchRule || "FIFO";
  document.querySelectorAll("[data-dispatch]").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.dispatch === rule));
  });
  const now = document.getElementById("dispatch-now");
  if (now) now.textContent = t(lang, rule === "HOT" ? "dispatchHot" : "dispatchFifo");
}

function hotButton(lang, id, on) {
  const mark = document.createElement("i");
  mark.dataset.hot = id;
  mark.className = on ? "is-hot" : "";
  mark.textContent = on ? t(lang, "hotMark") : t(lang, "hotMarkOff");
  return mark;
}

export function renderCompanions(lang, companions, selectedId, session = null) {
  const list = document.getElementById("companion-list");
  if (!list) return;
  const heroId = session?.lot?.id || "";
  const hot = session?.hotLots;
  const rows = session
    ? orderLots([
      {
        id: heroId,
        arrival: 100,
        hot: !!hot?.has?.(heroId),
        hero: true,
        tool: session.step?.().tool || "",
      },
      ...(companions || []).map((lot, index) => ({
        ...lot,
        arrival: index,
        hot: !!hot?.has?.(lot.id),
      })),
    ], session.dispatchRule || "FIFO")
    : [
      { id: heroId, hero: true, hot: false, tool: "" },
      ...(companions || []).map((lot) => ({ ...lot, hero: false, hot: false })),
    ];
  list.replaceChildren();
  rows.forEach((lot, index) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "companion-chip";
    if (lot.hero) {
      btn.dataset.lot = "";
      btn.setAttribute("aria-pressed", String(!selectedId));
    } else {
      btn.dataset.lot = lot.id;
      btn.setAttribute("aria-pressed", String(selectedId === lot.id));
    }
    const label = document.createElement("span");
    const name = lot.hero ? t(lang, "companionHero") : `${lot.id} · ${toolLabel(lot.tool, lang)}`;
    label.textContent = `${index + 1} ${name}`;
    btn.append(label);
    if (session && (lot.hero ? heroId : lot.id)) btn.append(hotButton(lang, lot.hero ? heroId : lot.id, !!lot.hot));
    list.append(btn);
  });
  const kicker = document.querySelector(".companion-kicker");
  if (kicker && session) {
    kicker.textContent = `${t(lang, "companionKicker")} · ${t(lang, session.dispatchRule === "HOT" ? "dispatchHot" : "dispatchFifo")}`;
  }
}

export function renderScenarioChoices(lang, product, selected) {
  const row = document.getElementById("scenario-row");
  if (!row) return;
  const options = scenariosForProduct(product);
  row.replaceChildren();
  for (const id of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice";
    btn.dataset.scenario = id;
    btn.textContent = t(lang, `scenario_${id}`);
    btn.setAttribute("aria-pressed", String(id === selected));
    row.append(btn);
  }
}

const CHOICE_WORD = { rework: "dispRework", scrap: "dispScrap", release: "dispRelease", contain: "dispContain", wait: "hold_kgd_wait", partial: "hold_kgd_partial", bake: "hold_warpage_bake" };

export function showDone(lang, session, els, elapsed = 0) {
  const lot = session.lot;
  const scrapped = lot.outcome === "scrap";
  els.doneLayer.hidden = false;
  const title = document.getElementById("done-title");
  if (title) title.textContent = t(lang, scrapped ? "doneTitleScrap" : "doneTitle");
  els.doneSummary.textContent = scrapped
    ? t(lang, "doneSummaryScrap", {
      lot: lot.id,
      step: session.holdsResolved.filter((row) => row.action === "scrap").map((row) => row.id).join(", ") || "—",
      scrap: lot.scrap,
    })
    : t(lang, "doneSummary", {
      lot: lot.id,
      good: lot.goodSites,
      scrap: lot.scrap,
      holds: session.holdsResolved.length,
      sn: lot.unit,
    });
  const happened = document.getElementById("aar-happened");
  const guidance = document.getElementById("aar-guidance");
  const stats = document.getElementById("aar-stats");
  const choices = document.getElementById("aar-choices");
  const yieldLine = document.getElementById("aar-yield");
  if (!happened || !guidance || !stats) return;
  const selected = null;
  const review = buildAfterAction(session, buildKpiFromSession(session, elapsed, selected));
  happened.textContent = scrapped
    ? t(lang, "aarScrap", { id: review.choices.filter((row) => row.action === "scrap").map((row) => row.id).join(", ") || "—" })
    : t(lang, review.happenedKey);
  guidance.textContent = t(lang, review.guidanceKey);
  stats.replaceChildren();
  for (const item of afterActionFigures(review)) {
    const pill = document.createElement("span");
    pill.className = "ops-stat";
    pill.textContent = t(lang, item.key, { n: item.n });
    stats.append(pill);
  }
  if (review.targetOut != null) {
    const pill = document.createElement("span");
    pill.className = "ops-stat";
    pill.textContent = t(lang, "kpiTargetActual", { target: review.targetOut, actual: review.actualOut });
    stats.append(pill);
  }
  if (choices) {
    choices.textContent = review.choices.length
      ? review.choices.map((row) => {
        const word = CHOICE_WORD[row.action] ? t(lang, CHOICE_WORD[row.action]) : row.action;
        const contained = row.contained ? `${t(lang, "dispContain")} · ` : "";
        return t(lang, "aarChoice", { id: `${contained}${row.id}`, action: word });
      }).join("  ")
      : "";
  }
  if (yieldLine) {
    yieldLine.textContent = review.yield
      ? t(lang, "aarYield", { step: review.yield.stepId, y: review.yield.yieldPct, bins: review.yield.bins })
      : "";
  }
}
