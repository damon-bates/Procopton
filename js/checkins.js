/* Procopton — morning (Marcus) and evening (Seneca) check-ins. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;
  const lines = (t) => (t || "").split("\n").map((s) => s.trim()).filter(Boolean);

  /* ---------- Your words: the affirmations you say out loud to open the morning ---------- */
  /* They live on the Why tab (why.affirmations), so they're written in one place and change in one place. */
  async function saveWords(why, text) {
    const latest = await P.kv.get("why", {});
    latest.affirmations = lines(text).join("\n");
    await P.kv.set("why", latest);
    Object.assign(why, latest);
    P.toast("Saved");
  }
  function wordsEditor(why, done) {
    let draft = "";
    return h("div", { class: "stack" },
      P.area({ label: "Your words, one per line", value: "", onInput: (v) => (draft = v), rows: 5, placeholder: "I’m the type of man who…" }),
      h("div", { class: "row" }, P.btn("Save my words", async () => {
        if (!lines(draft).length) { P.toast("Write at least one line first."); return; }
        await saveWords(why, draft); done();
      }, "small primary")),
      h("p", { class: "q-help small" }, "You only write them once. Change them any time from here or the Why tab."));
  }
  function editWords(why, done) {
    let draft = why.affirmations || "";
    P.sheet({ title: "Your words", body: h("div", { class: "stack" },
      P.area({ label: "One per line", value: draft, onInput: (v) => (draft = v), rows: 6 })),
      actions: [{ label: "Cancel", cls: "ghost" },
        { label: "Save", cls: "primary", onClick: async () => {
          if (!lines(draft).length) { P.toast("Keep at least one line."); return true; }
          await saveWords(why, draft); done();
        } }] });
  }
  P.saidWords = (m) => !!(m && m.said && m.said.length && m.said.every(Boolean));

  /* Three priority lines plus tap-to-fill suggestions (from your to-dos or unfinished items). */
  function threeWithPicks(values, onChange, picks, pickLabel) {
    const wrap = h("div", { class: "stack" });
    const draw = () => {
      wrap.innerHTML = "";
      wrap.append(P.three({ values, onChange: (v) => { v.forEach((x, i) => (values[i] = x)); onChange(values); }, placeholders: ["Most important", "Second", "Third"] }));
      const left = picks.filter((t) => !values.includes(t));
      if (left.length) wrap.append(h("div", { class: "field" }, h("span", { class: "field-label" }, pickLabel),
        P.chips({ options: left, selected: [], onChange: (x) => {
          const t = x[0]; const i = values.findIndex((y) => !y || !y.trim());
          if (i === -1) { P.toast("All three are set. Clear one first."); return; }
          values[i] = t; onChange(values); draw();
        } })));
    };
    draw();
    return wrap;
  }

  P.startMorning = async function startMorning() {
    const key = P.todayKey();
    const day = await P.getDay(key);
    const yesterday = await P.getDay(P.addDays(key, -1));
    const m = day.morning ? JSON.parse(JSON.stringify(day.morning)) : {};
    m.pulse = m.pulse || {};
    if (!m.top3 || !m.top3.some(Boolean)) m.top3 = (yesterday.evening && yesterday.evening.tomorrow) ? yesterday.evening.tomorrow.slice() : ["", "", ""];
    m.top3Done = m.top3Done || [false, false, false];
    const why = await P.kv.get("why", {});
    const q = P.quoteFor("morning");
    const todoPicks = P.getTodos ? P.openTodosFor(await P.getTodos(), key).map((x) => x.title) : [];
    const proof = P.lastOnePercent(await P.allDays(), key);
    const hasVoice = !!(await P.getRec("morning"));
    const soulToday = P.getSoul ? P.soulOfDay(await P.getSoul()) : null;

    const steps = [
      { id: "words", section: "Morning", title: "Say your words.",
        get help() { return lines(why.affirmations).length ? "Out loud, one at a time. Tap each one once you’ve said it." : "Write the lines you want to say out loud every morning. After today, they’ll be waiting here."; },
        render: (ctx) => {
          const words = lines(why.affirmations);
          if (!words.length) return wordsEditor(why, () => ctx.rerender());
          m.said = words.map((_, i) => !!(m.said && m.said[i]));
          return h("div", { class: "stack" },
            h("div", { class: "checklist recite" }, words.map((t, i) => P.checkRow(t, m.said[i], (v) => { m.said[i] = v; }))),
            h("button", { type: "button", class: "text-btn muted", onclick: () => editWords(why, () => { m.said = []; ctx.rerender(); }) }, "Edit my words"));
        },
        validate: (s) => { const words = lines(why.affirmations); return !words.length || words.every((_, i) => s.said && s.said[i]) ? null : "Say each one out loud, then tap it."; } },
      { id: "pulse", section: "Morning", title: "How are you starting the day?", help: "Quick and honest. Nobody else sees this.",
        render: () => h("div", { class: "stack" }, C.pulse.map((p) => P.gauge({ label: p.name, value: m.pulse[p.id], onChange: (v) => (m.pulse[p.id] = v) }))) },
      { id: "voice", section: "Morning", title: "Hear it from yourself.", help: hasVoice ? "Press play, or read it out loud." : "Read it out loud. Or record it once and start every morning with your own voice.",
        render: (ctx) => { const x = P.morningVoice({ proof, showPhoneVoice: true }); ctx.onLeave(x.leave); return x.el; } },
      { id: "line", section: "Morning", kicker: "Today’s line",
        render: () => h("div", { class: "stack" }, P.quote(q, "big"),
          h("p", { class: "q-help" }, "Marcus Aurelius started his days like this: remind yourself what the day might bring, and decide in advance who you’ll be when it does.")) },
      { id: "control", section: "Morning", title: "What’s in your control today?", help: "Your effort, your words, your reactions are yours. Other people, traffic and outcomes aren’t.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "In my control", value: m.control, onInput: (v) => (m.control = v), placeholder: "How I speak, what I eat, getting to the gym…" }),
          P.area({ label: "Not in my control", value: m.notControl, onInput: (v) => (m.notControl = v), placeholder: "What other people say or do…" })) },
      { id: "test", section: "Morning", title: "What might test you today?", help: "Picture it before it happens. Then decide how the man you’re becoming meets it.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "What might test me", value: m.test, onInput: (v) => (m.test = v), placeholder: "A hard conversation, a long shift, a quiet phone…" }),
          P.area({ label: "How I’ll meet it", value: m.meet, onInput: (v) => (m.meet = v), placeholder: "Breathe first. Respond, don’t react." })) },
      { id: "virtue", section: "Morning", title: "Pick one virtue to practise.", help: "Just one. Keep it in mind all day.",
        render: () => P.choices({ options: C.virtues, selected: m.virtue ? [m.virtue] : [], onChange: (v) => (m.virtue = v[0]) }) },
      { id: "top3", section: "Morning", title: "Your top 3 for today.", help: (yesterday.evening && yesterday.evening.tomorrow && yesterday.evening.tomorrow.some(Boolean)) ? "Carried over from last night’s review. Change anything." : "Three things that would make today a win.",
        render: () => threeWithPicks(m.top3, (v) => (m.top3 = v.slice()), todoPicks, "From your to-do list") },
      { id: "why", section: "Morning", title: "Remember why.", nextLabel: "I’m ready",
        render: () => P.whyCard(why, false, soulToday) }
    ];

    P.flow({
      theme: "dawn", steps, state: m, finishLabel: "I’m ready",
      onSave: async (state, done) => {
        const d = await P.getDay(key);
        d.morning = { ...state, top3Done: (d.morning && d.morning.top3Done) || state.top3Done };
        if (done) d.morning.at = new Date().toISOString();
        await P.saveDay(d);
      },
      onDone: () => { P.toast("Morning done. Go win the day."); P.route(); },
      onClose: () => P.route()
    });
  };

  P.startEvening = async function startEvening() {
    const key = P.todayKey();
    const day = await P.getDay(key);
    const e = day.evening ? JSON.parse(JSON.stringify(day.evening)) : {};
    e.scores = e.scores || {};
    e.tomorrow = e.tomorrow || ["", "", ""];
    const morning = day.morning || null;
    const top3Done = (morning && morning.top3Done) ? morning.top3Done.slice() : [false, false, false];
    const resets = (await P.allResets()).filter((r) => P.keyOf(new Date(r.createdAt)) === key || (new Date(r.createdAt).getHours() < 4 && P.addDays(P.keyOf(new Date(r.createdAt)), -1) === key));
    const q = P.quoteFor("evening");
    const habitsToday = P.habitsToday ? await P.habitsToday(key) : [];
    const days = await P.allDays();
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    const todosAll = P.getTodos ? await P.getTodos() : [];
    const carry = () => {
      const undone = morning && morning.top3 ? morning.top3.filter((t, i) => t && !top3Done[i]) : [];
      const tmr = todosAll.filter((x) => !x.done && x.due && x.due <= P.addDays(key, 1)).map((x) => x.title);
      return [...new Set([...undone, ...tmr])];
    };

    const steps = [
      { id: "scores", section: "Evening", title: "Score your day.", help: "One to ten, gut feel. These build your trends.", wide: true,
        render: () => h("div", { class: "stack" },
          C.areas.map((a) => {
            const g = P.gauge({ label: a.name, hint: a.hint, value: e.scores[a.id], onChange: (v) => (e.scores[a.id] = v) });
            if (a.id === "body") g.append(P.toggle({ label: "Trained or moved today", value: e.moved, onChange: (v) => (e.moved = v) }));
            return g;
          })),
        validate: (s) => (C.areas.every((a) => s.scores[a.id]) ? null : "Give each area a score first.") },
      { id: "recap", section: "Evening", title: "How did this morning’s plan go?", when: () => !!(morning && morning.at),
        render: () => {
          const virtue = C.virtues.find((v) => v.id === morning.virtue);
          return h("div", { class: "stack" },
            (morning.top3 || []).some(Boolean) ? h("div", { class: "checklist" }, morning.top3.map((t, i) => t ? P.checkRow(t, top3Done[i], (v) => { top3Done[i] = v; e.top3Done = top3Done.slice(); P.syncTodo && P.syncTodo(t, v); const x = todosAll.find((y) => y.title.trim().toLowerCase() === t.trim().toLowerCase()); if (x) x.done = v; }) : null)) : h("p", { class: "q-help" }, "You didn’t set a top 3 this morning."),
            virtue ? h("div", { class: "field" }, h("span", { class: "field-label" }, `Did you practise ${virtue.name.toLowerCase()}?`),
              P.chips({ options: ["Yes", "Partly", "Not today"], selected: e.virtueKept ? [e.virtueKept] : [], single: true, onChange: (v) => (e.virtueKept = v[0]) })) : null);
        } },
      { id: "habits", section: "Evening", title: "Your habits today.", help: "Mark what you did. The minimum still counts.", when: () => habitsToday.length > 0,
        render: () => { byKey[key] = byKey[key] || { key }; return h("div", { class: "habit-list compact" }, habitsToday.map((x) => P.habitRow(x, byKey, key, { compact: true, onChange: async () => { byKey[key] = await P.getDay(key); } }))); } },
      { id: "review", section: "Evening", title: "Review the day.", help: "Seneca did this every night: go back over the day, honestly, without beating yourself up.",
        render: () => h("div", { class: "stack" },
          (day.log || []).length ? h("div", { class: "echo" }, h("span", { class: "field-label" }, "Your log today"),
            h("ul", { class: "log mini" }, day.log.map((x) => h("li", null, h("span", { class: "log-t" }, P.fmtTime(x.at)), h("span", { class: "log-x" }, [x.tags.join(", "), x.text].filter(Boolean).join(". ")))))) : null,
          P.area({ label: "What did I do well?", value: e.wentWell, onInput: (v) => (e.wentWell = v) }),
          P.area({ label: "Where did I fall short?", value: e.fellShort, onInput: (v) => (e.fellShort = v) }),
          P.area({ label: "What will I do better tomorrow?", value: e.better, onInput: (v) => (e.better = v) })) },
      { id: "voice", section: "Evening", title: "How did the voice go today?",
        render: () => P.eveningVoice(e, (day.catches || []).slice()) },
      { id: "triggers", section: "Evening", title: "Did anything set you off today?",
        render: (ctx) => {
          const box = h("div", { class: "stack" });
          const draw = () => {
            box.innerHTML = "";
            box.append(P.chips({ options: ["Yes", "No"], selected: e.triggered ? [e.triggered] : [], single: true, onChange: (v) => { e.triggered = v[0]; draw(); } }));
            if (resets.length) box.append(h("p", { class: "q-help" }, `${resets.length === 1 ? "One Reset entry" : resets.length + " Reset entries"} logged today. ${resets.some((r) => r.status !== "complete") ? "There’s a debrief waiting in Reset when you’re ready." : ""}`));
            if (e.triggered === "Yes") box.append(P.area({ label: "What happened, in a line or two", value: e.triggerNote, onInput: (v) => (e.triggerNote = v) }),
              h("p", { class: "q-help" }, "Want to go deeper? Finish here, then open Reset and start a debrief."));
          };
          draw();
          return box;
        } },
      { id: "one", section: "Evening", title: "Your 1%.", help: "One small way you were better today than yesterday. Small counts.",
        render: () => P.area({ value: e.onePercent, onInput: (v) => (e.onePercent = v), rows: 2, placeholder: "Didn’t bite back when…" }), autofocus: true },
      { id: "tomorrow", section: "Evening", title: "Set tomorrow’s top 3.", help: "They’ll be waiting for you in the morning.",
        render: () => threeWithPicks(e.tomorrow, (v) => (e.tomorrow = v.slice()), carry(), "Carry over") },
      { id: "close", section: "Evening", kicker: "Tonight’s line", nextLabel: "Close the day",
        render: () => h("div", { class: "stack" }, P.quote(q, "big"), h("p", { class: "q-help" }, "That’s the day reviewed. Rest well.")) }
    ];

    P.flow({
      theme: "dusk", steps, state: e, finishLabel: "Close the day",
      onSave: async (state, done) => {
        const d = await P.getDay(key);
        d.evening = { ...state };
        if (done) d.evening.at = new Date().toISOString();
        if (d.morning && state.top3Done) d.morning.top3Done = state.top3Done;
        await P.saveDay(d);
      },
      onDone: () => { P.route(); P.dayClosed(key); },
      onClose: () => P.route()
    });
  };

  P.dayClosed = function dayClosed(key) {
    P.sheet({
      title: "Day closed.",
      body: h("p", { class: "sheet-text" }, "Want to talk it through with Claude? You choose what gets sent."),
      actions: [
        { label: "Not now", cls: "ghost" },
        { label: "Send to Claude", cls: "primary", onClick: () => { P.openExport({ from: key, to: key }); } }
      ]
    });
  };

  P.checkRow = function checkRow(text, value, onChange) {
    let v = !!value;
    const b = h("button", { type: "button", class: "check" + (v ? " on" : ""), role: "checkbox", "aria-checked": v ? "true" : "false",
      onclick: () => { v = !v; b.classList.toggle("on", v); b.setAttribute("aria-checked", v ? "true" : "false"); onChange && onChange(v); P.buzz(10); } },
      h("span", { class: "check-box" }, P.svg(P.icons.check)), h("span", { class: "check-text" }, text));
    return b;
  };

  P.whyCard = function whyCard(why, withAffirmation, soul) {
    const parts = [];
    if (why.purpose) parts.push(h("p", { class: "why-purpose" }, why.purpose));
    const ids = (why.identity || "").split("\n").map((s) => s.trim()).filter(Boolean);
    if (ids.length) parts.push(h("ul", { class: "why-list" }, ids.map((t) => h("li", null, t))));
    if (withAffirmation) {
      const aff = (why.affirmations || "").split("\n").map((s) => s.trim()).filter(Boolean);
      if (aff.length) parts.push(h("p", { class: "why-aff" }, aff[P.dayOfYear() % aff.length]));
    }
    if (soul && P.soulEntryView) parts.push(P.soulEntryView(soul, "in-why"));
    if (!parts.length) parts.push(h("p", { class: "q-help" }, "Your why isn’t written yet. Fill it in on the Why tab and it’ll show up here every morning."));
    return h("div", { class: "why-card" }, parts);
  };
})();
