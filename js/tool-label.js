/**
 * One label for a machine code: "CLN-12 · 清洗機".
 * The type comes from the prefix map in v16. Speech timing is not decided here.
 */
import { t } from "./i18n.js";
import { TOOLS } from "./route.js";

export function toolPrefix(id) {
  const text = String(id || "");
  const cut = text.indexOf("-");
  return cut > 0 ? text.slice(0, cut) : text;
}

export function toolTypeName(id, lang) {
  const prefix = toolPrefix(id);
  if (!prefix) return "";
  const key = `toolType_${prefix}`;
  const name = t(lang, key);
  return name === key ? "" : name;
}

export function toolLabel(id, lang) {
  const code = String(id || "");
  const name = toolTypeName(code, lang);
  return name ? `${code} · ${name}` : code;
}

const TOOL_IDS = [...TOOLS.map((tool) => tool.id)].sort((a, b) => b.length - a.length);

/** Display-only. Replaces a bare machine code with code plus type. */
export function labelMachineCodes(text, lang) {
  let out = String(text || "");
  if (!out) return out;
  for (const id of TOOL_IDS) {
    if (!out.includes(id)) continue;
    out = out.split(id).join(toolLabel(id, lang));
  }
  return out;
}
