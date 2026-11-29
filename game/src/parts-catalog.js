// The part palette: fourteen buildable parts, each a predictable material
// with its own physics personality. `size` is the spawn footprint the ghost
// preview and the factory share; `blurb` is the one-liner the info bar shows.

export const MATERIALS = {
  wood: { density: 0.0016, friction: 0.65, restitution: 0.05, fill: '#b9824e', dark: '#8a5a2e', light: '#d9a868' },
  steel: { density: 0.0042, friction: 0.32, restitution: 0.12, fill: '#8fa3b8', dark: '#5d7189', light: '#c3d2e2' },
  stone: { density: 0.0034, friction: 0.85, restitution: 0.02, fill: '#7d7f88', dark: '#565861', light: '#a6a8b1' },
  glass: { density: 0.0012, friction: 0.15, restitution: 0.08, fill: '#bfe6ef', dark: '#7fb6c6', light: '#eefcff' },
  ice: { density: 0.0011, friction: 0.03, restitution: 0.05, fill: '#a8d8f0', dark: '#6fa8cc', light: '#e2f4ff' },
  rubber: { density: 0.0013, friction: 0.9, restitution: 0.92, fill: '#e2543e', dark: '#a82f1f', light: '#ff7a5f' },
  balloon: { density: 0.00035, friction: 0.4, restitution: 0.4, fill: '#ff5f8f', dark: '#c22e5c', light: '#ff9dbd' },
  rocket: { density: 0.0018, friction: 0.5, restitution: 0.1, fill: '#e8e4da', dark: '#a8a294', light: '#ffffff' },
  spring: { density: 0.002, friction: 0.6, restitution: 0.1, fill: '#f2c230', dark: '#b98f14', light: '#ffe066' },
  magnet: { density: 0.0038, friction: 0.5, restitution: 0.05, fill: '#c23b2e', dark: '#7e1f16', light: '#ef6a58' },
  bomb: { density: 0.0026, friction: 0.55, restitution: 0.2, fill: '#2c313a', dark: '#14171c', light: '#4d5563' },
  wheel: { density: 0.0015, friction: 1.0, frictionStatic: 2.0, restitution: 0.1, fill: '#333a45', dark: '#191d24', light: '#5a6577' },
};

/** Palette order is toolbar order: structure first, then movers, then chaos. */
export const PARTS = [
  { id: 'plank', name: 'Wood Plank', key: '1', kind: 'rect', material: 'wood', w: 118, h: 20, blurb: 'Long pine plank — beams, bridges, ramps.' },
  { id: 'crate', name: 'Wood Crate', key: '2', kind: 'rect', material: 'wood', w: 46, h: 46, blurb: 'Stackable crate — the brick of every tower.' },
  { id: 'beam', name: 'Steel Beam', key: '3', kind: 'rect', material: 'steel', w: 118, h: 16, blurb: 'Heavy girder — strong, slippery, magnet food.' },
  { id: 'stone', name: 'Stone Block', key: '4', kind: 'rect', material: 'stone', w: 52, h: 40, blurb: 'Dense granite block — anchors and counterweights.' },
  { id: 'glass', name: 'Glass Pane', key: '5', kind: 'rect', material: 'glass', w: 84, h: 12, blurb: 'Pretty and fragile — shatters on a hard knock.' },
  { id: 'ice', name: 'Ice Block', key: '6', kind: 'rect', material: 'ice', w: 52, h: 36, blurb: 'Nearly frictionless — slides forever.' },
  { id: 'ball', name: 'Steel Ball', key: '7', kind: 'circle', material: 'steel', r: 20, blurb: 'Wrecking-grade cannonball on a roll.' },
  { id: 'bouncer', name: 'Rubber Ball', key: '8', kind: 'circle', material: 'rubber', r: 19, blurb: 'Superball — bounces off everything, forever.' },
  { id: 'wheel', name: 'Wheel', key: '9', kind: 'circle', material: 'wheel', r: 21, blurb: 'Grippy tyre — roll anything anywhere.' },
  { id: 'motorwheel', name: 'Motor Wheel', key: '0', kind: 'circle', material: 'wheel', r: 21, blurb: 'Powered wheel — drives the way it faces.' },
  { id: 'balloon', name: 'Balloon', key: 'Q', kind: 'circle', material: 'balloon', r: 22, blurb: 'Helium lift — carries light loads skyward.' },
  { id: 'rocket', name: 'Rocket', key: 'W', kind: 'rect', material: 'rocket', w: 24, h: 62, blurb: 'Lights itself and flies the way it points.' },
  { id: 'spring', name: 'Pogo Spring', key: 'E', kind: 'rect', material: 'spring', w: 54, h: 30, blurb: 'Anything landing on it gets launched back up.' },
  { id: 'magnet', name: 'Magnet', key: 'R', kind: 'rect', material: 'magnet', w: 48, h: 30, blurb: 'Pulls steel parts toward it. Chaos included.' },
  { id: 'bomb', name: 'Bomb', key: 'T', kind: 'circle', material: 'bomb', r: 20, blurb: 'Short fuse, big argument. Stand back.' },
  { id: 'car', name: 'Car Kit', key: 'Y', kind: 'kit', material: 'wood', w: 120, h: 60, blurb: 'A ready car: chassis, two motor wheels, axles.' },
];

export const partById = (id) => PARTS.find((p) => p.id === id);
