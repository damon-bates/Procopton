/* Procopton — Reset: SOS for the moment, debrief for later, and the trigger map. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;

  /* ---------- Breathing pacer ---------- */
  P.breather = function breather(opts) {
    let key = P.settings.breath in C.breathing ? P.settings.breath : "sigh";
    let cycles = 0, timer = null, running = false, pi = 0;
    const orb = h("div", { class: "orb" }, h("div", { class: "orb-core" }));
    const phase = h("div", { class: "breath-phase", "aria-live": "polite" }, "Tap start");
    const secs = h("div", { class: "breath-secs" });
    const count = h("div", { class: "breath-count" });
    const startBtn = P.btn("Start", () => (running ? stop() : start()), "calm");
    const picker = P.chips({ options: Object.values(C.breathing).map((b) => b.name), selected: [C.breathing[key].name], single: true,
      onChange: (v) => { const k = Object.keys(C.breathing).find((x) => C.breathing[x].name === v[0]); if (k) { key = k; P.saveSettings({ breath: k }); if (running) { stop(); start(); } } } });
    const toggles = h("div", { class: "mini-toggles" },
      P.toggle({ label: "Vibrate", value: P.settings.haptics, onChange: (v) => P.saveSettings({ haptics: v }) }),
      P.toggle({ label: "Voice", value: P.settings.voice, onChange: (v) => { P.saveSettings({ voice: v }); if (!v) P.hush(); } }));

    function paintCount() { count.textContent = cycles ? `${cycles} of ${C.breathing[key].target} breaths` : `${C.breathing[key].target} breaths, then check in with your body`; }
    function tick() {
      const pat = C.breathing[key].phases;
      const [id, label, dur] = pat[pi];
      phase.textContent = label;
      orb.dataset.phase = id;
      orb.style.transitionDuration = dur + "s";
      let left = Math.ceil(dur);
      secs.textContent = String(left);
      const iv = setInterval(() => { left -= 1; if (left > 0) secs.textContent = String(left); }, 1000);
      if (id === "in") P.buzz(40); else if (id === "in2") P.buzz([20, 60, 20]); else if (id === "out") P.buzz(120); else P.buzz(10);
      if (P.settings.voice) P.say(label.replace("Long breath out", "Long breath out"), { rate: 0.85 });
      timer = setTimeout(() => {
        clearInterval(iv);
        pi = (pi + 1) % pat.length;
        if (pi === 0) { cycles += 1; paintCount(); opts && opts.onCycle && opts.onCycle(cycles); }
        if (running) tick();
      }, dur * 1000);
      timer.iv = iv;
    }
    function start() { running = true; pi = 0; startBtn.querySelector("span").textContent = "Pause"; root.classList.add("running"); tick(); }
    function stop() {
      running = false; if (timer) { clearTimeout(timer); clearInterval(timer.iv); }
      startBtn.querySelector("span").textContent = "Start"; root.classList.remove("running");
      orb.dataset.phase = "rest"; phase.textContent = cycles ? "Paused" : "Tap start"; secs.textContent = ""; P.hush();
    }
    paintCount();
    const root = h("div", { class: "breather" }, h("div", { class: "orb-wrap" }, orb, h("div", { class: "breath-read" }, phase, secs)), count, startBtn, picker, toggles);
    return { el: root, stop, start, get cycles() { return cycles; } };
  };

  /* ---------- SOS ---------- */
  P.startSOS = async function startSOS(fromLock) {
    const r = { id: P.uid(), createdAt: new Date().toISOString(), status: "held", sos: { state: [], sensations: [] }, debrief: null };
    const s = r.sos;
    const q = P.quoteFor("reset");
    let saved = false;

    const steps = [
      { id: "breathe", section: "Reset", title: "Slow your body down first.", help: "You’re safe. Nothing needs deciding right now. Just breathe with the circle.", nextLabel: "I’m steadier",
        render: (ctx) => { const b = P.breather({ onCycle: (n) => (s.breaths = n) }); ctx.onLeave(() => b.stop()); setTimeout(() => b.start(), 400); return b.el; } },
      { id: "ground", section: "Reset", title: "Ground yourself.", nextLabel: "Done",
        render: (ctx) => {
          let i = 0;
          const t = h("div", { class: "ground-t" }), d = h("p", { class: "ground-d" });
          const dots = h("div", { class: "ground-dots" }, C.grounding.map(() => h("span")));
          const show = () => {
            const g = C.grounding[i]; t.textContent = g.t; d.textContent = g.d;
            dots.querySelectorAll("span").forEach((x, j) => x.classList.toggle("on", j <= i));
            if (P.settings.voice) { P.hush(); P.say(g.t + " " + g.d, { rate: 0.85 }); }
          };
          show();
          const iv = setInterval(() => { if (i < C.grounding.length - 1) { i++; show(); } }, 14000);
          ctx.onLeave(() => clearInterval(iv));
          return h("div", { class: "ground", onclick: () => { if (i < C.grounding.length - 1) { i++; show(); } } }, dots, t, d, h("p", { class: "q-help small" }, "Moves on by itself. Tap to go faster."));
        } },
      { id: "state", section: "Reset", title: "Where did your body go?", help: "Pick any that fit. Naming it takes some of its power away.",
        render: () => P.choices({ options: C.states, selected: s.state, multi: true, onChange: (v) => (s.state = v) }) },
      { id: "body", section: "Reset", title: "What are you feeling in your body?", help: "Notice it without judging it. Next time you feel these, you’ll know what’s happening sooner.",
        render: () => h("div", { class: "stack" },
          P.chips({ options: C.sensations, selected: s.sensations, onChange: (v) => (s.sensations = v) }),
          P.area({ label: "Anything else", value: s.sensationNote, onInput: (v) => (s.sensationNote = v), rows: 2 })) },
      { id: "true", section: "Reset", title: "Is this actually true?", help: "What do you know for certain, right now? Facts only, not the story your head is telling you.",
        render: () => h("div", { class: "stack" }, P.area({ value: s.truth, onInput: (v) => (s.truth = v), placeholder: "What I know for sure is…", rows: 4 }), P.quote(q, "small")) },
      { id: "held", section: "Reset", title: "Want to send something?", help: "Write it here instead. Procopton holds it until you’ve done your debrief, then you decide what to do with it.",
        render: () => P.area({ value: s.held, onInput: (v) => (s.held = v), placeholder: "The message you want to send…", rows: 5 }) },
      { id: "level", section: "Reset", title: "How strong was it?",
        render: () => h("div", { class: "stack" },
          P.gauge({ label: "At its worst", value: s.peak, onChange: (v) => (s.peak = v), tone: "ember" }),
          P.gauge({ label: "Right now", value: s.now, onChange: (v) => (s.now = v), tone: "sea" })) },
      { id: "close", section: "Reset", title: "You caught it.", nextLabel: "Done for now",
        render: (ctx) => {
          const sup = P.settings.supportName && P.settings.supportPhone;
          return h("div", { class: "stack" },
            h("p", { class: "lead" }, "That’s the work. You noticed, you slowed down, and you didn’t let the old part of you drive."),
            s.held ? h("p", { class: "q-help" }, "Your message is held. You’ll see it again at the end of your debrief.") : null,
            h("p", { class: "q-help" }, "When you’re calm, do the debrief. That’s where the pattern actually changes."),
            P.btn("Debrief now", async () => { await save(); saved = true; ctx.close(); P.startDebrief(r.id); }, "calm"),
            sup ? h("a", { class: "btn ghost", href: "tel:" + P.settings.supportPhone.replace(/\s+/g, "") }, P.svg(P.icons.phone), h("span", null, `Call ${P.settings.supportName}`)) : null);
        } }
    ];

    async function save() { s.at = new Date().toISOString(); await P.saveReset(r); }
    P.flow({
      theme: "sea", steps, state: s, finishLabel: "Done for now",
      onSave: async () => { await save(); },
      onDone: () => { P.toast("Saved. Debrief when you’re ready."); fromLock ? P.lock() : P.go("#/reset"); },
      onClose: () => { if (fromLock) P.lock(); else P.route(); }
    });
  };

  /* ---------- Debrief ---------- */
  P.startDebrief = async function startDebrief(id) {
    let r = id ? await P.db.get("resets", id) : null;
    if (!r) r = { id: P.uid(), createdAt: new Date().toISOString(), status: "held", sos: null, debrief: null };
    const sos = r.sos || {};
    const d = r.debrief || {
      state: (sos.state || []).slice(), sensations: (sos.sensations || []).slice(), sensationNote: sos.sensationNote || "",
      cue: [], feelings: [], behaviours: [], needs: [], next: []
    };
    r.debrief = d;
    const settings = P.settings;

    const steps = [
      { id: "what", section: "Name it", title: "What happened?", help: "A few sentences. Where you were, what you saw or heard, what it set off in you.", autofocus: true,
        render: () => P.area({ value: d.what, onInput: (v) => (d.what = v), rows: 5, placeholder: "I was on the couch scrolling when…" }) },
      { id: "t1", section: "Trace it", title: "Just before it hit, how were you?", help: "How was the day going? Often things were good, and the old pattern pulled you back to what feels familiar.",
        render: () => P.area({ value: d.before, onInput: (v) => (d.before = v), rows: 3 }) },
      { id: "t2", section: "Trace it", title: "What set it off?", help: "The exact cue. Sometimes it’s small: a tone, a silence, the way a door closed.",
        render: () => h("div", { class: "stack" }, P.chips({ options: C.cues, selected: d.cue, onChange: (v) => (d.cue = v) }), P.area({ label: "In your words", value: d.cueNote, onInput: (v) => (d.cueNote = v), rows: 2 })) },
      { id: "t3", section: "Trace it", title: "What state did your body shift into?",
        render: () => P.choices({ options: C.states, selected: d.state, multi: true, onChange: (v) => (d.state = v) }) },
      { id: "t4", section: "Trace it", title: "What did you feel?", help: "Name the feeling under the reaction.",
        render: () => h("div", { class: "stack" }, P.chips({ options: C.feelings, selected: d.feelings, onChange: (v) => (d.feelings = v) }), P.area({ label: "Anything else", value: d.feelingNote, onInput: (v) => (d.feelingNote = v), rows: 2 })) },
      { id: "t5", section: "Trace it", title: "Where did you feel it in your body?", help: "Close your eyes and go back to the moment. Your early warning signs live here.",
        render: () => h("div", { class: "stack" }, P.chips({ options: C.sensations, selected: d.sensations, onChange: (v) => (d.sensations = v) }), P.area({ label: "Describe it", value: d.sensationNote, onInput: (v) => (d.sensationNote = v), rows: 2 })) },
      { id: "t6", section: "Trace it", title: "What thoughts ran through your head?",
        render: () => P.area({ value: d.thoughts, onInput: (v) => (d.thoughts = v), rows: 4, placeholder: "They don’t care. Here we go again…" }) },
      { id: "t7", section: "Trace it", title: "What did you do, or want to do, to protect yourself?",
        render: () => h("div", { class: "stack" }, P.chips({ options: C.behaviours, selected: d.behaviours, onChange: (v) => (d.behaviours = v) }), P.area({ label: "In your words", value: d.behaviourNote, onInput: (v) => (d.behaviourNote = v), rows: 2 })) },
      { id: "t8", section: "Trace it", title: "Which part of you showed up?", help: "How old does he feel? How is he different from the grounded man you are?",
        render: () => h("div", { class: "stack" },
          P.input({ label: "How old he feels", value: d.partAge, onInput: (v) => (d.partAge = v), type: "text", inputmode: "numeric", placeholder: "e.g. 8" }),
          P.area({ label: "Who he is", value: d.part, onInput: (v) => (d.part = v), rows: 4, placeholder: "The little boy who…" })) },
      { id: "t9", section: "Trace it", title: "What old belief did this seem to prove?", help: "The story the trigger confirms. For example: “People always leave,” or “I’m not enough.”",
        render: () => P.area({ value: d.belief, onInput: (v) => (d.belief = v), rows: 3, placeholder: "See, I knew…" }) },
      { id: "t10", section: "Trace it", title: "When did you first feel this as a boy?", help: "Go back to the earliest time you remember this same feeling. Who was there? What happened? What did you have to do with it?",
        render: () => P.area({ value: d.origin, onInput: (v) => (d.origin = v), rows: 6 }) },
      { id: "need", section: "The need", title: "What did that boy need, that he didn’t get?", help: "Underneath every protective reaction is a need that wasn’t met. Pick what fits.",
        render: () => P.choices({ options: C.needs, selected: d.needs, multi: true, onChange: (v) => (d.needs = v) }),
        validate: (st) => (st.needs && st.needs.length ? null : "Pick at least one need.") },
      { id: "hold", section: "Hold him", title: "Give him what he needed.", help: "Read it slowly, or play it aloud and close your eyes.", wide: true,
        render: (ctx) => {
          const needs = C.needs.filter((n) => d.needs.includes(n.id));
          const lines = [...C.holdOpen, ...needs.flatMap((n) => n.say), ...C.holdClose];
          const list = h("ol", { class: "hold" }, lines.map((l, i) => h("li", { class: i >= C.holdOpen.length && i < C.holdOpen.length + needs.flatMap((n) => n.say).length ? "say" : "" }, l)));
          let playing = false, at = 0;
          const playBtn = P.btn("Play aloud", () => (playing ? stop() : play()), "calm", P.icons.play);
          function mark() { list.querySelectorAll("li").forEach((li, i) => li.classList.toggle("now", playing && i === at)); }
          function speakNext() {
            if (!playing || at >= lines.length) { stop(); return; }
            mark();
            const li = list.children[at]; if (li) li.scrollIntoView({ block: "center", behavior: "smooth" });
            P.say(lines[at], { rate: 0.82, onend: () => setTimeout(() => { at++; speakNext(); }, 2600) });
          }
          function play() { if (!("speechSynthesis" in window)) { P.toast("Voice isn’t available on this device."); return; } playing = true; at = 0; playBtn.querySelector("span").textContent = "Stop"; speakNext(); }
          function stop() { playing = false; P.hush(); playBtn.querySelector("span").textContent = "Play aloud"; mark(); }
          ctx.onLeave(stop);
          return h("div", { class: "stack" }, h("div", { class: "row" }, playBtn,
            settings.holdUrl ? h("a", { class: "btn ghost", href: settings.holdUrl, target: "_blank", rel: "noopener" }, "Open Ryan’s resourcing hold") : null), list);
        } },
      { id: "true2", section: "Hold him", title: "From here, what’s actually true about today?", help: "Some of today might be real. Some of it is the echo of back then. Separate the two.",
        render: () => h("div", { class: "stack" },
          sos.truth ? h("div", { class: "echo" }, h("span", { class: "field-label" }, "What you wrote in the moment"), h("p", null, sos.truth)) : null,
          P.area({ value: d.truth, onInput: (v) => (d.truth = v), rows: 4, placeholder: "What’s true now is…" })) },
      { id: "respond", section: "Respond", title: "Now respond as the man.", help: "Short and honest. This is what you’d actually say.",
        render: () => h("div", { class: "stack" },
          P.area({ label: "What I feel", value: d.feel, onInput: (v) => (d.feel = v), rows: 2, placeholder: "I felt ___ when ___." }),
          P.area({ label: "What I need, or want to ask for", value: d.ask, onInput: (v) => (d.ask = v), rows: 2 }),
          h("div", { class: "field" }, h("span", { class: "field-label" }, "My next move"), P.chips({ options: C.nextMoves, selected: d.next, onChange: (v) => (d.next = v) }))) },
      { id: "heldmsg", section: "Respond", title: "Your held message.", when: () => !!(sos.held && sos.held.trim()),
        help: "You wrote this in the moment. Now that you’re grounded, what do you want to do with it?",
        render: (ctx) => {
          const box = h("div", { class: "stack" });
          const draw = () => {
            box.innerHTML = "";
            box.append(h("div", { class: "echo" }, h("p", null, sos.held)),
              P.chips({ options: ["Delete it", "Rewrite it", "Still send it"], selected: d.heldDecision ? [d.heldDecision] : [], single: true, onChange: (v) => { d.heldDecision = v[0]; draw(); } }));
            if (d.heldDecision === "Rewrite it") box.append(P.area({ label: "Rewritten from the grounded place", value: d.rewrite || "", onInput: (v) => (d.rewrite = v), rows: 4 }), P.btn("Copy rewrite", () => P.copy(d.rewrite || ""), "ghost"));
            if (d.heldDecision === "Still send it") box.append(P.btn("Copy message", () => P.copy(sos.held), "ghost"));
          };
          draw();
          return box;
        } },
      { id: "done", section: "Done", title: "That’s the full loop.", nextLabel: "Save debrief",
        render: () => {
          const needs = C.needs.filter((n) => d.needs.includes(n.id)).map((n) => n.name.toLowerCase());
          return h("div", { class: "stack" },
            h("p", { class: "lead" }, "You traced it back to where it started and gave that part of you what it needed."),
            needs.length ? h("p", { class: "q-help" }, `Need met today: ${needs.join(", ")}.`) : null,
            h("p", { class: "q-help" }, "It’s saved to your trigger map. The more of these you do, the clearer your patterns get, and the weaker the charge becomes."));
        } }
    ];

    P.flow({
      theme: "sea", steps, state: d, finishLabel: "Save debrief",
      onSave: async (state, done) => {
        r.debrief = state;
        if (done) { r.status = "complete"; state.completedAt = new Date().toISOString(); }
        await P.saveReset(r);
      },
      onDone: () => { P.toast("Debrief saved"); P.go("#/reset"); P.route(); },
      onClose: () => P.route()
    });
  };

  /* ---------- Reset screen ---------- */
  P.screens = P.screens || {};
  P.screens.reset = async function resetScreen(view) {
    const resets = await P.allResets();
    const waiting = resets.filter((r) => r.status !== "complete");
    const done = resets.filter((r) => r.status === "complete");
    const q = P.quoteFor("reset");

    view.append(...[
      h("section", { class: "reset-hero" },
        h("button", { type: "button", class: "sos", onclick: () => P.startSOS(false), "aria-label": "I’m triggered. Start Reset." },
          h("span", { class: "sos-ring" }), h("span", { class: "sos-ring two" }),
          h("span", { class: "sos-label" }, "I’m triggered")),
        h("p", { class: "reset-sub" }, "Breathe, ground, and catch it. Two to five minutes.")),
      waiting.length ? h("section", { class: "block" },
        h("h2", { class: "block-title" }, "Waiting for a debrief"),
        h("div", { class: "rows" }, waiting.map((r) => P.resetRow(r, () => P.startDebrief(r.id))))) : null,
      h("section", { class: "block" },
        P.btn("Start a debrief", () => P.startDebrief(null), "wide outline"),
        h("p", { class: "q-help small" }, "For something that happened earlier, or a trigger from the past you want to trace.")),
      P.triggerMap(resets),
      done.length ? h("section", { class: "block" },
        h("h2", { class: "block-title" }, "Past debriefs"),
        h("div", { class: "rows" }, done.slice(0, 30).map((r) => P.resetRow(r, () => P.viewReset(r))))) : null,
      h("section", { class: "block" }, P.quote(q, "small"))
    ].filter(Boolean));
  };

  P.resetRow = function resetRow(r, onclick) {
    const d = r.debrief || {}, s = r.sos || {};
    const label = (d.what && d.what.split("\n")[0]) || (s.truth && s.truth.split("\n")[0]) || (r.status === "complete" ? "Debrief" : "Caught in the moment");
    const when = `${P.fmtShort(P.keyOf(new Date(r.createdAt)))}, ${P.fmtTime(r.createdAt)}`;
    const meta = r.status === "complete" ? (d.needs && d.needs.length ? C.needs.filter((n) => d.needs.includes(n.id)).map((n) => n.name).join(", ") : "Complete") : (s.peak ? `Peak ${s.peak}, after ${s.now || "–"}` : "Not debriefed yet");
    return h("button", { type: "button", class: "list-row", onclick },
      h("span", { class: "list-main" }, h("span", { class: "list-title" }, label.length > 70 ? label.slice(0, 68) + "…" : label), h("span", { class: "list-meta" }, `${when}. ${meta}`)),
      h("span", { class: "list-go", "aria-hidden": "true" }, P.svg(P.icons.back, "flip")));
  };

  P.viewReset = function viewReset(r) {
    const d = r.debrief || {}, s = r.sos || {};
    const names = (ids, list) => ids && ids.length ? list.filter((x) => ids.includes(x.id)).map((x) => x.name).join(", ") : "";
    const rows = [
      ["What happened", d.what], ["Before", d.before], ["Cue", [...(d.cue || []), d.cueNote].filter(Boolean).join(". ")],
      ["State", names(d.state, C.states)], ["Felt", [...(d.feelings || []), d.feelingNote].filter(Boolean).join(". ")],
      ["Body", [...(d.sensations || []), d.sensationNote].filter(Boolean).join(". ")], ["Thoughts", d.thoughts],
      ["Protected by", [...(d.behaviours || []), d.behaviourNote].filter(Boolean).join(". ")],
      ["The part", [d.partAge ? `About ${d.partAge}` : "", d.part].filter(Boolean).join(". ")],
      ["Old belief", d.belief], ["Where it started", d.origin], ["Need", names(d.needs, C.needs)],
      ["What’s true", d.truth], ["I feel", d.feel], ["I need", d.ask], ["Next move", (d.next || []).join(", ")],
      ["Held message", s.held ? `${s.held}${d.heldDecision ? ` (${d.heldDecision.toLowerCase()})` : ""}` : ""]
    ].filter(([, v]) => v && String(v).trim());
    P.sheet({
      title: `${P.fmtDay(P.keyOf(new Date(r.createdAt)))}, ${P.fmtTime(r.createdAt)}`,
      body: h("dl", { class: "detail" }, rows.map(([k, v]) => [h("dt", null, k), h("dd", null, v)])),
      actions: [
        { label: "Delete", cls: "ghost danger", onClick: async () => { if (confirm("Delete this entry for good?")) { await P.db.del("resets", r.id); P.route(); } else return true; } },
        { label: "Edit", cls: "ghost", onClick: () => P.startDebrief(r.id) },
        { label: "Close", cls: "primary" }
      ]
    });
  };

  /* ---------- Trigger map ---------- */
  P.triggerMap = function triggerMap(resets) {
    const done = resets.filter((r) => r.debrief && r.status === "complete");
    const count = (arrs) => { const m = new Map(); arrs.flat().filter(Boolean).forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5); };
    const nameOf = (list) => (id) => (list.find((x) => x.id === id) || { name: id }).name;
    const sosWithLevels = resets.filter((r) => r.sos && r.sos.peak && r.sos.now);
    const block = h("section", { class: "block map" }, h("h2", { class: "block-title" }, "Your trigger map"));
    if (done.length < 2) {
      block.append(h("p", { class: "q-help" }, done.length ? "One debrief in. After a few more, your patterns show up here: your most common cues, feelings, needs and the beliefs that keep getting triggered." : "Your patterns show up here once you’ve done a couple of debriefs: your most common cues, feelings, needs and the beliefs that keep getting triggered."));
      return block;
    }
    const groups = [
      ["Most common cues", count(done.map((r) => r.debrief.cue || []))],
      ["Where your body goes", count(done.map((r) => r.debrief.state || [])).map(([k, v]) => [nameOf(C.states)(k), v])],
      ["What you feel underneath", count(done.map((r) => r.debrief.feelings || []))],
      ["How you protect yourself", count(done.map((r) => r.debrief.behaviours || []))],
      ["What the boy needs", count(done.map((r) => r.debrief.needs || [])).map(([k, v]) => [nameOf(C.needs)(k), v])],
      ["Early warning signs", count(done.map((r) => r.debrief.sensations || []))]
    ].filter(([, list]) => list.length);
    block.append(h("p", { class: "q-help" }, `From ${done.length} debriefs.`));
    if (sosWithLevels.length) {
      const avg = (k) => (sosWithLevels.reduce((t, r) => t + r.sos[k], 0) / sosWithLevels.length).toFixed(1);
      block.append(h("div", { class: "drop" }, h("span", { class: "drop-n" }, avg("peak")), h("span", { class: "drop-line" }), h("span", { class: "drop-n calm" }, avg("now")),
        h("span", { class: "drop-label" }, "Average charge at its worst, and after Reset")));
    }
    groups.forEach(([title, list]) => {
      const max = list[0][1];
      block.append(h("div", { class: "bars" }, h("h3", null, title), list.map(([k, v]) => h("div", { class: "bar-row" },
        h("span", { class: "bar-k" }, k), h("span", { class: "bar-track" }, h("span", { class: "bar-fill", style: { width: (v / max) * 100 + "%" } })), h("span", { class: "bar-v" }, String(v))))));
    });
    const beliefs = done.map((r) => r.debrief.belief).filter((b) => b && b.trim()).slice(0, 4);
    if (beliefs.length) block.append(h("div", { class: "bars" }, h("h3", null, "Beliefs that keep getting poked"), h("ul", { class: "beliefs" }, beliefs.map((b) => h("li", null, b)))));
    return block;
  };
})();
