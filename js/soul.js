/* Procopton — a collection of lines that are good for the soul. Add your own, read them whenever you need. */
window.P = window.P || {};
(function () {
  const h = P.h;

  P.getSoul = () => P.kv.get("soul", []);
  P.saveSoul = (list) => P.kv.set("soul", list);
  P.soulTitle = async () => (await P.kv.get("soulTitle", "")) || "Words for the soul";

  /* Paste one or many. A blank line separates entries; a last line or ending like "— Seneca" becomes who said it. */
  P.parseSoul = function parseSoul(text) {
    return text.split(/\n\s*\n/).map((chunk) => {
      let t = chunk.trim(), by = "";
      const lines = t.split("\n");
      const last = lines[lines.length - 1].trim();
      if (lines.length > 1 && /^[—–-]{1,2}\s*\S/.test(last)) { by = last.replace(/^[—–-]{1,2}\s*/, ""); t = lines.slice(0, -1).join("\n").trim(); }
      else { const m = t.match(/^([\s\S]*[.!?"”’'])\s*[—–]\s*([^—–\n]{2,60})$/) || t.match(/^([\s\S]*[.!?"”’'])\s+-\s+([^\n-]{2,60})$/); if (m) { t = m[1].trim(); by = m[2].trim(); } }
      t = t.replace(/^["“”']+|["“”']+$/g, "").trim();
      return t ? { id: P.uid(), text: t, by, added: new Date().toISOString() } : null;
    }).filter(Boolean);
  };

  const pick = (list, not) => { if (!list.length) return null; if (list.length === 1) return list[0]; let x; do { x = list[Math.floor(Math.random() * list.length)]; } while (not && x.id === not.id); return x; };
  P.soulOfDay = (list) => (list.length ? list[P.dayOfYear() % list.length] : null);

  function entryView(e, cls) {
    return h("figure", { class: "quote soul-q" + (cls ? " " + cls : "") }, h("blockquote", null, e.text), e.by ? h("figcaption", null, e.by) : null);
  }
  P.soulEntryView = entryView;

  P.soulBlock = async function soulBlock() {
    const list = (await P.getSoul()).slice().sort((a, b) => (a.added < b.added ? 1 : -1));
    const title = await P.soulTitle();
    const block = h("section", { class: "block why-block why-soul" });
    const renameBtn = h("button", { type: "button", class: "icon-btn", "aria-label": "Rename " + title, onclick: () => rename() }, P.svg(P.icons.edit));
    block.append(h("div", { class: "block-head" }, h("h2", { class: "block-title" }, title), renameBtn));

    if (!list.length) {
      block.append(h("p", { class: "q-help" }, "Lines that steady you. Things you’ve read, heard, or worked out for yourself. Save them here and read them whenever you need."),
        h("div", { class: "row" }, P.btn("Add the first one", () => P.addSoul(), "small outline")));
      return block;
    }
    let cur = pick(list);
    const feature = h("div", { class: "soul-feature" }, entryView(cur, "big"));
    const another = h("button", { type: "button", class: "text-btn", onclick: () => { cur = pick(list, cur); feature.replaceChildren(entryView(cur, "big")); P.buzz(8); } }, "Another one");
    block.append(feature,
      h("div", { class: "row soul-actions" }, list.length > 1 ? another : null,
        P.btn(`Read all ${list.length}`, () => P.readSoul(list, true), "small outline"),
        P.btn("Add", () => P.addSoul(), "small ghost")));

    let open = false;
    const items = h("div", { class: "soul-list" });
    const toggle = h("button", { type: "button", class: "text-btn muted", onclick: () => { open = !open; paint(); } });
    const paint = () => {
      items.replaceChildren(...(open ? list : []).map((e) => h("button", { type: "button", class: "soul-item", onclick: () => P.editSoul(e) },
        h("span", { class: "soul-item-t" }, e.text), e.by ? h("span", { class: "soul-item-by" }, e.by) : null)));
      toggle.textContent = open ? "Hide the collection" : `See the whole collection (${list.length})`;
    };
    paint();
    block.append(toggle, items);
    return block;

    async function rename() {
      let name = title;
      P.sheet({ title: "Rename this section", body: h("div", { class: "stack" },
        P.input({ label: "Title", value: title, onInput: (x) => (name = x) }),
        h("p", { class: "q-help small" }, "Ideas: Words for the soul, Soul food, Words to live by, or Hypomnemata, the Greek for the kind of personal notebook Marcus Aurelius kept.")),
        actions: [{ label: "Cancel", cls: "ghost" }, { label: "Save", cls: "primary", onClick: async () => { await P.kv.set("soulTitle", name.trim()); P.route(); } }] });
    }
  };

  P.addSoul = function addSoul() {
    let text = "", by = "";
    const area = P.area({ label: "The words", value: "", onInput: (x) => (text = x), rows: 4, placeholder: "A weak body will struggle to hold strong emotions." });
    P.sheet({ title: "Add to the collection", body: h("div", { class: "stack" }, area,
      P.input({ label: "Who said it (optional)", value: "", onInput: (x) => (by = x) }),
      h("p", { class: "q-help small" }, "Adding a few at once? Paste them in with a blank line between each.")),
      actions: [{ label: "Cancel", cls: "ghost" }, { label: "Save", cls: "primary", onClick: async () => {
        const found = P.parseSoul(text);
        if (!found.length) { P.toast("Write or paste something first."); return true; }
        if (found.length === 1 && by.trim()) found[0].by = by.trim();
        const list = await P.getSoul();
        await P.saveSoul(list.concat(found));
        P.toast(found.length === 1 ? "Saved" : `${found.length} saved`); P.route();
      } }] });
    setTimeout(() => { const t = area.querySelector("textarea"); t && t.focus(); }, 250);
  };

  P.editSoul = function editSoul(e) {
    const st = { text: e.text, by: e.by || "" };
    P.sheet({ title: "Edit", body: h("div", { class: "stack" },
      P.area({ label: "The words", value: st.text, onInput: (x) => (st.text = x), rows: 4 }),
      P.input({ label: "Who said it (optional)", value: st.by, onInput: (x) => (st.by = x) })),
      actions: [
        { label: "Delete", cls: "ghost danger", onClick: async () => { if (!confirm("Remove this from your collection?")) return true; await P.saveSoul((await P.getSoul()).filter((x) => x.id !== e.id)); P.route(); } },
        { label: "Cancel", cls: "ghost" },
        { label: "Save", cls: "primary", onClick: async () => {
          if (!st.text.trim()) { P.toast("It can’t be empty."); return true; }
          const list = await P.getSoul(); const x = list.find((y) => y.id === e.id);
          if (x) { x.text = st.text.trim(); x.by = st.by.trim(); await P.saveSoul(list); } P.route();
        } }
      ] });
  };

  /* Full-screen reader: one at a time, big and quiet. */
  P.readSoul = async function readSoul(list, shuffle) {
    const items = (list || (await P.getSoul())).slice();
    if (shuffle) for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    const title = await P.soulTitle();
    P.flow({
      theme: "dawn", state: {}, finishLabel: "Done",
      steps: items.map((e) => ({ id: e.id, section: title, render: () => h("div", { class: "soul-read" }, entryView(e, "reader")) })),
      onDone: () => P.route(), onClose: () => P.route()
    });
  };
})();
