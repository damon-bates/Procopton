/* Procopton — Plan: to-dos and a quick log through the day. (The routine was cut in v1.6: your calendar is the schedule.) */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;

  /* ---------- To-dos ---------- */
  P.getTodos = () => P.kv.get("todos", []);
  P.saveTodos = (list) => P.kv.set("todos", list);
  P.addTodo = async (title, due) => { const list = await P.getTodos(); list.push({ id: P.uid(), title: title.trim(), due: due || null, done: false, created: new Date().toISOString() }); await P.saveTodos(list); };
  P.dueLabel = (due) => {
    if (!due) return "Someday";
    const t = P.todayKey();
    if (due < t) { const n = Math.round((P.dateOf(t) - P.dateOf(due)) / 864e5); return n === 1 ? "Yesterday" : `${n} days overdue`; }
    if (due === t) return "Today";
    if (due === P.addDays(t, 1)) return "Tomorrow";
    return P.fmtShort(due);
  };
  P.openTodosFor = (todos, key) => todos.filter((x) => !x.done && x.due && x.due <= key);
  /* A top-3 item that came from your to-do list ticks off the to-do too, and the other way round. */
  const same = (a, b) => (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();
  P.syncTodo = async (title, done) => {
    const list = await P.getTodos(); const x = list.find((y) => same(y.title, title) && y.done !== done);
    if (x) { x.done = done; x.doneAt = done ? new Date().toISOString() : null; await P.saveTodos(list); }
  };
  P.syncTop3 = async (title, done) => {
    const key = P.todayKey(); const d = await P.getDay(key);
    if (!d.morning || !d.morning.top3) return;
    const i = d.morning.top3.findIndex((t) => same(t, title));
    if (i < 0) return;
    d.morning.top3Done = d.morning.top3Done || [false, false, false]; d.morning.top3Done[i] = done; await P.saveDay(d);
  };

  function todoRow(item, onToggle) {
    const t = P.todayKey();
    return h("div", { class: "todo" + (item.done ? " done" : "") },
      P.checkRow(item.title, item.done, async (v) => {
        const list = await P.getTodos(); const x = list.find((y) => y.id === item.id);
        if (x) { x.done = v; x.doneAt = v ? new Date().toISOString() : null; await P.saveTodos(list); }
        await P.syncTop3(item.title, v);
        onToggle && onToggle(v);
      }),
      h("button", { type: "button", class: "todo-due" + (!item.done && item.due && item.due < t ? " late" : ""), onclick: () => P.editTodo(item) }, item.done ? "Done" : P.dueLabel(item.due)));
  }

  P.todoNode = function todoNode(todos, key) {
    const open = P.openTodosFor(todos, key).sort((a, b) => (a.due < b.due ? -1 : 1));
    const doneToday = todos.filter((x) => x.done && x.doneAt && P.keyOf(new Date(x.doneAt)) === key);
    const input = h("input", { type: "text", placeholder: "Add a to-do for today", "aria-label": "New to-do", enterkeyhint: "done" });
    const add = async () => { if (!input.value.trim()) return; await P.addTodo(input.value, key); input.value = ""; P.route(); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    const later = todos.filter((x) => !x.done && (!x.due || x.due > key)).length;
    return h("div", { class: "todo-wrap" },
      open.length || doneToday.length ? h("div", { class: "todos" }, open.map((x) => todoRow(x)), doneToday.map((x) => todoRow(x))) : null,
      h("div", { class: "quick-add" }, input, h("button", { type: "button", class: "btn small outline", onclick: add }, "Add")),
      h("button", { type: "button", class: "text-btn", onclick: () => P.openTodos() }, later ? `All to-dos (${later} coming up)` : "All to-dos"));
  };

  P.openTodos = async function openTodos() {
    const todos = await P.getTodos();
    const t = P.todayKey();
    const groups = [
      ["Overdue", todos.filter((x) => !x.done && x.due && x.due < t)],
      ["Today", todos.filter((x) => !x.done && x.due === t)],
      ["Coming up", todos.filter((x) => !x.done && x.due && x.due > t).sort((a, b) => (a.due < b.due ? -1 : 1))],
      ["Someday", todos.filter((x) => !x.done && !x.due)],
      ["Done lately", todos.filter((x) => x.done).sort((a, b) => ((a.doneAt || "") < (b.doneAt || "") ? 1 : -1)).slice(0, 10)]
    ];
    let due = t;
    const input = h("input", { type: "text", placeholder: "What needs doing?", "aria-label": "New to-do" });
    const dueChips = P.chips({ options: ["Today", "Tomorrow", "This week", "Someday"], selected: ["Today"], single: true,
      onChange: (x) => { const n = x[0]; const d = new Date(P.dateOf(t)); due = n === "Today" ? t : n === "Tomorrow" ? P.addDays(t, 1) : n === "This week" ? P.addDays(t, (7 - d.getDay()) % 7 || 7) : null; } });
    let sheetRef = null;
    const add = async () => { if (!input.value.trim()) return; await P.addTodo(input.value, due); sheetRef && sheetRef.close(); P.route(); setTimeout(P.openTodos, 260); };
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") add(); });
    const body = h("div", { class: "stack" },
      h("div", { class: "quick-add" }, input, h("button", { type: "button", class: "btn small primary", onclick: add }, "Add")), dueChips,
      groups.filter(([, l]) => l.length).map(([name, l]) => h("div", { class: "todo-group" }, h("h4", null, name), l.map((x) => todoRow(x, () => P.route())))),
      todos.length ? null : h("p", { class: "q-help" }, "Nothing on your list yet."));
    sheetRef = P.sheet({ title: "To-dos", body, actions: [
      todos.some((x) => x.done) ? { label: "Clear done", cls: "ghost", onClick: async () => { await P.saveTodos((await P.getTodos()).filter((x) => !x.done)); P.route(); } } : null,
      { label: "Close", cls: "primary", onClick: () => P.route() }
    ].filter(Boolean) });
  };

  P.editTodo = function editTodo(item) {
    const st = { title: item.title, due: item.due };
    const dateI = P.input({ label: "Due", type: "date", value: st.due || "", onInput: (x) => (st.due = x || null) });
    P.sheet({ title: "Edit to-do", body: h("div", { class: "stack" },
      P.input({ label: "To-do", value: st.title, onInput: (x) => (st.title = x) }),
      P.chips({ options: ["Today", "Tomorrow", "Someday"], selected: [], single: true, onChange: (x) => {
        const t = P.todayKey(); st.due = x[0] === "Today" ? t : x[0] === "Tomorrow" ? P.addDays(t, 1) : null; dateI.querySelector("input").value = st.due || ""; } }),
      dateI),
      actions: [
        { label: "Delete", cls: "ghost danger", onClick: async () => { await P.saveTodos((await P.getTodos()).filter((x) => x.id !== item.id)); P.route(); } },
        { label: "Cancel", cls: "ghost" },
        { label: "Save", cls: "primary", onClick: async () => {
          const list = await P.getTodos(); const x = list.find((y) => y.id === item.id);
          if (x) { x.title = st.title.trim() || x.title; x.due = st.due; await P.saveTodos(list); } P.route();
        } }
      ] });
  };

  /* ---------- Quick log ---------- */
  P.openLog = function openLog() {
    const st = { text: "", tags: [] };
    const ta = P.area({ value: "", onInput: (x) => (st.text = x), rows: 3, placeholder: "What just happened? A win, a struggle, a thought." });
    let ref = null;
    const save = async () => {
      if (!st.text.trim() && !st.tags.length) { P.toast("Write something or pick a tag."); return true; }
      const key = P.todayKey(); const d = await P.getDay(key);
      d.log = d.log || []; d.log.push({ at: new Date().toISOString(), text: st.text.trim(), tags: st.tags });
      await P.saveDay(d); P.toast("Logged"); P.route();
    };
    ref = P.sheet({ title: "Log it", body: h("div", { class: "stack" }, P.chips({ options: C.logTags, selected: [], onChange: (x) => (st.tags = x) }), ta),
      actions: [{ label: "Cancel", cls: "ghost" }, { label: "Log it", cls: "primary", onClick: save }] });
    setTimeout(() => { const t = ta.querySelector("textarea"); t && t.focus(); }, 250);
  };

  P.logNode = function logNode(day) {
    const items = (day.log || []).slice().reverse();
    return h("div", { class: "log-wrap" },
      items.length ? h("ul", { class: "log" }, items.map((e) => h("li", null,
        h("button", { type: "button", class: "log-item", onclick: () => {
          P.sheet({ title: P.fmtTime(e.at), body: h("p", { class: "sheet-text" }, [e.tags.join(", "), e.text].filter(Boolean).join(". ")),
            actions: [{ label: "Delete", cls: "ghost danger", onClick: async () => { const d = await P.getDay(day.key); d.log = (d.log || []).filter((x) => x.at !== e.at); await P.saveDay(d); P.route(); } }, { label: "Close", cls: "primary" }] });
        } },
          h("span", { class: "log-t" }, P.fmtTime(e.at)),
          h("span", { class: "log-x" }, e.tags.length ? h("span", { class: "log-tags" }, e.tags.join(", ")) : null, e.text ? h("span", null, e.text) : null))))) : h("p", { class: "node-sum" }, "Touch base whenever something happens: a win, a hard moment, a session done."),
      P.btn("Log something", P.openLog, "small outline"));
  };
})();
