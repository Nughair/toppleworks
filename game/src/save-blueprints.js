// Save / load: the player's build, serialised as a plain list of parts
// (id, position, angle) in localStorage. Challenge pieces (the bridge
// ball, the egg) are never saved — they belong to their stage.
const KEY = 'toppleworks.blueprint.v1';

/** Serialise every player part in the world. Returns how many were saved. */
export function saveBlueprint(world) {
  const parts = world.parts
    .filter((b) => !b.plugin.challengeBall && b.plugin.part !== 'egg')
    .map((b) => ({
      part: b.plugin.part,
      x: Math.round(b.position.x), y: Math.round(b.position.y),
      angle: Math.round(b.angle * 1000) / 1000,
    }));
  try {
    localStorage.setItem(KEY, JSON.stringify(parts));
  } catch { /* storage unavailable (private mode) — saving is best-effort */ }
  return parts.length;
}

/** The stored blueprint, or null when there is none. */
export function loadBlueprint() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parts = JSON.parse(raw);
    return Array.isArray(parts) ? parts : null;
  } catch {
    return null;
  }
}
