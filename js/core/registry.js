// Category registry: every renderable object belongs to exactly one mode category
// ("real", "holo", "coreWire", "coreSolid", "coreHeat", "cables", "cabin", ...).
export const cats = new Map();
export const pickables = [];
export const partGroups = new Map();

export function reg(cat, obj) {
  obj.userData.cat = cat;
  if (!cats.has(cat)) cats.set(cat, []);
  cats.get(cat).push(obj);
  return obj;
}

export function clearRegistry() {
  cats.clear();
  pickables.length = 0;
  partGroups.clear();
}
