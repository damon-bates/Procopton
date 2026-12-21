/* Procopton — Habits: minimum / normal / full levels, scheduled days, identity votes, streaks, never miss twice. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;
  P.screens = P.screens || {};

  /* ---------- Data ---------- */
  P.getHabits = async (includeArchived) => { const all = await P.kv.get("habits", []); return includeArchived ? all : all.filter((x) => !x.archived); };
  P.saveHabits = (list) => P.kv.set("habits", list);
  P.dow = (key) => P.dateOf(key).getDay();
  P.isScheduled = (habit, key) => (habit.days && habit.days.length ? habit.days.includes(P.dow(key)) : true);
  P.habitsToday = async (key) => (await P.getHabits()).filter((x) => P.isScheduled(x, key || P.todayKey()));

  P.setHabitLevel = async function setHabitLevel(key, id, level) {
    const d = await P.getDay(key);
    d.habits = d.habits || {};
    if (level) d.habits[id] = level; else delete d.habits[id];
    await P.saveDay(d);
  };

  /* Stats over the stored days. byKey maps date key to day record. */
  P.habitStats = function habitStats(habit, byKey) {
    const today = P.todayKey();
    const created = habit.created ? P.keyOf(new Date(habit.created)) : today;
    const done = (k) => !!(byKey[k] && byKey[k].habits && byKey[k].habits[habit.id]);
    /* Streak: consecutive scheduled days done, counting back from today (today only counts if done). */
    let streak = 0, k = today;
    if (!done(k)) k = P.addDays(k, -1);
    for (let i = 0; i < 730 && k >= created; i++, k = P.addDays(k, -1)) {
      if (!P.isScheduled(habit, k)) continue;
      if (done(k)) streak++; else break;
    }
    /* Best streak so far, by the same rules. Today only counts if done, so an open day never breaks a run. */
    let best = 0, run = 0; k = Object.keys(byKey).filter((x) => x >= created && done(x)).sort()[0];
    for (; k && k <= today; k = P.addDays(k, 1)) {
      if (!P.isScheduled(habit, k)) continue;
      if (done(k)) best = Math.max(best, ++run); else if (k !== today) run = 0;
    }
    /* Scheduled days missed in a row before today, and calendar days since it was last done (null if never). */
    let missed = 0; k = P.addDays(today, -1);
    for (let i = 0; i < 730 && k >= created && !done(k); i++, k = P.addDays(k, -1)) if (P.isScheduled(habit, k)) missed++;
    const lastDone = Object.keys(byKey).filter((x) => x < today && done(x)).sort().pop();
    const daysSince = lastDone ? Math.round((P.dateOf(today) - P.dateOf(lastDone)) / 864e5) : null;
    /* Rate over the last 30 days (only days since it was created and scheduled). */
    let sched = 0, hit = 0; k = today;
    for (let i = 0; i < 30 && k >= created; i++, k = P.addDays(k, -1)) {
      if (!P.isScheduled(habit, k)) continue;
      if (k === today && !done(k)) continue;
      sched++; if (done(k)) hit++;
    }
    return { streak, best, missed, daysSince, rate: sched ? Math.round((hit / sched) * 100) : null, sched, hit };
  };

  /* ---------- Components ---------- */
  P.levelPicker = function levelPicker({ value, onChange, levels, compact }) {
    let v = value || null;
    const wrap = h("div", { class: "levels" + (compact ? " compact" : ""), role: "radiogroup" });
    C.levels.forEach((l) => {
      const b = h("button", { type: "button", class: "lvl lvl-" + l.id + (v === l.id ? " on" : ""), role: "radio", "aria-checked": v === l.id ? "true" : "false",
        "aria-label": `${l.name}${levels && levels[l.id] ? ": " + levels[l.id] : ""}`, title: levels && levels[l.id] ? levels[l.id] : l.name,
        onclick: () => {
          v = v === l.id ? null : l.id;
          wrap.querySelectorAll(".lvl").forEach((x) => { const on = x.classList.contains("lvl-" + v); x.classList.toggle("on", on); x.setAttribute("aria-checked", on ? "true" : "false"); });
          P.buzz(v ? [12, 30, 12] : 6);
          onChange && onChange(v);
        } }, l.name);
      wrap.append(b);
    });
    return wrap;
  };

  function strip(habit, byKey) {
    const today = P.todayKey();
    const cells = [];
    for (let i = 13; i >= 0; i--) {
      const k = P.addDays(today, -i);
      const lvl = byKey[k] && byKey[k].habits && byKey[k].habits[habit.id];
      const sched = P.isScheduled(habit, k);
      cells.push(h("span", { class: "cell" + (lvl ? " " + lvl : "") + (sched ? "" : " off") + (k === today ? " today" : ""), title: P.fmtShort(k) }));
    }
    return h("div", { class: "strip", "aria-hidden": "true" }, cells);
  }

  /* One miss gets the warning. After that it's too late for "don't miss twice", so give the honest count and the smallest way back in. */
  function statusText(habit, st, level) {
    if (level) return "Done";
    if (st.missed >= 2) {
      const min = ((habit.levels && habit.levels.min) || "").trim().replace(/[.\s]+$/, "");
      return (st.daysSince === null ? "Not started yet." : `${st.daysSince} days since you last did this.`) + (min ? ` Start small: ${min}.` : " The minimum counts.");
    }
    if (st.missed === 1) return "Missed last time. Don’t miss twice.";
    return st.streak ? `Make it ${st.streak + 1} today.` : "";
  }

  /* Daily habits count days. Habits on set days count scheduled days in a row, so rest days don't break the streak. */
  function streakText(habit, n) {
    if (!n) return "";
    return !habit.days || !habit.days.length || habit.days.length === 7 ? `${n}-day streak` : `Streak of ${n}`;
  }

  P.habitRow = function habitRow(habit, byKey, key, opts) {
    const o = opts || {};
    const day = byKey[key] || {};
    const level = day.habits && day.habits[habit.id];
    const levelText = h("p", { class: "habit-level-text" }, level ? habit.levels[level] : (habit.cue ? `After I ${habit.cue.replace(/^after i\s*/i, "")}` : habit.levels.normal));
    const status = h("p", { class: "habit-status" });
    const streak = h("span", { class: "habit-streak" }), best = h("span", { class: "habit-best" });
    const paintStatus = (lvl) => {
      const st = P.habitStats(habit, { ...byKey, [key]: { ...byKey[key], habits: { ...(byKey[key] && byKey[key].habits), [habit.id]: lvl } } });
      status.textContent = statusText(habit, st, lvl);
      status.classList.toggle("warn", !lvl && st.missed > 0);
      status.hidden = !status.textContent;
      streak.textContent = streakText(habit, st.streak);
      streak.classList.toggle("on", !!lvl);
      streak.hidden = !streak.textContent;
      /* A best of 1 isn't worth showing. After a break, the best stays up as the number to beat. */
      best.textContent = st.best < 2 ? "" : (st.streak === st.best ? "Best yet" : `Best ${st.best}`);
      best.hidden = !best.textContent;
    };
    paintStatus(level);
    const picker = P.levelPicker({ value: level, levels: habit.levels, compact: o.compact, onChange: async (v) => {
      await P.setHabitLevel(key, habit.id, v);
      levelText.textContent = v ? habit.levels[v] : habit.levels.normal;
      paintStatus(v);
      if (o.onChange) o.onChange(v); else P.route();
    } });
    return h("div", { class: "habit" + (level ? " done" : "") + (o.compact ? " compact" : "") },
      h("div", { class: "habit-top" },
        h("div", { class: "habit-text" },
          h("button", { type: "button", class: "habit-name", onclick: () => P.editHabit(habit) }, habit.name),
          o.compact ? null : (habit.identity ? h("p", { class: "habit-identity" }, `Votes for: ${habit.identity}`) : null)),
        h("div", { class: "habit-side" }, o.compact ? null : strip(habit, byKey), h("div", { class: "habit-runs" }, streak, best))),
      picker,
      o.compact ? null : levelText,
      status);
  };

  /* ---------- Screen ---------- */
  P.screens.habits = async function habitsScreen(v) {
    const habits = await P.getHabits();
    const archived = (await P.getHabits(true)).filter((x) => x.archived);
    const days = await P.allDays();
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    const key = P.todayKey();
    const head = h("div", { class: "sides-head" }, P.pageHead("Habits", "Every rep is a vote for the man you’re becoming. Any level counts."));
    if (!habits.length) { v.append(head, starter()); return; }

    const today = habits.filter((x) => P.isScheduled(x, key));
    const later = habits.filter((x) => !P.isScheduled(x, key));
    const doneCount = today.filter((x) => byKey[key] && byKey[key].habits && byKey[key].habits[x.id]).length;
    head.append(h("section", { class: "block habits-sum" },
      h("div", { class: "sum-n" }, h("span", { class: "big" }, String(doneCount)), h("span", null, ` of ${today.length} today`)),
      h("div", { class: "sum-bar" }, h("span", { style: { width: today.length ? (doneCount / today.length) * 100 + "%" : "0%" } }))));

    /* Opened out, the first half of the day goes on the left and the rest on the right. */
    const left = [], right = [];
    let placed = 0;
    C.whens.forEach((w) => {
      const list = today.filter((x) => (x.when || "any") === w.id);
      if (!list.length) return;
      (placed * 2 < today.length && !right.length ? left : right).push(h("section", { class: "block" }, h("h2", { class: "block-title" }, w.name), h("div", { class: "habit-list" }, list.map((x) => P.habitRow(x, byKey, key)))));
      placed += list.length;
    });
    if (later.length) right.push(h("section", { class: "block" }, h("h2", { class: "block-title" }, "Not scheduled today"),
      h("div", { class: "rows" }, later.map((x) => h("button", { type: "button", class: "list-row", onclick: () => P.editHabit(x) },
        h("span", { class: "list-main" }, h("span", { class: "list-title" }, x.name), h("span", { class: "list-meta" }, daysLabel(x.days))))))));
    right.push(h("section", { class: "block form" },
      P.btn("Add a habit", () => P.editHabit(null), "outline wide"),
      habits.length >= 5 ? h("p", { class: "q-help small" }, "That’s plenty. Nail these before adding more.") : null));
    if (archived.length) right.push(h("section", { class: "block" }, h("h2", { class: "block-title" }, "Archived"),
      h("div", { class: "rows" }, archived.map((x) => h("div", { class: "list-row static" }, h("span", { class: "list-main" }, h("span", { class: "list-title muted" }, x.name)),
        P.btn("Restore", async () => { const all = await P.getHabits(true); const t = all.find((y) => y.id === x.id); if (t) t.archived = false; await P.saveHabits(all); P.route(); }, "small ghost"))))));
    P.sides(v, head, left, right);
  };

  function daysLabel(days) {
    if (!days || days.length === 7 || !days.length) return "Every day";
    if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d))) return "Weekdays";
    if (days.length === 2 && days.includes(0) && days.includes(6)) return "Weekends";
    return [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => C.weekdays[d]).join(", ");
  }
  P.daysLabel = daysLabel;

  function starter() {
    let picked = [];
    const box = h("section", { class: "block form" },
      h("h2", { class: "block-title" }, "Start with two or three"),
      h("p", { class: "q-help" }, "Small habits you actually do beat big plans you don’t. Pick a few to start. Each comes with a minimum, normal and full level you can change."),
      P.choices({ options: C.habitIdeas.map((x, i) => ({ id: String(i), name: x.name, line: `${x.levels.min}, up to ${x.levels.full.charAt(0).toLowerCase() + x.levels.full.slice(1)}.` })), selected: [], multi: true,
        onChange: (sel) => { picked = sel; note.textContent = sel.length > 3 ? "More than three is a lot to start with. You can always add later." : ""; } }),
      h("p", { class: "q-help small warn-text" }),
      h("div", { class: "row" },
        P.btn("Add these", async () => {
          if (!picked.length) { P.toast("Pick at least one, or create your own."); return; }
          const list = await P.getHabits(true);
          picked.forEach((i) => { const t = C.habitIdeas[Number(i)]; list.push({ id: P.uid(), name: t.name, identity: t.identity, levels: { ...t.levels }, days: t.days.slice(), when: t.when, cue: "", created: new Date().toISOString() }); });
          await P.saveHabits(list); P.toast("Habits added"); P.route();
        }, "primary"),
        P.btn("Create my own", () => P.editHabit(null), "ghost")));
    const note = box.querySelector(".warn-text");
    return box;
  }

  /* ---------- Editor ---------- */
  P.editHabit = async function editHabit(habit) {
    const isNew = !habit;
    const why = await P.kv.get("why", {});
    /* Pick who this habit makes you from My words, or write your own. */
    const identities = (why.affirmations || "").split("\n").map((s) => s.trim()).filter(Boolean);
    const st = habit ? JSON.parse(JSON.stringify(habit)) : { id: P.uid(), name: "", identity: "", levels: { min: "", normal: "", full: "" }, days: [0, 1, 2, 3, 4, 5, 6], when: "any", cue: "", created: new Date().toISOString() };
    const idInput = P.input({ label: "Who it makes you", placeholder: "I am a man who…", value: st.identity, onInput: (x) => (st.identity = x) });
    const body = h("div", { class: "stack" },
      P.input({ label: "Habit", placeholder: "e.g. Read", value: st.name, onInput: (x) => (st.name = x) }),
      idInput,
      identities.length ? P.chips({ options: identities, selected: identities.includes(st.identity) ? [st.identity] : [], single: true,
        onChange: (x) => { if (x[0]) { st.identity = x[0]; idInput.querySelector("input").value = x[0]; } } }) : null,
      h("div", { class: "lvl-fields" },
        P.input({ label: "Minimum (your worst day)", value: st.levels.min, onInput: (x) => (st.levels.min = x), placeholder: "So small you can’t say no" }),
        P.input({ label: "Normal", value: st.levels.normal, onInput: (x) => (st.levels.normal = x) }),
        P.input({ label: "Full (a great day)", value: st.levels.full, onInput: (x) => (st.levels.full = x) })),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "Days"),
        P.chips({ options: [1, 2, 3, 4, 5, 6, 0].map((d) => C.weekdays[d]), selected: st.days.map((d) => C.weekdays[d]),
          onChange: (x) => (st.days = x.map((n) => C.weekdays.indexOf(n))) })),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "When"),
        P.chips({ options: C.whens.map((w) => w.name), selected: [(C.whens.find((w) => w.id === st.when) || C.whens[1]).name], single: true,
          onChange: (x) => (st.when = (C.whens.find((w) => w.name === x[0]) || C.whens[1]).id) })),
      P.input({ label: "Stack it (optional)", placeholder: "After I… (e.g. pour my coffee)", value: st.cue, onInput: (x) => (st.cue = x) }));
    const actions = [];
    if (!isNew) actions.push({ label: "Archive", cls: "ghost danger", onClick: async () => {
      if (!confirm(`Archive “${habit.name}”? Its history is kept and you can restore it.`)) return true;
      const all = await P.getHabits(true); const t = all.find((x) => x.id === habit.id); if (t) t.archived = true; await P.saveHabits(all); P.route();
    } });
    actions.push({ label: "Cancel", cls: "ghost" });
    actions.push({ label: isNew ? "Add habit" : "Save", cls: "primary", onClick: async () => {
      if (!st.name.trim()) { P.toast("Give it a name."); return true; }
      if (!st.days.length) { P.toast("Pick at least one day."); return true; }
      ["min", "normal", "full"].forEach((k) => { if (!st.levels[k].trim()) st.levels[k] = k === "min" ? "The smallest version" : k === "normal" ? st.name : `${st.name}, all in`; });
      st.name = st.name.trim();
      const all = await P.getHabits(true);
      const i = all.findIndex((x) => x.id === st.id);
      if (i >= 0) all[i] = st; else all.push(st);
      await P.saveHabits(all); P.toast(isNew ? "Habit added" : "Saved"); P.route();
    } });
    P.sheet({ title: isNew ? "New habit" : "Edit habit", body, actions });
  };
})();
