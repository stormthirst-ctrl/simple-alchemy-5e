/** Turning a recipe's result into a real dnd5e item. */
import { esc } from "./rules.js";

export const ID = "simple-alchemy-5e";
const ABILITIES = { str: "Strength", dex: "Dexterity", con: "Constitution", int: "Intelligence", wis: "Wisdom", cha: "Charisma" };
const newId = () => foundry.utils.randomID();
const plural = { turn: "turns", round: "rounds", minute: "minutes", hour: "hours", day: "days" };

function effectData(effect, item, name, img) {
  const { value, unit } = effect.duration ?? {};
  return {
    _id: newId(), name: effect.name || name, type: "base", img, transfer: false, disabled: false,
    description: `<p>${item.text}</p>`,
    statuses: effect.statuses ?? [],
    duration: unit
      ? { value, units: plural[unit], expiry: unit === "turn" ? "turnEnd" : "turnStart", expired: false }
      : { value: null, units: "seconds", expiry: null, expired: false },
    system: {
      changes: (effect.changes ?? []).map(c => ({ key: c.key, type: c.type, value: c.value, phase: "initial", priority: null })),
      magical: true, rider: { statuses: [] }
    }
  };
}

const formula = (dice, type) => ({
  number: null, denomination: null, bonus: "", types: [type], custom: { enabled: true, formula: dice },
  scaling: { mode: "", number: null, formula: "" }
});

/** Item data for a recipe described in the file rather than taken from a compendium. */
export function buildItem(recipe) {
  const it = recipe.item, name = recipe.name;
  const type = it.type ?? "potion";
  const img = it.img || "icons/consumables/potions/bottle-round-corked-blue.webp";
  const effects = (it.effects ?? []).map(e => effectData(e, it, name, img));
  const longest = it.duration ?? it.effects?.[0]?.duration;
  const target = it.target ?? "self";
  const kind = it.save ? "save" : it.heal ? "heal" : it.damage ? "damage" : "utility";
  const act = typeof it.activation === "object" ? it.activation : { type: it.activation ?? "action", value: 1 };
  const activity = {
    _id: newId(), type: kind, name: "Use", sort: 0,
    activation: { type: act.type, value: act.value ?? 1, condition: "", override: false },
    consumption: { targets: [{ type: "itemUses", target: "", value: "1", scaling: {} }], scaling: { allowed: false, max: "" }, spellSlot: true },
    duration: { concentration: false, value: longest ? String(longest.value) : "", units: longest?.unit ?? "inst", special: "", override: false },
    effects: effects.map(e => ({ _id: e._id, level: {}, ...(kind === "save" ? { onSave: false } : {}) })),
    range: it.range ? { value: String(it.range), units: "ft", special: "", override: false }
      : { units: target === "self" || target === "area" ? "self" : "touch", special: "", override: false },
    target: {
      template: { count: "", contiguous: false, type: it.area?.shape ?? "", size: it.area ? String(it.area.size) : "", width: "", height: "", units: "ft" },
      affects: { count: target === "touch" || target === "object" ? "1" : "", type: { self: "self", touch: "creature", object: "object", area: "creature" }[target], choice: false, special: "" },
      prompt: true, override: false
    }
  };
  if (it.save) activity.save = { ability: [it.save.ability], dc: { calculation: "", formula: String(it.save.dc) } };
  if (it.heal) activity.healing = formula(it.heal, "healing");
  if (it.damage) {
    activity.damage = { parts: it.damage.map(d => formula(d.formula, d.type)) };
    if (it.save) activity.damage.onSave = it.save.half ? "half" : "none";
  }
  const save = it.save ? `<p><strong>Save:</strong> DC ${it.save.dc} ${ABILITIES[it.save.ability]}</p>` : "";
  const source = typeof it.source === "string" ? it.source : "";
  return {
    name, type: "consumable", img, effects,
    system: {
      description: { value: `<p>${it.text}</p>${save}${source ? `<p><em>${esc(source)}</em></p>` : ""}`, chat: "" },
      source: { custom: source, rules: "2014" },
      type: { value: type, subtype: "" },
      quantity: 1, weight: { value: it.weight ?? 0.5, units: "lb" },
      price: it.price < 1 ? { value: Math.round(it.price * 10), denomination: "sp" } : { value: Math.round(it.price ?? 0), denomination: "gp" },
      rarity: recipe.rarity, identified: true, properties: ["mgc"],
      uses: { max: String(it.uses ?? 1), spent: 0, recovery: [], autoDestroy: true },
      activities: { [activity._id]: activity }
    }
  };
}

/** Item data for any recipe, ready to add to an actor. Throws if a linked item can't be found. */
export async function resultData(recipe, quantity = 1) {
  let data;
  if (recipe.item.uuid) {
    const source = await fromUuid(recipe.item.uuid);
    if (!source) throw new Error(`The item for ${recipe.name} can't be found (${recipe.item.uuid}).`);
    data = game.items.fromCompendium?.(source, { clearFolder: true }) ?? source.toObject();
    delete data._id;
  } else data = buildItem(recipe);
  data.system.quantity = quantity;
  foundry.utils.setProperty(data, `flags.${ID}.recipe`, recipe.name);
  return data;
}

/** Add brewed items, topping up an unused stack of the same thing. */
export async function giveItem(actor, data) {
  const made = data.flags[ID].recipe;
  const stack = actor.items.find(i => i.flags?.[ID]?.recipe === made && i.name === data.name && !i.system.container && !i.system.uses?.spent);
  if (stack) return stack.update({ "system.quantity": (Number(stack.system.quantity) || 0) + data.system.quantity });
  return actor.createEmbeddedDocuments("Item", [data]);
}
