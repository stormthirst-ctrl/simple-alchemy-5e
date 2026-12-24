/**
 * Built-in recipes: one Simple Harvest part and one measure of rat fat make one potion from the
 * system's own (2014 rules) compendium. [potion, rarity, item id, tools, parts that work]
 */
const HERB = "Herbalism Kit or Alchemist's Supplies", ALCH = "Alchemist's Supplies or Herbalism Kit", POIS = "Poisoner's Kit";
const LIST = [
  ["Potion of Healing", "common", "ytlsBjYsZ7OBSEBs", HERB, ["Skin slime", "Full blood-sac", "Regrowing tail-tip"]],
  ["Potion of Climbing", "common", "aMnWi1WXWpxRHq4r", ALCH, ["Sticky foot-pads"]],
  ["Antitoxin", "common", "Fc6UfFNOnW80XMzi", HERB, ["Centipede venom gland"]],
  ["Alchemist's Fire", "common", "FvNOwWbh5FXyX4xe", "Alchemist's Supplies", ["Light gland", "Ember heart"]],
  ["Acid (vial)", "common", "Sx5E6utixHdAbGNb", "Alchemist's Supplies", ["Jar of live ooze"]],
  ["Basic Poison", "common", "eVbPkYjpl29RE2uW", POIS, ["Wasp venom sac"]],
  ["Potion of Greater Healing", "uncommon", "L887NdWEP5NqHCrQ", HERB, ["Dividing membrane"]],
  ["Restorative Ointment", "uncommon", "VmcgAIsRCyrjBguC", HERB, ["Tentacle mucus"]],
  ["Crawler Mucus", "uncommon", "B018Yhz1M7Np8JCW", POIS, ["Tentacle mucus"]],
  ["Oil of Slipperiness", "uncommon", "FIDyR0kZnxGy7bj8", ALCH, ["Outer jelly"]],
  ["Potion of Water Breathing", "uncommon", "CAZMwFBWp9VC0ZCg", ALCH, ["Live gills", "Flask of living water"]],
  ["Potion of Necrotic Resistance", "uncommon", "xw99pcqPBVwtMOLw", ALCH, ["Walking bone"]],
  ["Potion of Fire Resistance", "uncommon", "Jj4iFQQGvckx8Wsj", ALCH, ["Fire gland", "Elemental ember"]],
  ["Potion of Cold Resistance", "uncommon", "34YKlIJVVWLeBv7R", ALCH, ["Unmelted core", "Yeti fat"]],
  ["Potion of Acid Resistance", "uncommon", "zgZkJAyFAfYmyn11", ALCH, ["Acid gland", "Black pudding skin"]],
  ["Potion of Poison Resistance", "uncommon", "f5chGcpQCi1HYPQw", ALCH, ["Scorpion venom sac"]],
  ["Serpent Venom", "uncommon", "TQRezUN0WtdZX5ae", POIS, ["Snake venom"]],
  ["Potion of Lightning Resistance", "uncommon", "8MPnSrvEeZhPhtTi", ALCH, ["Heart-root"]],
  ["Potion of Thunder Resistance", "uncommon", "zBX8LLC2CjC89Dzl", ALCH, ["Ear membrane"]],
  ["Potion of Force Resistance", "uncommon", "kKGJjVVlJVoakWgQ", ALCH, ["Rune-plate"]],
  ["Potion of Psychic Resistance", "uncommon", "c0luemOP0iW8L23R", ALCH, ["Brain membrane"]],
  ["Potion of Animal Friendship", "uncommon", "nXWevqtV6p484N59", ALCH, ["Musk gland"]],
  ["Potion of Growth", "uncommon", "gTRFQLdVD1gsKtPi", ALCH, ["Growth gland"]],
  ["Potion of Hill Giant Strength", "uncommon", "mhFBTY0egW8AeCHe", ALCH, ["Hill giant nail"]],
  ["Potion of Superior Healing", "rare", "5m9ErO9In8Uc5yyf", HERB, ["Living marrow"]],
  ["Oil of Etherealness", "rare", "Xbq8CyXSRV358SfP", ALCH, ["Phasing silk gland"]],
  ["Potion of Gaseous Form", "rare", "bqZ6NTLDCUB98YjV", ALCH, ["Bottled gale"]],
  ["Potion of Clairvoyance", "rare", "bAyr7j5Peq9wIJTa", ALCH, ["Basilisk eye"]],
  ["Potion of Diminution", "rare", "HY8duCwmvlXOruTG", ALCH, ["Unset flesh"]],
  ["Potion of Mind Reading", "rare", "Ct9LR9Ft1FG4a6Y1", ALCH, ["Telepathic lobe"]],
  ["Potion of Heroism", "rare", "wNKYbKYwOHbA7SH8", ALCH, ["Bulette heart", "Chimera heart"]],
  ["Wyvern Poison", "rare", "tJC6SG4kAO2Vt4Qd", POIS, ["Wyvern stinger"]],
  ["Potion of Stone Giant Strength", "rare", "4ZiJsDTRA1GgcWKP", ALCH, ["Stone giant nail"]],
  ["Potion of Frost Giant Strength", "rare", "TevMHicE3A70AlmP", ALCH, ["Frost giant nail"]],
  ["Potion of Fire Giant Strength", "rare", "bEZOY6uvHRweMM56", ALCH, ["Fire giant nail"]],
  ["Potion of Supreme Healing", "veryRare", "JFiSlgcm3uSSBM5t", HERB, ["Hydra heart's blood"]],
  ["Potion of Invisibility", "veryRare", "rTn4p9nJr4Aq2GPB", ALCH, ["Displacer hide", "Stalker's last breath"]],
  ["Oil of Sharpness", "veryRare", "C0MNXWA81ufzGlp5", ALCH, ["Iron horn-tip", "Umber hulk mandible"]],
  ["Potion of Speed", "veryRare", "ctKfjHjk9gs9UtZI", ALCH, ["Heat gland"]],
  ["Potion of Flying", "veryRare", "eTNc8XPtvZNe3yQs", ALCH, ["Flight feather"]],
  ["Purple Worm Poison", "veryRare", "PWUGVaKaYHkvNMDr", POIS, ["Purple worm stinger"]],
  ["Potion of Cloud Giant Strength", "veryRare", "lAcTZgNtpmks2Mo5", ALCH, ["Cloud giant nail"]],
  ["Potion of Storm Giant Strength", "legendary", "1KMSpOSU0EliUBm2", ALCH, ["Storm giant nail"]],
  ["Universal Solvent", "legendary", "MAwoj2suj6cvb9Ti", ALCH, ["Purple worm bile"]]
];
const DAYS = { common: 1 / 3, uncommon: 1 / 3, rare: 1, veryRare: 3, legendary: 3 };

export const RECIPES = [
  ...LIST.map(([name, rarity, id, needs, parts]) => ({
    name, rarity, needs: [needs], days: DAYS[rarity],
    ingredients: [parts.length > 1 ? { any: parts, quantity: 1 } : { name: parts[0], quantity: 1 }, { name: "Rat fat", quantity: 1 }],
    item: { uuid: `Compendium.dnd5e.items.Item.${id}` }
  })),
  {
    name: "Oil of Living Flesh", rarity: "rare", needs: [ALCH], days: 1,
    ingredients: [{ name: "Gullet oil", quantity: 1 }, { name: "Rat fat", quantity: 1 }],
    item: {
      type: "potion", price: 500, img: "icons/consumables/potions/potion-jar-corked-green.webp", target: "touch",
      text: "Poured over a petrified creature as an action. The stone softens, and the creature is no longer petrified."
    }
  },
  {
    name: "Rust Dust", rarity: "uncommon", needs: ["Alchemist's Supplies"], days: 1 / 3,
    ingredients: [{ name: "Rust antennae", quantity: 1 }],
    item: {
      type: "wondrous", price: 100, img: "icons/commodities/materials/powder-red-green-yellow.webp", target: "object",
      text: "Thrown as an action onto one nonmagical iron or steel lock, chain or weapon within 5 feet. It crumbles to rust."
    }
  }
];

/** Added to a brew, these multiply what it makes. One is used up. */
export const CATALYSTS = [
  { name: "Young dragon's blood", times: 2, upTo: "rare" },
  { name: "Dragon heart's blood", times: 6, upTo: "veryRare" }
];
