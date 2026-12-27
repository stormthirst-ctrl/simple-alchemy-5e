# Simple Alchemy 5e

Players brew their own potions in **D&D 5e** on Foundry VTT, from the ingredients in their inventory.

- Click the flask in the token controls to see what your character can make.
- Click **Brew**. The ingredients are used up and the potion appears in the inventory, ready to drink.
- 46 recipes built in, and you can add your own from a JSON file.
- Potions are ordinary dnd5e items with activities and active effects.
- Free, no dependencies, no other modules required.

## Works with Simple Harvest 5e

The built-in recipes use the parts from [Simple Harvest 5e](https://github.com/stormthirst-ctrl/simple-harvest-5e): one monster part and one measure of rat fat make one potion. You don't have to use it. Ingredients are matched by name, so any item called "Living marrow" will do.

## Recommended: Loot the Monster

If you want many more monster-part recipes, I recommend buying **Loot the Monster: A Hunter's Guide to the Monster Manual** by Immersive Adventures.

- [Loot the Monster on Kickstarter](https://www.kickstarter.com/projects/immersiveadventures/loot-the-monster-a-hunters-guide-to-the-monster-manual) (the book's official page)
- [StoryForge](https://www.storyforgerpg.com), the publisher's site

You can enter recipes from your own copy with a [JSON file](#adding-recipes). This module doesn't include anything from the book and isn't affiliated with its publisher.

> **Copyright:** You're welcome to use *Loot the Monster: A Hunter's Guide to the Monster Manual* as a reference, but the copyright owners ask that their copyright be respected. Please use your own copy, and don't share the book or files made from it.

## Requirements

- Foundry VTT v14
- dnd5e system 6.x (the built-in recipes make 2014 "legacy" potions)

## Installing

In Foundry: **Add-on Modules > Install Module**, paste this manifest URL and click Install:

```
https://github.com/stormthirst-ctrl/simple-alchemy-5e/releases/latest/download/module.json
```

Then enable **Simple Alchemy 5e** in your world.

## Brewing

1. In the token controls, click the flask.
2. Choose whose ingredients to use. Click a potion's name to see what it does.
3. Click **Brew**.

By default, players only see recipes they hold the main ingredient for, so they discover them as they go. GMs see everything.

- **Proficiency:** the brewer needs every tool and skill on the recipe. "Or" means either will do.
- **NPC brewers:** put names in the **Brewers who can help** setting, and players can choose them in the window. They know every tool and never fail.
- **Catalysts:** young dragon's blood doubles a brew up to Rare. Dragon heart's blood makes six times as much, up to Very rare.
- **Damaged parts** from Simple Harvest can't be used until they're combined.
- Nobody can brew while they're in a running combat.

A GM doesn't need to be logged in, unless potions take game time.

### With Argon - Combat HUD

If you use **Argon - Combat HUD (DND5E)**, player characters also get a **Brew** button in the HUD. It opens the same window for the character shown there. With Simple Harvest 5e, it sits under the **Harvest** button. Argon is optional.

## Settings

| Setting | Default |
| --- | --- |
| Recipes players can see | Only those they hold the main ingredient for |
| Require proficiency | On |
| Brewers who can help | None |
| DCs by rarity | Blank, so brewing always works. Five numbers turn on a tool check, and a failure ruins the ingredients |
| Charge the recipe's cost | On (the built-in recipes are free) |
| Potions take game time | Off. When on, potions arrive as the world clock moves on, and the GM can finish one early |
| Brew button in Argon Combat HUD | On (each player's own choice; only listed if Argon is active) |

## Adding recipes

1. In the module settings, click **Import from JSON**.
2. Click **Download template** and fill it in with any text editor. The template explains each field and has examples.
3. Open the same window again, choose your file and click **Import**.

```json
{
  "onlyUseTheseRecipes": false,
  "recipes": [
    {
      "name": "Potion of Flying",
      "rarity": "very rare",
      "ingredients": [{ "name": "Griffon Feather", "quantity": 3 }],
      "needs": ["Alchemist's Supplies or Herbalism Kit", "Arcana"],
      "days": 3,
      "cost": 100,
      "item": { "uuid": "Compendium.dnd5e.items.Item.eTNc8XPtvZNe3yQs" }
    }
  ]
}
```

- `item` either copies an item you already have, by its UUID, or describes a new one: text, healing, a save, damage and active effects.
- Your recipes are added to the built-in list. One with the same name as a built-in recipe replaces it.
- Set `onlyUseTheseRecipes` to `true` to switch the built-in list off.
- If anything in the file is wrong, nothing is imported and the window lists what to fix.
- Imported recipes are saved in the world. Import the file again in each new world.
- **Export all** saves every recipe in use to a file.

## Selling potions in shops

In the module settings, click **Create or update** next to **Potion compendium**. It makes a compendium called **Simple Alchemy Potions** with every potion on the recipe list, including the ones you imported, with prices and rarities.

- With [Simple Shops 5e](https://github.com/stormthirst-ctrl/simple-shops-5e) 1.8.1 or later, tick the compendium under **Item sources** in the Shop Generator. You can also drag potions from it onto any shop.
- Click the button again after importing recipes. Links from shops keep working.
- An update replaces changes you made to its potions, but keeps items you added yourself.
- The compendium belongs to the world, so make one in each world.

## For macro users

```js
const alchemy = game.modules.get("simple-alchemy-5e").api;
alchemy.openAlchemy();                             // same as the button
alchemy.openAlchemy(game.actors.getName("Bob"));   // for one character
alchemy.openImport();                              // GM: the import window
alchemy.buildPack();                               // GM: create or update the potion compendium
```

## Licence

MIT. See [LICENSE](LICENSE).

This is an unofficial fan project, not affiliated with or endorsed by Wizards of the Coast. Built-in potions are linked from the dnd5e system's own compendium, not copied.
