/** A Brew button for Argon - Combat HUD, under Simple Harvest's button if it's there. Does nothing without Argon. */
import { ID } from "./items.js";
import { openAlchemy } from "./window.js";

const HARVEST = "simple-harvest-5e";
const harvestShown = () => !!game.modules.get(HARVEST)?.active
  && game.settings.settings.has(`${HARVEST}.argonButton`) && game.settings.get(HARVEST, "argonButton");

export function registerArgon() {
  Hooks.on("argonInit", CoreHUD => {
    if (game.system.id !== "dnd5e" || !game.settings.get(ID, "argonButton")) return;
    const { MAIN } = CoreHUD.ARGON;

    // Argon picks its templates by parent class name, so these must extend its classes directly.
    class BrewButton extends MAIN.BUTTONS.ActionButton {
      get label() { return "Brew"; }
      get icon() { return `modules/${ID}/icons/brew.svg`; }
      async _onLeftClick() { openAlchemy(this.actor); }
    }

    if (harvestShown()) {
      // Argon calls this each time Simple Harvest's panel is drawn. Stack the two buttons in its place.
      Hooks.on("renderHarvestPanelArgonComponent", async panel => {
        const harvest = panel._buttons?.[0];
        if (!harvest || harvest instanceof MAIN.BUTTONS.SplitButton) return;
        const pair = new MAIN.BUTTONS.SplitButton(harvest, new BrewButton());
        pair._parent = panel;
        panel._buttons = [pair, ...panel._buttons.slice(1)];
        harvest.element.replaceWith(pair.element);
        await pair.render();
      });
      return;
    }

    class AlchemyPanel extends MAIN.ActionPanel {
      get label() { return "Alchemy"; }
      async _getButtons() { return this.actor?.type === "character" ? [new BrewButton()] : []; }
    }
    CoreHUD.defineMainPanels([AlchemyPanel]);
  });
}
