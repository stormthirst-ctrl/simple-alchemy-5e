/** Brewing: check, use up the ingredients, then hand over the potion now or when the world clock gets there. */
import { ID, giveItem, resultData } from "./items.js";
import { catalystsFor, dcFor, esc, hoursOf, missingNeeds, moneyText, parseNeed, pay, plan, purseCp, timeText, toCp } from "./rules.js";

const setting = key => game.settings.get(ID, key);
const proficient = actor => (kind, key) => (Number(actor.system[`${kind}s`]?.[key]?.value) || 0) >= 1;
const busy = new Set();

/** Names of hired or allied brewers, who know every tool. */
export const helpers = () => String(setting("helpers") ?? "").split(",").map(s => s.trim()).filter(Boolean);

/** Everything the window needs to know about one recipe for one character. */
export function status(recipe, actor, { helper = "", catalyst = null } = {}) {
  const items = [...actor.items];
  const used = plan(recipe, items, { catalyst });
  const missing = helper || !setting("needProficiency") ? [] : missingNeeds(recipe, proficient(actor));
  const cost = setting("chargeGold") ? toCp(recipe.cost) : 0;
  const problems = [];
  if (!used.ok) problems.push("Missing ingredients");
  if (missing.length) problems.push(`Needs ${missing.join(" and ")}`);
  if (purseCp(actor.system.currency) < cost) problems.push("Not enough gold");
  if (recipe.site && !game.user.isGM) problems.push("Ask your GM");
  return { ...used, missing, cost, problems, can: !problems.length, catalysts: catalystsFor(recipe, items) };
}

/** Uses the character's best way of meeting the first tool on the recipe. */
async function rollBrew(recipe, actor, dc) {
  const options = (recipe.needs ?? []).flatMap(n => parseNeed(n) ?? []);
  const has = proficient(actor), tools = options.filter(o => o.kind === "tool");
  const use = tools.find(o => has(o.kind, o.key)) ?? tools[0] ?? options[0] ?? { kind: "tool", key: "alchemist" };
  const rolls = use.kind === "tool" ? await actor.rollToolCheck({ tool: use.key, target: dc }) : await actor.rollSkill({ skill: use.key, target: dc });
  return rolls?.[0]?.total ?? null;
}

const say = (actor, content) => ChatMessage.create({ speaker: ChatMessage.getSpeaker({ actor }), content });

/** Returns true if the brew was started or finished, false if nothing was used up. */
export async function brew(recipe, actor, { helper = "", catalyst = null } = {}) {
  if (!actor?.isOwner) return false;
  if (busy.has(actor.uuid)) return false;
  busy.add(actor.uuid);
  try {
    const stop = why => { ui.notifications.warn(why); return false; };
    let now = status(recipe, actor, { helper, catalyst });
    if (!now.can) return stop(`${actor.name} can't brew ${recipe.name}: ${now.problems.join(", ").toLowerCase()}.`);
    if (game.combat?.started && game.combat.combatants?.some(c => c.actor?.uuid === actor.uuid)) return stop("There's no time to brew in the middle of a fight.");

    // Get the finished item first, so a broken recipe never costs anyone their ingredients.
    const made = (recipe.makes ?? 1) * (catalyst?.times ?? 1);
    let data;
    try { data = await resultData(recipe, made); } catch (e) { return stop(e.message); }

    const who = helper || actor.name;
    const dc = helper ? 0 : dcFor(recipe.rarity, setting("dcs"));
    const total = dc ? await rollBrew(recipe, actor, dc) : null;
    if (dc && total === null) return false;
    now = status(recipe, actor, { helper, catalyst });
    if (!now.can) return stop(`${actor.name} no longer has what ${recipe.name} needs.`);

    const updates = [], remove = [];
    const taken = new Map();
    for (const [item, n] of now.lines.flatMap(l => l.use)) taken.set(item, (taken.get(item) ?? 0) + n);
    for (const [item, n] of taken) {
      const left = Number(item.system.quantity) - n;
      if (left > 0) updates.push({ _id: item.id, "system.quantity": left }); else remove.push(item.id);
    }
    if (now.cost) await actor.update({ "system.currency": pay(actor.system.currency, now.cost) });
    if (updates.length) await actor.updateEmbeddedDocuments("Item", updates);
    if (remove.length) await actor.deleteEmbeddedDocuments("Item", remove);

    const spent = [now.cost && moneyText(now.cost / 100), timeText(recipe)].filter(Boolean).join(", ");
    const tail = spent ? ` <em>(${esc(spent)})</em>` : "";
    if (dc && total < dc) {
      await say(actor, `<p>${esc(who)} tries to brew <strong>${esc(recipe.name)}</strong>, and it goes wrong. The ingredients are ruined.${tail}</p>`);
      return true;
    }
    const label = `<strong>${esc(data.name)}</strong>${made > 1 ? ` × ${made}` : ""}`;
    const hours = hoursOf(recipe);
    if (setting("useClock") && hours && !actor.isToken) {
      const ready = game.time.worldTime + Math.round(hours * 3600);
      await actor.setFlag(ID, "brewing", [...brewing(actor), { id: foundry.utils.randomID(), name: data.name, made, ready, data }]);
      await say(actor, `<p>${esc(who)} starts brewing ${label}.${tail}</p>`);
    } else {
      await giveItem(actor, data);
      await say(actor, `<p>${esc(who)} brews ${label}.${tail}</p>`);
    }
    return true;
  } finally { busy.delete(actor.uuid); }
}

/* ---------------- brews in progress ---------------- */

export const brewing = actor => actor?.getFlag(ID, "brewing") ?? [];

/** Hand over these brews. */
export async function finish(actor, ids) {
  const all = brewing(actor), done = all.filter(b => ids.includes(b.id));
  if (!done.length) return;
  await actor.setFlag(ID, "brewing", all.filter(b => !ids.includes(b.id)));
  for (const b of done) {
    await giveItem(actor, b.data);
    await say(actor, `<p><strong>${esc(b.name)}</strong>${b.made > 1 ? ` × ${b.made}` : ""} is ready for ${esc(actor.name)}.</p>`);
  }
}

let checking = Promise.resolve();
/** One GM hands over whatever is due. Runs one check at a time, so nothing is given twice. */
export function checkBrews() {
  if (!game.users.activeGM?.isSelf) return checking;
  return checking = checking.then(async () => {
    for (const actor of game.actors) {
      const due = brewing(actor).filter(b => b.ready <= game.time.worldTime).map(b => b.id);
      if (due.length) await finish(actor, due);
    }
  }).catch(e => console.error(`${ID} |`, e));
}
