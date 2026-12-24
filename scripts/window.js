/** The alchemy window. */
import { ID, buildItem } from "./items.js";
import { brew, brewing, finish, helpers, status } from "./brew.js";
import { RARITIES, allRecipes, esc, holdsMain, ingredientName, moneyText, normalise, timeText } from "./rules.js";

const { ApplicationV2 } = foundry.applications.api;

/** Characters this user can brew for, with the likeliest first. */
function characters() {
  const owned = [...game.actors].filter(a => a.type === "character" && a.isOwner && (!game.user.isGM || a.hasPlayerOwner));
  const first = [...(canvas.tokens?.controlled ?? []).map(t => t.actor), game.user.character].filter(a => a?.isOwner && a.type !== "group");
  return [...new Set([...first, ...owned])];
}

export class AlchemyWindow extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    id: "simple-alchemy", classes: ["simple-alchemy"],
    window: { title: "Alchemy", icon: "fa-solid fa-flask", resizable: true },
    position: { width: 640, height: 700 },
    actions: {
      brew(event, button) { this.brew(button); },
      about(event, button) { this.about(button); },
      finish(event, button) { finish(this.actor, [button.dataset.id]); }
    }
  };
  static open;

  search = "";
  onlyReady = false;
  helper = "";
  actor;

  async _renderHTML() {
    const choices = characters();
    if (this.actor && !choices.includes(this.actor)) choices.unshift(this.actor);
    this.actor ??= choices[0];
    if (!this.actor) return "<p>You need a character before you can brew anything.</p>";
    const hired = helpers();
    if (!hired.includes(this.helper)) this.helper = "";
    const items = [...this.actor.items];
    const showAll = game.user.isGM || game.settings.get(ID, "recipesShown") === "all";
    this.shown = allRecipes().filter(r => showAll || holdsMain(r, items));

    const option = (value, label, on) => `<option value="${esc(value)}"${on ? " selected" : ""}>${esc(label)}</option>`;
    const cooking = brewing(this.actor);
    const now = game.time.worldTime;
    return `
      <div class="sa-top">
        <label>Ingredients from <select name="actor">${choices.map(a => option(a.uuid, a.name, a === this.actor)).join("")}</select></label>
        ${hired.length ? `<label>Brewed by <select name="helper">${option("", this.actor.name, !this.helper)}${hired.map(h => option(h, h, h === this.helper)).join("")}</select></label>` : ""}
        <input type="search" name="search" placeholder="Search potions and ingredients" value="${esc(this.search)}">
        <label class="sa-check"><input type="checkbox" name="ready"${this.onlyReady ? " checked" : ""}> Only what can be brewed now</label>
      </div>
      ${cooking.length ? `<div class="sa-cooking"><strong>Brewing</strong>${cooking.map(b => `<div>${esc(b.name)}${b.made > 1 ? ` × ${b.made}` : ""}: ${this.left(b.ready - now)}
        ${game.user.isGM ? `<button type="button" data-action="finish" data-id="${esc(b.id)}">Finish now</button>` : ""}</div>`).join("")}</div>` : ""}
      <div class="sa-list">${this.shown.map((r, i) => this.row(r, i)).join("")}</div>
      <p class="sa-none" hidden>${this.shown.length ? "Nothing matches." : "There's nothing in the bag to brew with yet."}</p>`;
  }

  left(seconds) {
    if (seconds <= 0) return "ready soon";
    const hours = seconds / 3600;
    const say = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"} left`;
    return hours > 24 ? say(Math.ceil(hours / 24), "day") : say(Math.ceil(hours), "hour");
  }

  row(recipe, index) {
    const s = status(recipe, this.actor, { helper: this.helper });
    const parts = s.lines.map(l => `<span class="${l.ok ? "sa-have" : "sa-lack"}" title="${esc((l.ing.any ?? [l.ing.name]).join(", "))}">${l.need} × ${esc(ingredientName(l.ing))}</span>`).join(" ");
    const facts = [RARITIES[recipe.rarity], recipe.makes > 1 && `makes ${recipe.makes}`, s.cost && moneyText(s.cost / 100), timeText(recipe), (recipe.needs ?? []).join(" and ")].filter(Boolean);
    const words = normalise([recipe.name, ...recipe.ingredients.flatMap(i => i.any ?? [i.name])].join(" "));
    return `<div class="sa-recipe" data-index="${index}" data-words="${words}" data-ready="${s.can}">
      <div class="sa-body">
        <a class="sa-name" data-action="about" data-tooltip="What does it do?">${esc(recipe.name)}</a>
        <div class="sa-facts">${esc(facts.join(" · "))}</div>
        <div class="sa-parts">${parts}</div>
        ${recipe.note ? `<div class="sa-facts">${esc(recipe.note)}</div>` : ""}
        ${recipe.site ? `<div class="sa-facts">Can only be made at ${esc(recipe.site)}.</div>` : ""}
        <div class="sa-about" hidden></div>
      </div>
      <div class="sa-do">
        ${s.can && s.catalysts.length ? `<select name="catalyst"><option value="">No catalyst</option>${s.catalysts.map((c, i) => `<option value="${i}">${esc(c.name)} (× ${c.times})</option>`).join("")}</select>` : ""}
        <button type="button" data-action="brew"${s.can ? "" : ` disabled title="${esc(s.problems.join(". "))}"`}><i class="fa-solid fa-flask"></i> Brew</button>
        ${s.can ? "" : `<div class="sa-why">${esc(s.problems.join(". "))}</div>`}
      </div>
    </div>`;
  }

  _replaceHTML(html, content) {
    const top = content.querySelector(".sa-list")?.scrollTop ?? 0;
    const typing = content.contains(document.activeElement) && document.activeElement.name === "search";
    content.innerHTML = html;
    const on = (name, type, fn) => content.querySelector(`[name="${name}"]`)?.addEventListener(type, fn);
    on("actor", "change", async e => { this.actor = await fromUuid(e.target.value); this.render(); });
    on("helper", "change", e => { this.helper = e.target.value; this.render(); });
    on("search", "input", e => { this.search = e.target.value; this.filter(); });
    on("ready", "change", e => { this.onlyReady = e.target.checked; this.filter(); });
    this.filter();
    const list = content.querySelector(".sa-list");
    if (list) list.scrollTop = top;
    if (typing) {
      const box = content.querySelector("[name=search]");
      box?.focus(); box?.setSelectionRange?.(this.search.length, this.search.length);
    }
  }

  filter() {
    const words = normalise(this.search).split(" ").filter(Boolean);
    let seen = 0;
    for (const row of this.element.querySelectorAll(".sa-recipe")) {
      const show = words.every(w => row.dataset.words.includes(w)) && (!this.onlyReady || row.dataset.ready === "true");
      row.hidden = !show;
      if (show) seen++;
    }
    const none = this.element.querySelector(".sa-none");
    if (none) none.hidden = seen > 0;
  }

  async brew(button) {
    const row = button.closest(".sa-recipe"), recipe = this.shown[row.dataset.index];
    const pick = row.querySelector("[name=catalyst]")?.value;
    const catalyst = pick ? status(recipe, this.actor, { helper: this.helper }).catalysts[pick] : null;
    button.disabled = true;
    await brew(recipe, this.actor, { helper: this.helper, catalyst });
    this.render();
  }

  /** Show or hide what a potion does. */
  async about(link) {
    const row = link.closest(".sa-recipe"), box = row.querySelector(".sa-about"), recipe = this.shown[row.dataset.index];
    if (box.dataset.done) { box.hidden = !box.hidden; return; }
    box.dataset.done = "1";
    const item = recipe.item.uuid ? await fromUuid(recipe.item.uuid) : null;
    const text = recipe.item.uuid ? item?.system.description.value ?? "<p>This item can't be found.</p>" : buildItem(recipe).system.description.value;
    const Editor = foundry.applications.ux.TextEditor.implementation;
    box.innerHTML = await Editor.enrichHTML(text, { secrets: false, relativeTo: item ?? this.actor, rollData: this.actor.getRollData() });
    box.hidden = false;
  }

  _onClose(options) { super._onClose?.(options); if (AlchemyWindow.open === this) AlchemyWindow.open = null; }
}

/** Open the window. A selected token's character is chosen first. */
export function openAlchemy(actor) {
  const app = AlchemyWindow.open ??= new AlchemyWindow();
  app.actor = actor ?? characters()[0];
  app.render({ force: true });
  return app;
}

/** Keep an open window up to date when the bag, purse or clock changes. */
export function watchChanges() {
  let timer;
  const refresh = actor => {
    const app = AlchemyWindow.open;
    if (!app?.rendered || (actor && actor !== app.actor)) return;
    clearTimeout(timer);
    timer = setTimeout(() => AlchemyWindow.open?.rendered && AlchemyWindow.open.render(), 100);
  };
  for (const hook of ["createItem", "updateItem", "deleteItem"]) Hooks.on(hook, item => item.parent && refresh(item.parent));
  Hooks.on("updateActor", refresh);
  return refresh;
}
