/**
 * Simple Alchemy 5e: brew potions from the ingredients in a character's inventory.
 */
import { ID } from "./items.js";
import { registerArgon } from "./argon.js";
import { brew, checkBrews } from "./brew.js";
import { downloadTemplate, exportRecipes, importRecipes, loadImported, openImport, registerImport } from "./import.js";
import { buildPack, registerPack } from "./pack.js";
import { openAlchemy, watchChanges } from "./window.js";

Hooks.once("init", () => {
  const refresh = watchChanges();
  const add = (key, data) => game.settings.register(ID, key, { scope: "world", config: true, onChange: () => refresh(), ...data });
  add("recipesShown", {
    name: "Recipes players can see", type: String, default: "held",
    choices: { held: "Only those they hold the main ingredient for", all: "All of them" },
    hint: "GMs always see every recipe."
  });
  add("needProficiency", {
    name: "Require proficiency", type: Boolean, default: true,
    hint: "The brewer must be proficient with every tool and skill the recipe lists."
  });
  add("helpers", {
    name: "Brewers who can help", type: String, default: "",
    hint: "Names of NPCs who brew for the party, separated by commas. They know every tool and never fail."
  });
  add("dcs", {
    name: "DCs by rarity", type: String, default: "",
    hint: "Leave blank and brewing always works. For a tool check, enter five numbers for common to legendary, such as 10, 13, 16, 19, 22. A failure ruins the ingredients."
  });
  add("chargeGold", {
    name: "Charge the recipe's cost", type: Boolean, default: true,
    hint: "Takes the gold from the character whose ingredients are used."
  });
  add("useClock", {
    name: "Potions take game time", type: Boolean, default: false,
    hint: "When on, a potion arrives once the world clock has moved on by its brewing time. When off, it arrives at once and the time is only shown."
  });
  add("argonButton", {
    name: "Brew button in Argon Combat HUD", type: Boolean, default: true, scope: "client", requiresReload: true,
    config: !!game.modules.get("enhancedcombathud")?.active,
    hint: "Adds a Brew button to the HUD for player characters, under the Harvest button if you use Simple Harvest."
  });
  registerImport(refresh);
  registerPack();

  // For macros:  game.modules.get("simple-alchemy-5e").api.openAlchemy()
  game.modules.get(ID).api = { openAlchemy, brew, openImport, importRecipes, exportRecipes, downloadTemplate, buildPack };
});

Hooks.once("setup", registerArgon);

Hooks.once("ready", () => { loadImported(); checkBrews(); });
Hooks.on("updateWorldTime", () => checkBrews());

Hooks.on("getSceneControlButtons", controls => {
  const tools = controls.tokens?.tools;
  if (!tools) return;
  const name = "simple-alchemy";
  tools[name] = {
    name, title: "Brew potions", icon: "fa-solid fa-flask",
    order: Math.max(0, ...Object.values(tools).map(t => t.order ?? 0)) + 1,
    button: true, visible: true, onChange: () => openAlchemy()
  };
});
