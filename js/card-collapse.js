/**
 * Per-card collapse for the side column.
 * A stored true/false wins. With no stored choice, the park legend
 * starts collapsed in 跟批作業 on a narrow viewport so it does not cover the lot ticket.
 */

export const CARD_COLLAPSE_KEY = "apex3d-card-collapse";
export const NARROW_WIDTH = 900;

export function readCardCollapse(storage) {
  if (!storage || typeof storage.getItem !== "function") return {};
  try {
    const raw = storage.getItem(CARD_COLLAPSE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return {};
    const out = {};
    for (const [id, value] of Object.entries(parsed)) {
      if (value === true || value === false) out[id] = value;
    }
    return out;
  } catch {
    return {};
  }
}

export function writeCardCollapsed(id, collapsed, storage) {
  const next = readCardCollapse(storage);
  next[id] = !!collapsed;
  if (storage && typeof storage.setItem === "function") {
    try {
      storage.setItem(CARD_COLLAPSE_KEY, JSON.stringify(next));
    } catch {
      /* private mode */
    }
  }
  return next;
}

/** Default only. A stored choice replaces this. */
export function legendStartsCollapsed(preset, width) {
  return preset === "follow" && Number(width) <= NARROW_WIDTH;
}

export function resolveCardCollapsed(stored, id, preset, width) {
  if (stored === true || stored === false) return stored;
  if (id === "legend") return legendStartsCollapsed(preset, width);
  return false;
}
