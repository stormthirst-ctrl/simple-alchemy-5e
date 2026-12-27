/** GM: add recipes from a JSON file, or save the current ones to a file. */
import { ID } from "./items.js";
import { NEED_NAMES, RARITIES, allRecipes, esc, mergeRecipes, parseImport, setImported } from "./rules.js";

const KEY = "imported";
const saved = () => game.settings.get(ID, KEY);
const label = n => `${n} recipe${n === 1 ? "" : "s"}`;

/** The example file. The blank recipe is skipped, so it can be left in. */
export const TEMPLATE = {
  help: {
    howTo: "Fill in the blank entry under \"recipes\", and copy it for each recipe. Then import this file from the module settings. This help section is ignored.",
    name: "What the potion is called. If it matches a recipe already on the list, yours replaces it.",
    rarity: Object.values(RARITIES).map(r => r.toLowerCase()).join(", "),
    ingredients: "Items the brewer must have, matched by name. Put the main one first: players see a recipe once they hold it. * stands for any words, as in \"* Dragon Scale\". Use \"any\" with a list where one of several will do.",
    needs: `Optional. Proficiencies, all of them required. Use "or" for a choice. Known names: ${NEED_NAMES.join(", ")}.`,
    makes: "Optional. How many it makes.",
    daysHoursCost: "Optional. \"days\" or \"hours\" to brew, and \"cost\" in gp.",
    site: "Optional. The one place it can be made. Players have to ask the GM to brew it.",
    note: "Optional. A line shown under the recipe.",
    item: "Either { \"uuid\": \"...\" } to copy an item you already have (right-click its ID in the sheet header), or a description like the second example.",
    examples: [
      { name: "Potion of Flying", rarity: "very rare", ingredients: [{ name: "Griffon Feather", quantity: 3 }], needs: ["Alchemist's Supplies or Herbalism Kit", "Arcana"], days: 3, cost: 100, item: { uuid: "Compendium.dnd5e.items.Item.eTNc8XPtvZNe3yQs" } },
      {
        name: "Bottled Courage", rarity: "common", ingredients: [{ any: ["Lion Heart", "Bear Heart"], quantity: 1 }, { name: "Strong Ale", quantity: 1 }], needs: ["Brewer's Supplies"], makes: 2, hours: 1,
        item: {
          type: "potion", price: 50, img: "icons/consumables/potions/bottle-round-corked-red.webp", activation: "bonus", target: "self",
          text: "You can't be frightened for 1 hour, and gain 1d4 hit points.", heal: "1d4",
          effects: [{ duration: { value: 1, unit: "hour" }, changes: [{ key: "system.traits.ci.value", type: "add", value: "frightened" }], statuses: [] }]
        }
      },
      {
        name: "Stink Flask", rarity: "common", ingredients: [{ name: "Stink Gland", quantity: 1 }],
        item: {
          type: "wondrous", text: "Throw it as an action. Creatures in the cloud make a Constitution save or are poisoned for 1 minute.", target: "area", range: 30,
          area: { shape: "sphere", size: 10 }, save: { ability: "con", dc: 12, half: false }, damage: [{ formula: "1d4", type: "poison" }],
          effects: [{ duration: { value: 1, unit: "minute" }, statuses: ["poisoned"] }]
        }
      }
    ]
  },
  onlyUseTheseRecipes: false,
  recipes: [{ name: "", rarity: "common", ingredients: [{ name: "", quantity: 1 }], needs: [], makes: 1, hours: 1, cost: 0, item: { uuid: "" } }]
};

const download = (data, name) => (foundry.utils.saveDataToFile ?? globalThis.saveDataToFile)(JSON.stringify(data, null, 2), "application/json", name);
export const downloadTemplate = () => download(TEMPLATE, "simple-alchemy-template.json");
export const exportRecipes = () => download({ onlyUseTheseRecipes: true, recipes: allRecipes() }, "simple-alchemy-recipes.json");

/** Check and save the text of a JSON file. Nothing is saved if anything in it is wrong. */
export async function importRecipes(text, { replace = false } = {}) {
  const { recipes, only, errors } = parseImport(text);
  if (!game.user.isGM) errors.unshift("Only a GM can import recipes.");
  if (errors.length) return { count: 0, errors };
  await game.settings.set(ID, KEY, { recipes: replace ? recipes : mergeRecipes(saved().recipes, recipes), only });
  return { count: recipes.length, errors };
}

export async function openImport() {
  if (!game.user.isGM) return ui.notifications.warn("Only a GM can import recipes.");
  let errors = [];
  while (true) {
    const have = saved().recipes.length;
    const problems = errors.length ? `<p><strong>Nothing was imported. Fix these and try again:</strong></p>
      <ul>${errors.slice(0, 10).map(e => `<li>${esc(e)}</li>`).join("")}${errors.length > 10 ? `<li>and ${errors.length - 10} more</li>` : ""}</ul>` : "";
    const buttons = [
      { action: "import", label: "Import", icon: "fa-solid fa-file-import", default: true,
        callback: (event, button) => ({ file: button.form.elements.file.files[0], replace: button.form.elements.mode?.value === "replace" }) },
      { action: "template", label: "Download template", icon: "fa-solid fa-download" },
      { action: "export", label: "Export all", icon: "fa-solid fa-file-export" }
    ];
    if (have) buttons.push({ action: "clear", label: "Remove imported", icon: "fa-solid fa-trash" });
    buttons.push({ action: "cancel", label: "Close" });
    const result = await foundry.applications.api.DialogV2.wait({
      window: { title: "Import recipes", icon: "fa-solid fa-file-import" },
      classes: ["simple-alchemy-import"], position: { width: 640 },
      content: `<p>Add your own recipes from a JSON file. Download the template to see how to lay it out.</p>
        <p><small>You're welcome to use <a href="https://www.kickstarter.com/projects/immersiveadventures/loot-the-monster-a-hunters-guide-to-the-monster-manual" target="_blank" rel="noopener"><em>Loot the Monster: A Hunter's Guide to the Monster Manual</em></a> as a reference, but the copyright owners ask that their copyright be respected. Please don't share the book or files made from it.</small></p>
        ${problems}
        <div class="form-group"><label>JSON file</label><input type="file" name="file" accept=".json,application/json"></div>
        ${have ? `<div class="form-group"><label>You've already imported ${label(have)}</label><select name="mode">
          <option value="add">Add to them</option><option value="replace">Replace them</option></select></div>` : ""}`,
      buttons, rejectClose: false
    });
    errors = [];
    if (result === "template") { downloadTemplate(); continue; }
    if (result === "export") { exportRecipes(); continue; }
    if (result === "clear") {
      await game.settings.set(ID, KEY, { recipes: [], only: false });
      return ui.notifications.info("Imported recipes removed. The built-in list is back to normal.");
    }
    if (!result?.file) {
      if (result && typeof result === "object") { errors = ["Choose a JSON file first."]; continue; }
      return;
    }
    const done = await importRecipes(await result.file.text(), { replace: result.replace });
    if (!done.errors.length) return ui.notifications.info(`${label(done.count)} imported.`);
    errors = done.errors;
  }
}

export function registerImport(refresh) {
  game.settings.register(ID, KEY, {
    scope: "world", config: false, type: Object, default: { recipes: [], only: false },
    onChange: value => { setImported(value); refresh(); }
  });
  // Foundry's settings menu can only open an application, so this one just opens the dialog.
  class ImportMenu extends foundry.applications.api.ApplicationV2 {
    async render() { openImport(); return this; }
  }
  game.settings.registerMenu(ID, "importMenu", {
    name: "Your own recipes", label: "Import from JSON", icon: "fa-solid fa-file-import", type: ImportMenu, restricted: true,
    hint: "Add recipes from a file. You can download a template to fill in."
  });
}

export const loadImported = () => setImported(saved());
