/**
 * Plan plates and the carrier port, in tool-local meters.
 * The load-port anchor stays on the rail node. Every box stays inside the walk solid.
 */

export const PORT_ANCHOR = { x: 0, y: 0.72, z: 1.55 };
export const PLAN_PLATE = { w: 2.6, h: 0.045, d: 2.05, x: 0, y: 0.24, z: -0.02 };
export const PORT_PLATE = { w: 1.16, h: 0.05, d: 0.62, x: 0, y: 0.26, z: 1.38 };
export const BODY_EDGE = { w: 2.56, h: 1.55, d: 2.0, x: 0, y: 1.0, z: -0.02 };
export const PORT_EDGE = { w: 1.12, h: 1.2, d: 0.5, x: 0, y: 1.0, z: 1.4 };
export const PORT_FRAME = [
  { role: "steel", w: 0.07, h: 1.15, d: 0.07, x: -0.54, y: 1.02, z: 1.58 },
  { role: "steel", w: 0.07, h: 1.15, d: 0.07, x: 0.54, y: 1.02, z: 1.58 },
  { role: "steel", w: 1.16, h: 0.07, d: 0.07, x: 0, y: 1.56, z: 1.58 },
  { role: "pad", w: 0.78, h: 0.06, d: 0.36, x: 0, y: 0.58, z: 1.46 },
  { role: "steel", w: 0.05, h: 0.04, d: 0.5, x: -0.32, y: 0.62, z: 1.48 },
  { role: "steel", w: 0.05, h: 0.04, d: 0.5, x: 0.32, y: 0.62, z: 1.48 },
  { role: "dark", w: 0.84, h: 0.78, d: 0.04, x: 0, y: 1.05, z: 1.56 },
];

export function silhouetteBoxes() {
  return [PLAN_PLATE, PORT_PLATE, BODY_EDGE, PORT_EDGE, ...PORT_FRAME];
}

export function silhouetteInside(halfX, zMin, zMax) {
  return silhouetteBoxes().every((b) =>
    b.x - b.w / 2 >= -halfX - 1e-9 &&
    b.x + b.w / 2 <= halfX + 1e-9 &&
    b.z - b.d / 2 >= zMin - 1e-9 &&
    b.z + b.d / 2 <= zMax + 1e-9
  );
}
