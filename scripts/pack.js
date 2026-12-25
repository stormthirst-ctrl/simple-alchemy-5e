/** GM: a compendium holding every potion on the recipe list, for shops, loot and dragging onto sheets. */
import { ID, resultData } from "./items.js";
import { allRecipes, esc } from "./rules.js";

const KEY = "potionPack", LABEL = "Simple Alchemy Potions";
let working = false;

/** The same recipe always gets the same item ID, so links in shops and journals survive an update. */
export function stableId(name) {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let id = "";
  for (let part = 0; id.length < 16; part++) {
    let h = 2166136261;
    for (const c of `${part}:${name}`) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
    for (let i = 0; i < 4; i++) { id += chars[h % 62]; h = Math.floor(h / 62); }
  }
  return id;
}

const findPack = () => game.packs.get(game.settings.get(ID, KEY))
  ?? game.packs.find(p => p.collection.startsWith("world.") && p.documentName === "Item" && p.title === LABEL);

/** Create the compendium, or bring it up to date. Items the GM added to it by hand are left alone. */
export async function buildPack() {
  if (!game.user.isGM) return ui.notifications.warn("Only a GM can make the potion compendium.");
  if (working) return;
  working = true;
  let pack, relock = false;
  try {
    ui.notifications.info("Making the potion compendium. This can take a moment.");
    // Get every item ready first, so nothing is replaced if something goes wrong.
    const items = [], missing = [];
    for (const recipe of allRecipes()) {
      try { items.push({ ...await resultData(recipe), _id: stableId(recipe.name) }); }
      catch (e) { console.warn(`${ID} |`, e); missing.push(recipe.name); }
    }
    pack = findPack();
    pack ??= await foundry.documents.collections.CompendiumCollection.createCompendium({ type: "Item", label: LABEL });
    await game.settings.set(ID, KEY, pack.collection);
    if (pack.locked) { await pack.configure({ locked: false }); relock = true; }

    const Item = pack.documentClass, where = { pack: pack.collection };
    const old = (await pack.getDocuments()).filter(d => d.getFlag(ID, "recipe") || items.some(i => i._id === d.id)).map(d => d.id);
    if (old.length) await Item.deleteDocuments(old, where);
    await Item.createDocuments(items, { ...where, keepId: true });

    ui.notifications.info(`${pack.title} now holds ${items.length} items.`);
    if (missing.length) ui.notifications.warn(`Left out because the item couldn't be found: ${missing.join(", ")}.`);
    return pack;
  } catch (e) {
    console.error(`${ID} |`, e);
    ui.notifications.error("The potion compendium couldn't be finished. See the console (F12) for the reason.");
  } finally {
    if (relock) await pack.configure({ locked: true });
    working = false;
  }
}

async function askAndBuild() {
  if (game.user.isGM && findPack()) {
    const yes = await foundry.applications.api.DialogV2.confirm({
      window: { title: "Update the potion compendium", icon: "fa-solid fa-book-atlas" },
      content: `<p>Bring <strong>${esc(findPack().title)}</strong> up to date with the recipe list? Changes you've made to its potions will be replaced. Items you added yourself are kept.</p>`,
      rejectClose: false
    });
    if (!yes) return;
  }
  return buildPack();
}

export function registerPack() {
  game.settings.register(ID, KEY, { scope: "world", config: false, type: String, default: "" });
  class PackMenu extends foundry.applications.api.ApplicationV2 {
    async render() { askAndBuild(); return this; }
  }
  game.settings.registerMenu(ID, "packMenu", {
    name: "Potion compendium", label: "Create or update", icon: "fa-solid fa-book-atlas", type: PackMenu, restricted: true,
    hint: "Puts every potion on the recipe list, including imported ones, into a compendium that shops can sell from. Click again after importing recipes."
  });
}
