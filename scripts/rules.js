/** Pure rules, with no Foundry calls, so they can be tested on their own. */
import { CATALYSTS, RECIPES } from "./data.js";

export const RARITIES = { common: "Common", uncommon: "Uncommon", rare: "Rare", veryRare: "Very rare", legendary: "Legendary" };
const ORDER = Object.keys(RARITIES);

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

/** Lower case, no accents, punctuation or straight/curly quote differences. */
export const normalise = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
  .replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();

/** "* Dragon Scale" matches any words in place of the star. */
export function nameTest(pattern) {
  const words = String(pattern).split("*").map(normalise).flatMap((w, i) => i ? [".+", w] : [w]).filter(Boolean).join(" ");
  const re = new RegExp(`^${words}$`);
  return name => re.test(normalise(name));
}

/* ---------------- proficiencies ---------------- */

const KEYS = {
  tool: {
    alchemist: "Alchemist's Supplies", brewer: "Brewer's Supplies", calligrapher: "Calligrapher's Supplies", carpenter: "Carpenter's Tools",
    cook: "Cook's Utensils", disg: "Disguise Kit", glassblower: "Glassblower's Tools", herb: "Herbalism Kit", jeweler: "Jeweler's Tools",
    leatherworker: "Leatherworker's Tools", painter: "Painter's Supplies", pois: "Poisoner's Kit", potter: "Potter's Tools",
    smith: "Smith's Tools", tinker: "Tinker's Tools", weaver: "Weaver's Tools", woodcarver: "Woodcarver's Tools"
  },
  skill: { arc: "Arcana", his: "History", inv: "Investigation", med: "Medicine", nat: "Nature", rel: "Religion", slt: "Sleight of Hand", sur: "Survival" }
};

/** "Arcana or Nature" -> [{kind: "skill", key: "arc"}, {kind: "skill", key: "nat"}], or null if a name isn't known. */
export function parseNeed(text) {
  const found = String(text).split(/\s+or\s+/i).map(word => {
    for (const [kind, names] of Object.entries(KEYS)) {
      const hit = Object.entries(names).find(([key, label]) => normalise(word) === key || normalise(word) === normalise(label));
      if (hit) return { kind, key: hit[0], label: hit[1] };
    }
    return null;
  });
  return found.includes(null) ? null : found;
}
export const NEED_NAMES = Object.values(KEYS).flatMap(Object.values);

/** The needs on a recipe that this character lacks. `has(kind, key)` says whether they're proficient. */
export const missingNeeds = (recipe, has) => (recipe.needs ?? []).filter(n => !parseNeed(n)?.some(o => has(o.kind, o.key)));

/* ---------------- ingredients ---------------- */

/** Things a character can brew with. Damaged Simple Harvest parts don't count. */
export const usable = item => !["spell", "feat", "class", "subclass", "race", "background"].includes(item.type)
  && !item.flags?.["simple-harvest-5e"]?.damaged && (Number(item.system?.quantity) || 0) > 0;

const namesOf = ing => ing.any ?? [ing.name];

/** What each ingredient would use. Two ingredients can't share the same units. */
export function plan(recipe, items, { catalyst } = {}) {
  const left = new Map(items.filter(usable).map(i => [i, Number(i.system.quantity)]));
  const wanted = [...recipe.ingredients, ...(catalyst ? [{ name: catalyst.name, quantity: 1 }] : [])];
  const lines = wanted.map(ing => {
    const tests = namesOf(ing).map(nameTest), need = ing.quantity ?? 1, use = [];
    let have = 0;
    for (const [item, n] of left) {
      if (!n || !tests.some(t => t(item.name))) continue;
      const take = Math.min(n, need - have);
      if (take > 0) { use.push([item, take]); left.set(item, n - take); }
      have += n;
      if (have >= need) break;
    }
    return { ing, need, have, use, ok: have >= need };
  });
  return { lines, ok: lines.every(l => l.ok) };
}

/** Does the character hold any of the main ingredient (the first one listed)? */
export const holdsMain = (recipe, items) => {
  const tests = namesOf(recipe.ingredients[0]).map(nameTest);
  return items.some(i => usable(i) && tests.some(t => t(i.name)));
};

/** Catalysts the character holds that work on this recipe. */
export const catalystsFor = (recipe, items) => CATALYSTS.filter(c =>
  ORDER.indexOf(recipe.rarity) <= ORDER.indexOf(c.upTo) && items.some(i => usable(i) && nameTest(c.name)(i.name)));

export const ingredientName = ing => ing.any
  ? (ing.any.length > 3 ? `${ing.any.slice(0, 2).join(", ")} or ${ing.any.length - 2} others` : ing.any.join(" or "))
  : ing.name.replace(/^\*\s*/, "Any ").replace(/\s*\*\s*/g, " … ");

/* ---------------- time and money ---------------- */

export const hoursOf = r => r.days ? r.days * 24 : (r.hours ?? 0);
export function timeText(recipe) {
  if (recipe.days && recipe.days < 1) return `${Math.round(1 / recipe.days)} a day`;
  const say = (n, unit) => `${Number(n.toFixed(1))} ${unit}${n === 1 ? "" : "s"}`;
  return recipe.days ? say(recipe.days, "day") : recipe.hours ? say(recipe.hours, "hour") : "";
}

const CP = { pp: 1000, gp: 100, ep: 50, sp: 10, cp: 1 };
export const toCp = gp => Math.round((Number(gp) || 0) * 100);
export function moneyText(gp) {
  const cp = toCp(gp), parts = [[Math.floor(cp / 100), "gp"], [Math.floor(cp % 100 / 10), "sp"], [cp % 10, "cp"]];
  return parts.filter(([n]) => n).map(([n, d]) => `${n.toLocaleString("en")} ${d}`).join(" ");
}
export const purseCp = purse => Object.entries(CP).reduce((t, [d, v]) => t + (Number(purse?.[d]) || 0) * v, 0);

/** Pay `cost` copper, smallest coins first, with change in gp, sp and cp. Returns the new purse, or null if it's not enough. */
export function pay(purse, cost) {
  const now = Object.fromEntries(Object.keys(CP).map(d => [d, Number(purse?.[d]) || 0]));
  if (purseCp(now) < cost) return null;
  let owed = cost;
  for (const d of ["cp", "sp", "ep", "gp", "pp"]) {
    if (owed <= 0) break;
    const n = Math.min(now[d], Math.ceil(owed / CP[d]));
    now[d] -= n; owed -= n * CP[d];
  }
  let change = -owed;
  for (const d of ["gp", "sp", "cp"]) { const n = Math.floor(change / CP[d]); now[d] += n; change -= n * CP[d]; }
  return now;
}

/* ---------------- the recipe list ---------------- */

const same = (a, b) => normalise(a.name) === normalise(b.name);
export const mergeRecipes = (first, second) => [...first.filter(r => !second.some(q => same(r, q))), ...second];

let list = [];
export const allRecipes = () => list;
export function setImported({ recipes = [], only = false } = {}) {
  list = (only && recipes.length ? recipes : mergeRecipes(RECIPES, recipes)).slice()
    .sort((a, b) => ORDER.indexOf(a.rarity) - ORDER.indexOf(b.rarity) || a.name.localeCompare(b.name));
}
setImported();

/** "10, 13, 16, 19, 22" -> the DC for a rarity, or 0 for no roll. */
export function dcFor(rarity, setting) {
  const dcs = String(setting ?? "").split(/[,\s]+/).filter(Boolean).map(Number);
  return dcs.length === ORDER.length && dcs.every(n => Number.isInteger(n) && n > 0) ? dcs[ORDER.indexOf(rarity)] : 0;
}

/* ---------------- reading a file ---------------- */

const TYPES = ["potion", "poison", "food", "wondrous"];
const TARGETS = ["self", "touch", "object", "area"];
const SHAPES = ["sphere", "cube", "cone", "line", "cylinder"];
export const UNITS = ["turn", "round", "minute", "hour", "day"];
const ACTIONS = ["action", "bonus", "reaction", "minute", "hour"];
const ABILITIES = ["str", "dex", "con", "int", "wis", "cha"];
const DAMAGE = ["acid", "bludgeoning", "cold", "fire", "force", "lightning", "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder"];
const CHANGES = ["add", "subtract", "multiply", "override", "upgrade", "downgrade", "custom"];
const isDice = s => /^[\dd+\-*/() ]+$/.test(String(s)) && /\d/.test(String(s));
const positive = n => typeof n === "number" && Number.isFinite(n) && n > 0;
const isObject = v => !!v && typeof v === "object" && !Array.isArray(v);
const findRarity = s => ORDER.find(k => normalise(k) === normalise(s).replace(/ /g, ""));

function checkItem(item) {
  const bad = [], check = (ok, msg) => { if (!ok) bad.push(msg); };
  if (!isObject(item)) return ["\"item\" is missing"];
  if (item.uuid) return typeof item.uuid === "string" ? [] : ["\"uuid\" should be text"];
  const span = (d, what) => d === undefined || check(positive(d?.value) && UNITS.includes(d?.unit), `${what} needs a value and a unit (${UNITS.join(", ")})`);
  check(typeof item.text === "string" && item.text.trim(), "\"item\" needs a \"uuid\" or some \"text\"");
  check(TYPES.includes(item.type ?? "potion"), `item type should be ${TYPES.join(", ")}`);
  check(TARGETS.includes(item.target ?? "self"), `target should be ${TARGETS.join(", ")}`);
  check(ACTIONS.includes(item.activation?.type ?? item.activation ?? "action"), `activation should be ${ACTIONS.join(", ")}`);
  check(item.price === undefined || (typeof item.price === "number" && item.price >= 0), "item price should be a number");
  if (item.area !== undefined) check(SHAPES.includes(item.area?.shape) && positive(item.area?.size), `area needs a shape (${SHAPES.join(", ")}) and a size`);
  if (item.save !== undefined) check(ABILITIES.includes(item.save?.ability) && positive(item.save?.dc), `save needs an ability (${ABILITIES.join(", ")}) and a dc`);
  if (item.heal !== undefined) check(isDice(item.heal), "heal should be dice, such as \"2d4 + 2\"");
  if (item.damage !== undefined) check(Array.isArray(item.damage) && item.damage.every(d => isDice(d?.formula) && DAMAGE.includes(d?.type)), "damage should be a list, each with a formula and a type");
  span(item.duration, "duration");
  if (item.effects !== undefined && !Array.isArray(item.effects)) bad.push("effects should be a list");
  else for (const e of item.effects ?? []) {
    span(e?.duration, "effect duration");
    check((e?.changes ?? []).every?.(c => typeof c?.key === "string" && CHANGES.includes(c?.type) && c.value !== undefined), "each effect change needs a key, a type and a value");
    check(Array.isArray(e?.statuses ?? []), "effect statuses should be a list");
  }
  return bad;
}

/** Read the text of a JSON file. Blank entries are skipped. */
export function parseImport(text) {
  let data;
  try { data = JSON.parse(String(text).replace(/^\uFEFF/, "")); }
  catch (e) { return { recipes: [], only: false, errors: [`This isn't valid JSON: ${e.message}`] }; }
  const rows = Array.isArray(data) ? data : data?.recipes;
  if (!Array.isArray(rows)) return { recipes: [], only: false, errors: ["The file needs a \"recipes\" list."] };
  const errors = [], recipes = [];
  rows.forEach((row, n) => {
    const name = typeof row?.name === "string" ? row.name.trim() : "";
    const given = Array.isArray(row?.ingredients) ? row.ingredients : [];
    const ingredients = given.map(i => typeof i === "string" ? { name: i, quantity: 1 } : i)
      .filter(i => isObject(i) && (Array.isArray(i.any) ? i.any.length : String(i.name ?? "").trim()));
    if (!name && !ingredients.length) return;
    const bad = [], label = name || `Recipe ${n + 1}`;
    const rarity = findRarity(row.rarity ?? "common");
    if (!name) bad.push("it has no name");
    if (!ingredients.length) bad.push("it has no ingredients");
    if (ingredients.some(i => !namesOf(i).every(x => typeof x === "string" && normalise(x)))) bad.push("an ingredient has no name");
    if (ingredients.some(i => !(Number.isInteger(i.quantity ?? 1) && (i.quantity ?? 1) > 0))) bad.push("ingredient quantities should be whole numbers");
    if (!rarity) bad.push(`"${row.rarity}" isn't a rarity`);
    const needs = row.needs ?? [];
    if (!Array.isArray(needs)) bad.push("\"needs\" should be a list");
    else for (const need of needs) if (!parseNeed(need)) bad.push(`it doesn't know the proficiency "${need}"`);
    if (!(Number.isInteger(row.makes ?? 1) && (row.makes ?? 1) > 0)) bad.push("\"makes\" should be a whole number");
    for (const key of ["days", "hours", "cost"]) if (row[key] != null && !(typeof row[key] === "number" && row[key] >= 0)) bad.push(`"${key}" should be a number`);
    bad.push(...checkItem(row.item));
    if (recipes.some(r => same(r, { name }))) bad.push("there's another recipe with that name in the file");
    if (bad.length) errors.push(...bad.map(b => `${label}: ${b}.`));
    else {
      const keep = { name, rarity, ingredients: ingredients.map(i => ({ ...(i.any ? { any: i.any } : { name: i.name }), quantity: i.quantity ?? 1 })), needs, item: row.item };
      for (const key of ["makes", "days", "hours", "cost", "site", "note"]) if (row[key]) keep[key] = row[key];
      recipes.push(keep);
    }
  });
  if (!recipes.length && !errors.length) errors.push("There are no recipes in this file yet.");
  return { recipes, only: data.onlyUseTheseRecipes === true, errors };
}
