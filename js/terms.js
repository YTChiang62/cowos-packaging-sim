/**
 * In-place term marks for the lot narration and the HOLD sheet.
 * One short APEX sentence lives in the i18n dictionaries, not here.
 */

export const TERM_MATCH = {
  "zh-TW": [
    { id: "cowos", label: "CoWoS" },
    { id: "cow", label: "CoW" },
    { id: "foup", label: "FOUP" },
    { id: "kgd", label: "KGD" },
    { id: "hold", label: "HOLD" },
    { id: "ocap", label: "OCAP" },
    { id: "carrier", label: "載具" },
    { id: "interposer", label: "中介層" },
    { id: "ubump", label: "μBump" },
    { id: "tcb", label: "TCB" },
    { id: "abf", label: "ABF" },
    { id: "os", label: "oS" },
    { id: "tsv", label: "TSV" },
    { id: "rdl", label: "RDL" },
    { id: "cmp", label: "CMP" },
  ],
  "zh-CN": [
    { id: "cowos", label: "CoWoS" },
    { id: "cow", label: "CoW" },
    { id: "foup", label: "FOUP" },
    { id: "kgd", label: "KGD" },
    { id: "hold", label: "HOLD" },
    { id: "ocap", label: "OCAP" },
    { id: "carrier", label: "载具" },
    { id: "interposer", label: "中介层" },
    { id: "ubump", label: "μBump" },
    { id: "tcb", label: "TCB" },
    { id: "abf", label: "ABF" },
    { id: "os", label: "oS" },
    { id: "tsv", label: "TSV" },
    { id: "rdl", label: "RDL" },
    { id: "cmp", label: "CMP" },
  ],
  en: [
    { id: "cowos", label: "CoWoS" },
    { id: "cow", label: "CoW" },
    { id: "foup", label: "FOUP" },
    { id: "kgd", label: "KGD" },
    { id: "hold", label: "HOLD" },
    { id: "ocap", label: "OCAP" },
    { id: "carrier", label: "Carrier" },
    { id: "interposer", label: "Interposer" },
    { id: "ubump", label: "microbump" },
    { id: "ubump", label: "μBump" },
    { id: "tcb", label: "TCB" },
    { id: "abf", label: "ABF" },
    { id: "os", label: "On-substrate" },
    { id: "os", label: "oS" },
    { id: "tsv", label: "TSV" },
    { id: "rdl", label: "RDL" },
    { id: "cmp", label: "CMP" },
  ],
};

function isLatinToken(label) {
  return /^[A-Za-z0-9μ.-]+$/.test(label);
}

function occupied(ranges, at, end) {
  return ranges.some(([a, b]) => at < b && end > a);
}

/**
 * Non-overlapping hits, longest label first, so CoWoS is not also CoW.
 * Latin tokens stay on word boundaries. CJK labels match inside a longer phrase.
 */
export function findTerms(text, lang) {
  const source = String(text ?? "");
  const specs = TERM_MATCH[lang] || TERM_MATCH["zh-TW"];
  const sorted = [...specs].sort((a, b) => b.label.length - a.label.length);
  const ranges = [];
  const hits = [];
  for (const spec of sorted) {
    const latin = isLatinToken(spec.label);
    const hay = latin ? source.toLowerCase() : source;
    const look = latin ? spec.label.toLowerCase() : spec.label;
    let from = 0;
    while (from <= source.length) {
      const at = hay.indexOf(look, from);
      if (at < 0) break;
      const end = at + spec.label.length;
      const before = source[at - 1] || "";
      const after = source[end] || "";
      const bounded = !latin || (!/[A-Za-z0-9]/.test(before) && !/[A-Za-z0-9]/.test(after));
      if (bounded && !occupied(ranges, at, end)) {
        hits.push({ id: spec.id, at, end, label: source.slice(at, end) });
        ranges.push([at, end]);
      }
      from = at + Math.max(1, look.length);
    }
  }
  hits.sort((a, b) => a.at - b.at);
  return hits;
}

/** Replace an element's children with the same text and tappable terms. */
export function fillTermText(el, text, lang) {
  const value = String(text ?? "");
  const hits = findTerms(value, lang);
  const doc = el.ownerDocument || document;
  el.replaceChildren();
  let cursor = 0;
  for (const hit of hits) {
    if (hit.at > cursor) el.append(doc.createTextNode(value.slice(cursor, hit.at)));
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "term-help";
    btn.dataset.term = hit.id;
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = hit.label;
    el.append(btn);
    cursor = hit.end;
  }
  if (cursor < value.length) el.append(doc.createTextNode(value.slice(cursor)));
}
