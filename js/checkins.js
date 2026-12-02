/* Procopton — morning (Marcus) and evening (Seneca) check-ins. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;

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

    const steps = [
      { id: "pulse", section: "Morning", title: "How are you starting the day?", help: "Quick and honest. Nobody else sees this.",
        render: () => h("div", { class: "stack" }, C.pulse.map((p) => P.gauge({ label: p.name, value: m.pulse[p.id], onChange: (v) => (m.pulse[p.id] = v) }))) },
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
        render: () => P.three({ values: m.top3, onChange: (v) => (m.top3 = v), placeholders: ["Most important", "Second", "Third"] }) },
      { id: "why", section: "Morning", title: "Remember why.", nextLabel: "I’m ready",
        render: () => P.whyCard(why, true) }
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
            (morning.top3 || []).some(Boolean) ? h("div", { class: "checklist" }, morning.top3.map((t, i) => t ? P.checkRow(t, top3Done[i], (v) => { top3Done[i] = v; e.top3Done = top3Done.slice(); }) : null)) : h("p", { class: "q-help" }, "You didn’t set a top 3 this morning."),
            virtue ? h("div", { class: "field" }, h("span", { class: "field-label" }, `Did you practise ${virtue.name.toLowerCase()}?`),
              P.chips({ options: ["Yes", "Partly", "Not today"], selected: e.virtueKept ? [e.virtueKept] : [], single: true, onChange: (v) => (e.virtueKept = v[0]) })) : null);
        } },
      { id: "review", section: "Evening", title: "Review the day.", help: "Seneca did this every night: go back over the day, honestly, without beating yourself up.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "What did I do well?", value: e.wentWell, onInput: (v) => (e.wentWell = v) }),
          P.area({ label: "Where did I fall short?", value: e.fellShort, onInput: (v) => (e.fellShort = v) }),
          P.area({ label: "What will I do better tomorrow?", value: e.better, onInput: (v) => (e.better = v) })) },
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
        render: () => P.three({ values: e.tomorrow, onChange: (v) => (e.tomorrow = v), placeholders: ["Most important", "Second", "Third"] }) },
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

  P.whyCard = function whyCard(why, withAffirmation) {
    const parts = [];
    if (why.purpose) parts.push(h("p", { class: "why-purpose" }, why.purpose));
    const ids = (why.identity || "").split("\n").map((s) => s.trim()).filter(Boolean);
    if (ids.length) parts.push(h("ul", { class: "why-list" }, ids.map((t) => h("li", null, t))));
    if (withAffirmation) {
      const aff = (why.affirmations || "").split("\n").map((s) => s.trim()).filter(Boolean);
      if (aff.length) parts.push(h("p", { class: "why-aff" }, aff[P.dayOfYear() % aff.length]));
    }
    if (!parts.length) parts.push(h("p", { class: "q-help" }, "Your why isn’t written yet. Fill it in on the Why tab and it’ll show up here every morning."));
    return h("div", { class: "why-card" }, parts);
  };
})();
