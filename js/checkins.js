/* Procopton — morning (Marcus) and evening (Seneca) check-ins.
   Like a habit, each check-in has a minimum, normal and full level. The minimum takes about a minute and counts
   on its own. Reach the end of a level and it's done: finish there, or keep going to the next one. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;
  const lines = (t) => (t || "").split("\n").map((s) => s.trim()).filter(Boolean);

  /* ---------- Levels ---------- */
  const ORDER = ["min", "normal", "full"];
  const rank = (lv) => Math.max(0, ORDER.indexOf(lv || "min"));
  const higher = (a, b) => (!a ? b : !b ? a : rank(a) >= rank(b) ? a : b);
  P.levelName = (lv) => ({ min: "Minimum", normal: "Normal", full: "Full" })[lv] || "";
  /* The level a finished check-in reached. Check-ins from before levels were all done in full. */
  P.levelOf = (x) => (x && x.at ? x.level || "full" : null);
  P.checkedIn = (d) => !!(d && ((d.morning && d.morning.at) || (d.evening && d.evening.at)));

  function keepGoing(lv, text, onGo) {
    return h("div", { class: "keep-going" },
      h("p", { class: "keep-title" }, lv === "min" ? "That’s your minimum. It counts." : "That’s a solid check-in. It counts."),
      h("p", { class: "q-help small" }, text),
      P.btn("Keep going", onGo, "small outline"));
  }

  /* Each step belongs to a level. Steps show up to the level you're going for. Reaching the last step of that level
     marks it done, and that step offers to keep going to the next level. */
  function levelSteps(steps, st, more) {
    const last = {};
    steps.forEach((s, i) => { last[s.lv] = i; });
    steps.forEach((s, i) => {
      const own = s.when, render = s.render;
      s.when = (x) => rank(s.lv) <= rank(x.go) && (!own || own(x));
      if (last[s.lv] !== i) return;
      s.render = (ctx) => {
        const el = render(ctx);
        if (st.go !== s.lv) return el;
        st.level = higher(st.level, s.lv);
        st.at = st.at || new Date().toISOString();
        if (!more[s.lv]) return el;
        return h("div", { class: "stack" }, el, keepGoing(s.lv, more[s.lv], () => { st.go = ORDER[rank(s.lv) + 1]; ctx.next(); }));
      };
    });
    return steps;
  }
  const edgeOf = (steps, lv) => { let id = null; steps.forEach((s) => { if (s.lv === lv) id = s.id; }); return id; };

  /* ---------- Your words: the lines you say out loud to open the morning ---------- */
  /* They live on the Why tab as My words (why.affirmations), so they're written and changed in one place. */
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
      h("p", { class: "q-help small" }, "You only write them once. Change them any time from here or under My words on the Why tab."));
  }
  function editWords(why, done) {
    let draft = why.affirmations || "";
    P.sheet({ title: "My words", body: h("div", { class: "stack" },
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

  /* ---------- Morning ---------- */
  P.startMorning = async function startMorning() {
    const key = P.todayKey();
    const day = await P.getDay(key);
    const yesterday = await P.getDay(P.addDays(key, -1));
    const m = day.morning ? JSON.parse(JSON.stringify(day.morning)) : {};
    m.pulse = m.pulse || {};
    m.level = P.levelOf(m);
    m.go = m.level || "min";
    if (!m.top3 || !m.top3.some(Boolean)) m.top3 = (yesterday.evening && yesterday.evening.tomorrow) ? yesterday.evening.tomorrow.slice() : ["", "", ""];
    m.top3Done = m.top3Done || [false, false, false];
    const why = await P.kv.get("why", {});
    const q = P.quoteFor("morning");
    const todoPicks = P.getTodos ? P.openTodosFor(await P.getTodos(), key).map((x) => x.title) : [];
    const proof = P.lastOnePercent(await P.allDays(), key);
    const rec = await P.getRec("morning");
    const soulToday = P.getSoul ? P.soulOfDay(await P.getSoul()) : null;
    const fromLastNight = !!(yesterday.evening && yesterday.evening.tomorrow && yesterday.evening.tomorrow.some(Boolean));

    /* The three Stoic questions. Normal asks one, a different one each day. Full asks all three. */
    const stoic = {
      control: { id: "control", title: "What’s in your control today?", help: "Your effort, your words, your reactions are yours. Other people, traffic and outcomes aren’t.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "In my control", value: m.control, onInput: (v) => (m.control = v), placeholder: "How I speak, what I eat, getting to the gym…" }),
          P.area({ label: "Not in my control", value: m.notControl, onInput: (v) => (m.notControl = v), placeholder: "What other people say or do…" })) },
      test: { id: "test", title: "What might test you today?", help: "Picture it before it happens. Then decide how the man you’re becoming meets it.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "What might test me", value: m.test, onInput: (v) => (m.test = v), placeholder: "A hard conversation, a long shift, a quiet phone…" }),
          P.area({ label: "How I’ll meet it", value: m.meet, onInput: (v) => (m.meet = v), placeholder: "Breathe first. Respond, don’t react." })) },
      virtue: { id: "virtue", title: "Pick one virtue to practise.", help: "Just one. Keep it in mind all day.",
        render: () => P.choices({ options: C.virtues, selected: m.virtue ? [m.virtue] : [], onChange: (v) => (m.virtue = v[0]) }) }
    };
    const ids = Object.keys(stoic);
    const todays = ids[P.dayOfYear() % ids.length];

    const steps = levelSteps([
      { id: "words", lv: "min", title: "Say your words.",
        get help() { return lines(why.affirmations).length ? "Out loud, one at a time. Tap each one once you’ve said it." : "Write the lines you want to say out loud every morning. After today, they’ll be waiting here."; },
        render: (ctx) => {
          const words = lines(why.affirmations);
          if (!words.length) return wordsEditor(why, () => ctx.rerender());
          m.said = words.map((_, i) => !!(m.said && m.said[i]));
          ctx.onLeave(() => P.stopAudio());
          return h("div", { class: "stack" },
            h("div", { class: "checklist recite" }, words.map((t, i) => P.checkRow(t, m.said[i], (v) => { m.said[i] = v; }))),
            h("div", { class: "row" },
              rec ? P.playButton("morning", rec, "Play my voice", "small ghost") : null,
              h("button", { type: "button", class: "text-btn muted", onclick: () => editWords(why, () => { m.said = []; ctx.rerender(); }) }, "Edit my words")));
        },
        validate: (s) => { const words = lines(why.affirmations); return !words.length || words.every((_, i) => s.said && s.said[i]) ? null : "Say each one out loud, then tap it."; } },
      { id: "pulse", lv: "min", title: "How are you starting the day?", help: "Quick and honest. Nobody else sees this.",
        render: () => h("div", { class: "stack" }, C.pulse.map((p) => P.gauge({ label: p.name, value: m.pulse[p.id], onChange: (v) => (m.pulse[p.id] = v) }))) },
      { id: "top3", lv: "min", title: "Your top 3 for today.", help: fromLastNight ? "Carried over from last night. Change anything." : "Three things that would make today a win.",
        render: () => h("div", { class: "stack" },
          proof ? h("div", { class: "echo proof" }, h("span", { class: "field-label" }, proof.label), h("p", null, proof.text)) : null,
          threeWithPicks(m.top3, (v) => (m.top3 = v.slice()), todoPicks, "From your to-do list")) },
      { ...stoic[todays], lv: "normal" },
      { id: "line", lv: "full", kicker: "Today’s line",
        render: () => h("div", { class: "stack" }, P.quote(q, "big"),
          h("p", { class: "q-help" }, "Marcus Aurelius started his days like this: remind yourself what the day might bring, and decide in advance who you’ll be when it does.")) },
      ...ids.filter((x) => x !== todays).map((x) => ({ ...stoic[x], lv: "full" })),
      { id: "why", lv: "full", title: "Remember why.", render: () => P.whyCard(why, soulToday) }
    ], m, {
      min: "Got a few more minutes? Keep going for one Stoic question to set up your day.",
      normal: "Want the full morning? Today’s line, the other two questions and your why."
    });
    steps.forEach((s) => { s.section = "Morning"; });

    P.flow({
      theme: "dawn", steps, state: m, finishLabel: "I’m ready", startAt: m.level ? edgeOf(steps, m.level) : null,
      onSave: async (state, done) => {
        if (done) { state.level = higher(state.level, state.go); state.at = state.at || new Date().toISOString(); }
        const d = await P.getDay(key);
        d.morning = { ...state, top3Done: (d.morning && d.morning.top3Done) || state.top3Done };
        await P.saveDay(d);
      },
      onDone: () => { P.toast("Morning done. Go win the day."); P.route(); },
      onClose: () => P.route()
    });
  };

  /* ---------- Evening ---------- */
  P.startEvening = async function startEvening() {
    const key = P.todayKey();
    const day = await P.getDay(key);
    const e = day.evening ? JSON.parse(JSON.stringify(day.evening)) : {};
    e.scores = e.scores || {};
    e.tomorrow = e.tomorrow || ["", "", ""];
    e.level = P.levelOf(e);
    e.go = e.level || "min";
    const morning = day.morning || null;
    const top3Done = (morning && morning.top3Done) ? morning.top3Done.slice() : [false, false, false];
    const resets = (await P.allResets()).filter((r) => P.keyOf(new Date(r.createdAt)) === key || (new Date(r.createdAt).getHours() < 4 && P.addDays(P.keyOf(new Date(r.createdAt)), -1) === key));
    const catches = (day.catches || []).slice();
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

    const steps = levelSteps([
      { id: "one", lv: "min", title: "Your 1%.", help: "One small way you were better today than yesterday. Small counts.", autofocus: true,
        render: () => P.area({ value: e.onePercent, onInput: (v) => (e.onePercent = v), rows: 2, placeholder: "Didn’t bite back when…" }) },
      { id: "tomorrow", lv: "min", title: "Set tomorrow’s top 3.", help: "They’ll be waiting for you in the morning.",
        render: () => threeWithPicks(e.tomorrow, (v) => (e.tomorrow = v.slice()), carry(), "Carry over") },
      { id: "scores", lv: "normal", title: "Score your day.", help: "One to ten, gut feel. Skip any you’re not sure about.", wide: true,
        render: () => h("div", { class: "stack" },
          C.areas.map((a) => {
            const g = P.gauge({ label: a.name, hint: a.hint, value: e.scores[a.id], onChange: (v) => (e.scores[a.id] = v) });
            if (a.id === "body") g.append(P.toggle({ label: "Trained or moved today", value: e.moved, onChange: (v) => (e.moved = v) }));
            return g;
          })) },
      { id: "head", lv: "normal", title: "How was your head today?", help: "How you spoke to yourself, and whether anything set you off.",
        render: () => {
          const box = h("div", { class: "stack" });
          const draw = () => box.replaceChildren(...[
            catches.length ? h("div", { class: "echo" }, h("span", { class: "field-label" }, catches.length === 1 ? "Caught once today" : `Caught ${catches.length} times today`),
              h("ul", { class: "log mini" }, catches.map((c) => h("li", null, h("span", { class: "log-t" }, P.fmtTime(c.at)), h("span", { class: "log-x" }, c.line))))) : null,
            P.gauge({ label: "How I talked to myself", hint: "1 is brutal, 10 is like a good mate", value: e.voiceScore, onChange: (v) => (e.voiceScore = v) }),
            h("div", { class: "field" }, h("span", { class: "field-label" }, "Did anything set you off?"),
              P.chips({ options: ["Yes", "No"], selected: e.triggered ? [e.triggered] : [], single: true, onChange: (v) => { e.triggered = v[0]; draw(); } })),
            resets.length ? h("p", { class: "q-help" }, `${resets.length === 1 ? "One Reset entry" : resets.length + " Reset entries"} logged today. ${resets.some((r) => r.status !== "complete") ? "There’s a debrief waiting in Reset when you’re ready." : ""}`) : null,
            e.triggered === "Yes" ? P.area({ label: "What happened, in a line or two", value: e.triggerNote, onInput: (v) => (e.triggerNote = v) }) : null,
            e.triggered === "Yes" ? h("p", { class: "q-help small" }, "Want to go deeper? Finish here, then open Reset and start a debrief.") : null
          ].filter(Boolean));
          draw();
          return box;
        } },
      { id: "recap", lv: "full", title: "How did this morning’s plan go?", when: () => !!(morning && morning.at),
        render: () => {
          const virtue = C.virtues.find((v) => v.id === morning.virtue);
          return h("div", { class: "stack" },
            (morning.top3 || []).some(Boolean) ? h("div", { class: "checklist" }, morning.top3.map((t, i) => t ? P.checkRow(t, top3Done[i], (v) => { top3Done[i] = v; e.top3Done = top3Done.slice(); P.syncTodo && P.syncTodo(t, v); const x = todosAll.find((y) => y.title.trim().toLowerCase() === t.trim().toLowerCase()); if (x) x.done = v; }) : null)) : h("p", { class: "q-help" }, "You didn’t set a top 3 this morning."),
            virtue ? h("div", { class: "field" }, h("span", { class: "field-label" }, `Did you practise ${virtue.name.toLowerCase()}?`),
              P.chips({ options: ["Yes", "Partly", "Not today"], selected: e.virtueKept ? [e.virtueKept] : [], single: true, onChange: (v) => (e.virtueKept = v[0]) })) : null);
        } },
      { id: "habits", lv: "full", title: "Your habits today.", help: "Mark what you did. The minimum still counts.", when: () => habitsToday.length > 0,
        render: () => { byKey[key] = byKey[key] || { key }; return h("div", { class: "habit-list compact" }, habitsToday.map((x) => P.habitRow(x, byKey, key, { compact: true, onChange: async () => { byKey[key] = await P.getDay(key); } }))); } },
      { id: "review", lv: "full", title: "Review the day.", help: "Seneca did this every night: go back over the day, honestly, without beating yourself up.",
        render: () => h("div", { class: "stack" },
          (day.log || []).length ? h("div", { class: "echo" }, h("span", { class: "field-label" }, "Your log today"),
            h("ul", { class: "log mini" }, day.log.map((x) => h("li", null, h("span", { class: "log-t" }, P.fmtTime(x.at)), h("span", { class: "log-x" }, [x.tags.join(", "), x.text].filter(Boolean).join(". ")))))) : null,
          P.area({ label: "What did I do well?", value: e.wentWell, onInput: (v) => (e.wentWell = v) }),
          P.area({ label: "Where did I fall short?", value: e.fellShort, onInput: (v) => (e.fellShort = v) }),
          P.area({ label: "What will I do better tomorrow?", value: e.better, onInput: (v) => (e.better = v) })) },
      { id: "fair", lv: "full", title: "Was the voice fair today?", render: () => P.eveningFair(e) },
      { id: "close", lv: "full", kicker: "Tonight’s line",
        render: () => h("div", { class: "stack" }, P.quote(q, "big"), h("p", { class: "q-help" }, "That’s the day reviewed. Rest well.")) }
    ], e, {
      min: "Got a few more minutes? Keep going to score your day and check in on your head.",
      normal: "Want the full review? How this morning’s plan went, your habits, and what you’d do better."
    });
    steps.forEach((s) => { s.section = "Evening"; });

    P.flow({
      theme: "dusk", steps, state: e, finishLabel: "Close the day", startAt: e.level ? edgeOf(steps, e.level) : null,
      onSave: async (state, done) => {
        if (done) { state.level = higher(state.level, state.go); state.at = state.at || new Date().toISOString(); }
        const d = await P.getDay(key);
        d.evening = { ...state };
        if (d.morning && state.top3Done) d.morning.top3Done = state.top3Done;
        await P.saveDay(d);
      },
      onDone: (state) => { P.route(); if (state.level === "full") P.dayClosed(key); else P.toast("Day closed. That counts."); },
      onClose: () => P.route()
    });
  };

  /* Average of the areas you scored. Scores are optional, so skipped areas don't drag it down. */
  P.dayAvg = (e) => {
    const vals = e && e.scores ? C.areas.map((a) => e.scores[a.id]).filter(Boolean) : [];
    return vals.length ? (vals.reduce((t, x) => t + x, 0) / vals.length).toFixed(1) : null;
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

  /* The last step of a full morning. Your words were said at the start, so this is your why and a line for the soul. */
  P.whyCard = function whyCard(why, soul) {
    const parts = [];
    if (why.purpose) parts.push(h("p", { class: "why-purpose" }, why.purpose));
    if (soul && P.soulEntryView) parts.push(P.soulEntryView(soul, "in-why"));
    if (!parts.length) parts.push(h("p", { class: "q-help" }, "Your why isn’t written yet. Fill it in on the Why tab and it’ll show up here."));
    return h("div", { class: "why-card" }, parts);
  };
})();
