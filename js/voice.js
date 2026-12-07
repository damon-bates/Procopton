/* Procopton — inner voice: hear yourself in the morning, catch harsh self-talk through the day,
   meet the critic, and see the patterns. The steps come from Connor Beaton's talk on the inner critic, in our own words.
   Recordings are kept as text inside the kv store, so they stay on the phone and go into backups with everything else. */
window.P = window.P || {};
(function () {
  const h = P.h;

  const V = P.voiceContent = {
    boundary: "Enough. Don’t talk to me like that.",
    script: (name) => [
      `Morning${name ? ", " + name : ""}. It’s me.`,
      "That voice might show up today. It’ll say you’re behind, or you’re not good enough. You don’t have to fight it, and you don’t have to believe it.",
      "If it talks to you like rubbish, say: enough. Then ask: what’s true, and what’s my next move?",
      "Here’s what’s true. You’re up. You’re doing the work. You’re building something of your own.",
      "You don’t have to be perfect today. Keep your word to yourself, even if it’s the minimum. If you stuff something up, own it, fix it and move on.",
      "Talk to yourself like you’d talk to a good mate.",
      "One percent. Let’s go."
    ].join("\n\n"),
    starters: [
      { id: "s-stupid", text: "You’re so stupid.", answer: "I made a mistake. One mistake isn’t who I am." },
      { id: "s-never", text: "You never get anything right.", answer: "I got this one wrong. I get plenty right." },
      { id: "s-behind", text: "You should be further along by now.", answer: "I’ve started, and I’m further along than when I started." },
      { id: "s-lazy", text: "You’re lazy.", answer: "I’m tired. The minimum still counts, and I can do the minimum." },
      { id: "s-enough", text: "You’re not good enough.", answer: "I’m still learning this, and I keep showing up for it." },
      { id: "s-said", text: "Why did you say that?", answer: "It came out awkward. If it needs fixing, I’ll fix it. If not, it’s done." }
    ],
    moves: ["Fix it now", "Learn from it, move on", "Do the minimum", "Nothing to fix, let it go"],
    places: ["At work", "Driving", "Training", "Home alone", "With people", "On my phone", "In bed"],
    sides: [
      { name: "The critic", line: "Gets stuck into me." },
      { name: "The fighter", line: "Fires up when something feels unfair or unsafe." },
      { name: "The switch-off", line: "Goes numb, scrolls, checks out." },
      { name: "The big fixer", line: "Builds a huge plan to outrun the feeling." },
      { name: "The younger side", line: "Feels small, hurt or overlooked." },
      { name: "The healthy adult", line: "Steady. Sees it for what it is." }
    ],
    needs: ["Rest", "To feel safe", "Respect", "Someone to talk to", "To be noticed", "Some space", "Some kindness", "A bit of control"],
    fair: [
      { id: "fair", name: "Fair point, badly said", line: "There’s something in it. Keep the lesson, drop the insult." },
      { id: "abuse", name: "Just abuse", line: "Nothing to learn from it. Let it go." },
      { id: "both", name: "A bit of both", line: "Keep the useful bit. Leave the rest." },
      { id: "quiet", name: "Quiet day", line: "It mostly left me alone." }
    ],
    origins: ["Someone was hard on me", "I heard someone talk to themselves that way", "People around me tore each other down", "I didn’t get the attention I needed", "I felt like too much", "Shame was used to push me", "Something bad happened", "Not sure yet"],
    jobs: [
      { id: "right", name: "Notice what I did right", line: "Every day, point out what went well before anything else." },
      { id: "coach", name: "One fix, no insults", line: "Tell me the one thing to do better, then stop." },
      { id: "back", name: "Back me before hard things", line: "Remind me what I’ve already got through." },
      { id: "word", name: "Hold me to my word", line: "Remind me what I said I’d do, like a mate would." }
    ],
    times: [["Early, 4 to 8am", 4, 8], ["Morning, 8 to 12", 8, 12], ["Afternoon, 12 to 5", 12, 17], ["Evening, 5 to 9", 17, 21], ["Night, after 9", 21, 28]]
  };

  /* ---------- Data ---------- */
  const norm = (t) => (t || "").toLowerCase().replace(/[’‘]/g, "'").replace(/[^a-z0-9' ]+/g, " ").replace(/\s+/g, " ").trim();
  const split = (t) => (t || "").split("\n").map((s) => s.trim()).filter(Boolean);
  P.getLines = () => P.kv.get("criticLines", []);
  P.saveLines = (list) => P.kv.set("criticLines", list);
  P.getCritic = () => P.kv.get("critic", {});
  P.getScript = async () => { const s = await P.kv.get("voiceScript", ""); return s && s.trim() ? s : V.script(P.settings.name); };
  P.boundaryLine = (critic) => (critic && critic.boundary && critic.boundary.trim()) || V.boundary;

  async function upsertLine({ id, text, answer }) {
    const list = await P.getLines();
    let x = list.find((y) => y.id === id) || list.find((y) => norm(y.text) === norm(text));
    if (x) { if (answer && answer.trim()) x.answer = answer.trim(); }
    else { x = { id: id || P.uid(), text: text.trim(), answer: (answer || "").trim(), added: new Date().toISOString() }; list.push(x); }
    await P.saveLines(list);
    return x;
  }
  async function importLines(text) {
    const list = await P.getLines();
    split(text).forEach((t) => { if (!list.some((y) => norm(y.text) === norm(t))) list.push({ id: P.uid(), text: t, answer: "", added: new Date().toISOString() }); });
    await P.saveLines(list);
  }
  P.allCatches = (days) => days.flatMap((d) => (d.catches || []).map((c) => ({ ...c, key: d.key }))).sort((a, b) => (a.at < b.at ? 1 : -1));
  P.lastOnePercent = (days, key) => {
    const from = P.addDays(key, -7);
    const d = days.find((x) => x.key < key && x.key >= from && x.evening && x.evening.onePercent && x.evening.onePercent.trim());
    return d ? { text: d.evening.onePercent.trim(), label: d.key === P.addDays(key, -1) ? "Yesterday’s 1%" : `Your 1% from ${P.fmtDay(d.key, { weekday: "long" })}` } : null;
  };

  /* Older catches don’t have sides or needs, so always read them through these. */
  P.catchSides = (c) => (c.sides || []).join(", ");
  P.catchNeeds = (c) => [(c.needs || []).join(", "), (c.needNote || "").trim()].filter(Boolean).join(". ");

  /* ---------- When it’s more than criticism ---------- */
  const HEAVY = /\b(kill(ing)? (my|your)self|suicid\w*|end (it all|my life|your life|it)\b|better off (dead|without (me|you))|(hurt|harm|cut)(ting|ing)? (my|your)self|(want|wanna|deserve|ought|should) (to )?(die|be dead)|(don['’]?t|not) deserve to (live|be here)|no (point|reason) (in )?(living|to live|being here))/i;
  P.isHeavy = (t) => HEAVY.test(t || "");
  P.helpCard = function helpCard(strong) {
    const S = P.settings, sup = S.supportName && S.supportPhone;
    return h("div", { class: "help-card" + (strong ? " strong" : "") },
      strong ? h("p", { class: "help-lead" }, "This one’s not for you to answer alone. If any part of you might act on it, talk to a real person now.")
        : h("p", null, "If the voice ever turns to hurting yourself, or to people being better off without you, don’t answer it alone."),
      h("div", { class: "row" },
        h("a", { class: "btn small " + (strong ? "calm" : "outline"), href: "tel:131114" }, P.svg(P.icons.phone), h("span", null, "Lifeline 13 11 14")),
        sup ? h("a", { class: "btn small outline", href: "tel:" + S.supportPhone.replace(/\s+/g, "") }, P.svg(P.icons.phone), h("span", null, `Call ${S.supportName}`)) : null),
      h("p", { class: "q-help small" }, "Lifeline answers 24 hours a day. In an emergency, call 000."));
  };

  /* ---------- Recordings ---------- */
  const recKey = (id) => "rec:" + id;
  P.getRec = (id) => P.kv.get(recKey(id), null);
  P.saveRec = (id, rec) => P.kv.set(recKey(id), rec);
  P.delRec = (id) => P.db.del("kv", recKey(id));
  const toDataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(blob); });
  function toBlob(url) {
    const bin = atob(url.slice(url.indexOf(",") + 1)), u = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: url.slice(5, url.indexOf(";base64")) });
  }
  const mmss = (s) => `${Math.floor(s / 60)}:${P.pad(Math.floor(s % 60))}`;

  /* One recording plays at a time. Buttons listen for "p-audio" so they stay right even when a screen redraws. */
  let now = null;
  const ping = () => window.dispatchEvent(new Event("p-audio"));
  function listen(el, fn) {
    let seen = false;
    const f = () => { if (el.isConnected) seen = true; else if (seen) { window.removeEventListener("p-audio", f); return; } fn(); };
    window.addEventListener("p-audio", f);
  }
  P.stopAudio = () => { if (!now) return; const n = now; now = null; n.a.pause(); URL.revokeObjectURL(n.url); ping(); };
  P.playRec = (id, rec) => {
    P.stopAudio(); P.hush();
    const url = URL.createObjectURL(toBlob(rec.data)), a = new Audio(url), me = { id, a, url };
    now = me;
    a.addEventListener("timeupdate", () => { if (now === me) ping(); });
    a.addEventListener("ended", () => { if (now === me) P.stopAudio(); });
    const fail = () => { if (now === me) { P.stopAudio(); P.toast("Couldn’t play that. Try again, or record it again."); } };
    a.addEventListener("error", fail);
    if ("mediaSession" in navigator && window.MediaMetadata) try { navigator.mediaSession.metadata = new MediaMetadata({ title: "My voice", artist: "Procopton" }); } catch (e) {}
    a.play().catch(fail);
    ping();
  };
  P.playButton = function playButton(id, rec, label, cls) {
    const b = P.btn(label, () => (now && now.id === id ? P.stopAudio() : P.playRec(id, rec)), cls, P.icons.play);
    const paint = () => { const on = now && now.id === id; b.querySelector("span:last-child").textContent = on ? "Stop" : label; b.querySelector(".ico").innerHTML = on ? P.icons.stop : P.icons.play; };
    listen(b, paint); paint();
    return b;
  };

  /* Record, play, record again. Leaving the screen mid-recording saves what you have. */
  P.recorder = function recorder({ id, recordLabel = "Record", playLabel = "Play my voice", maxSecs = 240, onChange }) {
    let rec = null, state = "loading", note = "", mr = null, stream = null, t0 = 0, iv = null, gone = false, drop = false;
    const root = h("div", { class: "rec" });
    const time = h("span", { class: "rec-time" }), fill = h("span", { class: "rec-fill" });
    const release = () => { clearInterval(iv); if (stream) stream.getTracks().forEach((t) => t.stop()); stream = null; };

    function draw() {
      root.classList.toggle("live", state === "live");
      if (state === "loading") { root.replaceChildren(); return; }
      if (state === "live") {
        root.replaceChildren(h("div", { class: "rec-row" }, h("span", { class: "rec-dot", "aria-hidden": "true" }), h("span", { class: "rec-state" }, "Recording"), time),
          h("div", { class: "row" }, P.btn("Stop and save", () => stop(false), "small primary", P.icons.stop), P.btn("Cancel", () => stop(true), "small ghost")));
        return;
      }
      if (!rec) {
        root.replaceChildren(...[h("div", { class: "row" }, P.btn(state === "asking" ? "Waiting for the microphone" : recordLabel, start, "outline", P.icons.mic)), note ? h("p", { class: "rec-note", role: "alert" }, note) : null].filter(Boolean));
        return;
      }
      root.replaceChildren(...[
        h("div", { class: "row" }, P.playButton(id, rec, playLabel, "primary"), h("span", { class: "rec-time" }, mmss(rec.secs || 0))),
        h("div", { class: "rec-bar", "aria-hidden": "true" }, fill),
        h("div", { class: "row rec-more" },
          h("button", { type: "button", class: "text-btn muted", onclick: start }, "Record again"),
          h("button", { type: "button", class: "text-btn muted", onclick: async () => { if (!confirm("Delete this recording?")) return; if (now && now.id === id) P.stopAudio(); await P.delRec(id); rec = null; draw(); onChange && onChange(null); } }, "Delete")),
        note ? h("p", { class: "rec-note", role: "alert" }, note) : null].filter(Boolean));
      progress();
    }
    function progress() { const on = now && now.id === id; fill.style.width = on && rec && rec.secs ? Math.min(100, (now.a.currentTime / rec.secs) * 100) + "%" : "0%"; }

    async function start() {
      if (state === "asking" || state === "live") return;
      P.stopAudio(); P.hush(); note = "";
      if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder)) { note = "This browser can’t record. Open Procopton in Chrome and try again."; draw(); return; }
      state = "asking"; draw();
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
      catch (e) {
        state = "idle";
        note = e && e.name === "NotAllowedError" ? "The microphone is blocked. Press and hold the Procopton icon, open App info, then Permissions, and allow the microphone."
          : e && e.name === "NotFoundError" ? "No microphone found." : "Couldn’t start the microphone. Close any other app that’s using it and try again.";
        draw(); return;
      }
      if (gone) { release(); return; }
      const type = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
      const chunks = []; drop = false;
      mr = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: 48000 });
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        const secs = (Date.now() - t0) / 1000, mime = mr.mimeType || type || "audio/webm";
        release(); state = "idle";
        if (!drop && (secs < 1 || !chunks.length)) { drop = true; P.toast("That was too short to save."); }
        if (!drop) {
          try {
            const next = { data: await toDataUrl(new Blob(chunks, { type: mime })), secs: Math.round(secs), at: new Date().toISOString() };
            await P.saveRec(id, next); rec = next; P.toast("Recording saved"); onChange && onChange(rec);
          } catch (e) { note = "Couldn’t save that recording. Your phone may be low on space."; }
        }
        draw();
      };
      t0 = Date.now(); time.textContent = "0:00"; state = "live";
      iv = setInterval(() => { const s = (Date.now() - t0) / 1000; time.textContent = mmss(s); if (s >= maxSecs) stop(false); }, 250);
      mr.start(1000); P.buzz(30); draw();
    }
    function stop(cancel) { drop = cancel; if (mr && mr.state !== "inactive") mr.stop(); }

    listen(root, progress);
    P.getRec(id).then((r) => { rec = r; state = "idle"; draw(); });
    return { el: root, leave: () => { gone = true; if (state === "live") stop(false); if (now && now.id === id) P.stopAudio(); } };
  };

  /* ---------- Morning message ---------- */
  P.morningVoice = function morningVoice({ proof, showPhoneVoice } = {}) {
    const words = h("div", { class: "script" });
    const alt = h("div", { class: "row" });
    const paint = async () => { const s = await P.getScript(); words.replaceChildren(...s.split(/\n\s*\n/).map((p) => h("p", null, p.trim()))); };
    const paintAlt = (rec) => alt.replaceChildren(...[
      h("button", { type: "button", class: "text-btn", onclick: edit }, "Edit the words"),
      showPhoneVoice && !rec && "speechSynthesis" in window ? h("button", { type: "button", class: "text-btn muted", onclick: async () => { P.hush(); P.say(await P.getScript(), { rate: 0.9 }); } }, "Read it to me") : null].filter(Boolean));
    function edit() {
      let draft = "";
      const box = h("div", { class: "stack" });
      const fillBox = (t) => { draft = t; box.replaceChildren(P.area({ label: "Say it how you’d actually say it", value: t, onInput: (x) => (draft = x), rows: 9 }), h("p", { class: "q-help small" }, "Use your own name and “you”. Leave a blank line between parts. If you change the words, record it again.")); };
      P.getScript().then(fillBox);
      P.sheet({ title: "Your morning message", body: box, actions: [
        { label: "Starter words", cls: "ghost", onClick: () => { fillBox(V.script(P.settings.name)); return true; } },
        { label: "Cancel", cls: "ghost" },
        { label: "Save", cls: "primary", onClick: async () => { await P.kv.set("voiceScript", draft.trim()); await paint(); P.toast("Saved"); } }] });
    }
    const r = P.recorder({ id: "morning", recordLabel: "Record it in my voice", onChange: paintAlt });
    paint(); paintAlt(true); P.getRec("morning").then(paintAlt);
    return { leave: () => { r.leave(); P.hush(); }, el: h("div", { class: "stack" }, r.el,
      proof ? h("div", { class: "echo proof" }, h("span", { class: "field-label" }, proof.label), h("p", null, proof.text)) : null, words, alt) };
  };

  /* ---------- Catch it ---------- */
  P.startCatch = async function startCatch() {
    const key = P.todayKey();
    const [mine, critic, days] = await Promise.all([P.getLines(), P.getCritic(), P.allDays()]);
    const uses = {}; P.allCatches(days).forEach((c) => { uses[c.lineId] = (uses[c.lineId] || 0) + 1; });
    const own = mine.slice().sort((a, b) => (uses[b.id] || 0) - (uses[a.id] || 0) || (a.added < b.added ? 1 : -1));
    const spare = own.length >= 6 ? [] : V.starters.filter((s) => !own.some((o) => o.id === s.id || norm(o.text) === norm(s.text)));
    const lines = own.concat(spare).slice(0, Math.max(8, Math.min(own.length, 12)));
    const c = { id: P.uid(), at: new Date().toISOString(), lineId: "", line: "", sides: [], needs: [], needNote: "", answer: "", move: "", place: "" };
    let typed = "";

    const steps = [
      { id: "line", section: "Catch it", title: "What did the voice just say?",
        render: () => {
          const list = P.choices({ options: lines.map((x) => ({ id: x.id, name: x.text })), selected: c.lineId && !typed ? [c.lineId] : [], onChange: (v) => {
            const x = lines.find((y) => y.id === v[0]); c.lineId = x.id; c.line = x.text; c.answer = x.answer || ""; typed = ""; area.querySelector("textarea").value = ""; } });
          const area = P.area({ label: "Write it, word for word", value: typed, rows: 2, onInput: (t) => {
            typed = t; list.querySelectorAll(".choice.on").forEach((b) => { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); });
            const same = lines.find((y) => norm(y.text) === norm(t)); c.lineId = same ? same.id : ""; c.line = t.trim(); c.answer = same ? same.answer || "" : ""; } });
          return h("div", { class: "stack" }, area, h("div", { class: "field" }, h("span", { class: "field-label" }, "Or pick one"), list));
        },
        validate: () => (c.line ? null : "Pick a line, or write what it said.") },
      { id: "enough", section: "Set the line", title: "Would you let someone say that to a mate?",
        render: (ctx) => h("div", { class: "stack" },
          h("div", { class: "echo said" }, h("span", { class: "field-label" }, "It said"), h("p", null, c.line)),
          P.isHeavy(c.line) ? P.helpCard(true) : null,
          h("p", { class: "q-help" }, "Say it out loud if you can:"),
          h("p", { class: "boundary" }, P.boundaryLine(critic)),
          h("button", { type: "button", class: "text-btn muted", onclick: () => { ctx.close(); P.startSOS(false); } }, "This one’s big. Take me to Reset")),
        after: (ctx) => ctx.setNext("Enough", "primary enough"),
        validate: () => { P.buzz([60, 40, 60]); return null; } },
      { id: "under", section: "Underneath", title: "What was going on underneath?", help: "Tap what fits, or skip it.",
        render: () => {
          const about = h("p", { class: "q-help small side-about", "aria-live": "polite" });
          const paint = () => { about.replaceChildren(...V.sides.filter((s) => c.sides.includes(s.name)).map((s) => h("span", null, `${s.name}: ${s.line.charAt(0).toLowerCase()}${s.line.slice(1)}`))); about.hidden = !c.sides.length; };
          paint();
          return h("div", { class: "stack" },
            h("div", { class: "field" }, h("span", { class: "field-label" }, "Which side showed up?"), P.chips({ options: V.sides.map((s) => s.name), selected: c.sides, onChange: (v) => { c.sides = v; paint(); } }), about),
            h("div", { class: "field" }, h("span", { class: "field-label" }, "What did I need right then?"), P.chips({ options: V.needs, selected: c.needs, onChange: (v) => (c.needs = v) })),
            P.area({ label: "Or in my own words", value: c.needNote, onInput: (v) => (c.needNote = v), rows: 2 }));
        } },
      { id: "true", section: "Answer it", title: "What’s actually true?", help: "Facts, not a pep talk. Something you believe right now.", nextLabel: "That’s true",
        render: (ctx) => {
          const own = h("div", { class: "row" });
          if (c.lineId) P.getRec("line-" + c.lineId).then((r) => { if (r) own.append(P.playButton("line-" + c.lineId, r, "Hear my answer", "small outline")); });
          ctx.onLeave(() => P.stopAudio());
          return h("div", { class: "stack" }, h("div", { class: "echo said" }, h("p", null, c.line)), P.area({ value: c.answer, onInput: (t) => (c.answer = t), rows: 3, placeholder: "What’s true is…" }), own);
        },
        validate: () => (c.answer && c.answer.trim() ? null : "Write one true thing first. It can be small.") },
      { id: "move", section: "Next move", title: "What’s the next move?",
        render: () => h("div", { class: "stack" },
          P.chips({ options: V.moves, selected: c.move ? [c.move] : [], single: true, onChange: (v) => (c.move = v[0] || "") }),
          h("div", { class: "field" }, h("span", { class: "field-label" }, "Where were you? (optional)"), P.chips({ options: V.places, selected: c.place ? [c.place] : [], single: true, onChange: (v) => (c.place = v[0] || "") }))) }
    ];

    P.flow({
      theme: "day", steps, state: c, finishLabel: "Done",
      onSave: async (state, done) => {
        if (!c.line) return;
        if (done || c.answer.trim()) { const x = await upsertLine({ id: c.lineId, text: c.line, answer: c.answer }); c.lineId = x.id; }
        const d = await P.getDay(key);
        d.catches = (d.catches || []).filter((x) => x.id !== c.id).concat({ ...c, answer: c.answer.trim(), done: !!done || !!c.done });
        await P.saveDay(d);
      },
      onDone: async () => { const n = ((await P.getDay(key)).catches || []).length; P.toast(n > 1 ? `Caught it. That’s ${n} today.` : "Caught it. That’s the win."); P.route(); },
      onClose: () => P.route()
    });
  };

  P.catchRow = function catchRow(c) {
    return h("button", { type: "button", class: "list-row", onclick: () => P.sheet({
      title: `${P.fmtShort(c.key)}, ${P.fmtTime(c.at)}`,
      body: h("dl", { class: "detail" }, [["It said", c.line], ["Side that showed up", P.catchSides(c)], ["What I needed", P.catchNeeds(c)], ["I said back", c.answer], ["Next move", c.move], ["Where", c.place]].filter(([, v]) => v).map(([k, v]) => [h("dt", null, k), h("dd", null, v)])),
      actions: [{ label: "Delete", cls: "ghost danger", onClick: async () => { const d = await P.getDay(c.key); d.catches = (d.catches || []).filter((x) => x.id !== c.id); await P.saveDay(d); P.route(); } }, { label: "Close", cls: "primary" }] }) },
      h("span", { class: "list-main" }, h("span", { class: "list-title" }, c.line), h("span", { class: "list-meta" }, `${P.fmtTime(c.at)}${c.answer ? ". " + c.answer : ""}`)));
  };

  /* ---------- Today ---------- */
  P.voiceNode = async function voiceNode(day) {
    const n = (day.catches || []).length, rec = await P.getRec("morning");
    return { meta: n ? `${n} caught` : null, body: [
      h("p", { class: "node-sum" }, n ? "Catching it is the win, even when the line still stings." : "When it gets stuck into you, catch it and answer it. Under a minute."),
      h("div", { class: "row" }, P.btn("Catch it", P.startCatch, "small primary"), rec ? P.playButton("morning", rec, "Play my voice", "small outline") : null,
        h("a", { href: "#/voice", class: "btn small ghost" }, rec ? "Open" : "Record my message"))] };
  };

  /* ---------- Evening ---------- */
  P.eveningVoice = function eveningVoice(e, catches) {
    const box = h("div", { class: "stack" }), more = h("div");
    const paint = () => more.replaceChildren(...(e.voice === "fair" || e.voice === "both" ? [P.area({ label: "The useful bit, without the insult", value: e.voiceLesson, onInput: (v) => (e.voiceLesson = v), rows: 2, placeholder: "Next time I’ll…" })] : []));
    paint();
    box.append(...[
      catches.length ? h("div", { class: "echo" }, h("span", { class: "field-label" }, catches.length === 1 ? "Caught once today" : `Caught ${catches.length} times today`), h("ul", { class: "log mini" }, catches.map((c) => h("li", null, h("span", { class: "log-t" }, P.fmtTime(c.at)), h("span", { class: "log-x" }, c.line))))) : null,
      P.gauge({ label: "How I talked to myself", hint: "1 is brutal, 10 is like a good mate", value: e.voiceScore, onChange: (v) => (e.voiceScore = v) }),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "Was the voice fair?"), P.choices({ options: V.fair, selected: e.voice ? [e.voice] : [], onChange: (v) => { e.voice = v[0]; paint(); } })),
      more].filter(Boolean));
    return box;
  };

  /* ---------- Meet the critic ---------- */
  P.startCritic = async function startCritic() {
    const st = { origins: [], ...(await P.getCritic()) };
    if (!st.says) st.says = (await P.getLines()).map((x) => x.text).join("\n");
    const jobText = () => { const j = V.jobs.find((x) => x.id === st.job); return (st.jobNote && st.jobNote.trim()) || (j ? j.line : ""); };
    const end = (t) => (/[.!?]$/.test(t) ? t : t + ".");
    const letter = () => [
      st.protect && st.protect.trim() ? `I know what you’ve been trying to protect me from: ${end(st.protect.trim())}` : "I know you’ve been trying to look after me.",
      "I don’t need you to do it that way any more.", P.boundaryLine(st),
      jobText() ? `Here’s your new job. ${end(jobText())}` : "", "I’ll take it from here."].filter(Boolean).join("\n\n");
    let rec = null;

    const steps = [
      { id: "intro", section: "Meet the critic", title: "Find out who’s been talking.", nextLabel: "Start",
        render: () => h("div", { class: "stack" },
          h("p", { class: "lead" }, "You’re not here to kill the voice off. Fighting it feeds it. You’re here to work out where it came from, set some rules and give it a better job."),
          h("p", { class: "q-help" }, "Takes about 15 minutes. Skip anything you like. It saves as you go, so you can stop and come back."),
          h("p", { class: "q-help" }, "This can stir up old stuff. If it gets heavy, close it and use Reset. Deep memories are better opened with a psychologist beside you, and what you write here is a good place to start with them."),
          P.helpCard(false)) },
      { id: "says", section: "Listen", title: "What does it say to you?", help: "On a normal day, word for word. One line each. Nobody else sees this.", autofocus: true,
        render: () => P.area({ value: st.says, onInput: (v) => (st.says = v), rows: 7, placeholder: "You always stuff it up.\nEveryone else has worked it out." }) },
      { id: "aloud", section: "Listen", title: "Now read it out loud.", help: "Slowly, like you’re saying it to a mate who’s having a hard time.", when: () => split(st.says).length > 0,
        render: () => h("div", { class: "stack" }, P.isHeavy(st.says) ? P.helpCard(true) : null, h("ul", { class: "beliefs" }, split(st.says).map((t) => h("li", null, t))),
          P.area({ label: "What do you notice, hearing it?", value: st.notice, onInput: (v) => (st.notice = v), rows: 3 })) },
      { id: "who", section: "Trace it", title: "Who does it sound like?", help: "A person, a few people, or a place. It might be how someone spoke to you, to themselves or to each other.",
        render: () => h("div", { class: "stack" }, P.area({ label: "It reminds me of", value: st.who, onInput: (v) => (st.who = v), rows: 3 }),
          P.area({ label: "Lines I’ve heard before, and where", value: st.familiar, onInput: (v) => (st.familiar = v), rows: 3 })) },
      { id: "origins", section: "Trace it", title: "What was going on when it started?", help: "Pick any that fit. One sentence is plenty. You don’t have to go into the memory.",
        render: () => h("div", { class: "stack" }, P.chips({ options: V.origins, selected: st.origins, onChange: (v) => (st.origins = v) }),
          P.area({ label: "In a sentence (optional)", value: st.originNote, onInput: (v) => (st.originNote = v), rows: 3 })) },
      { id: "protect", section: "What it wants", title: "What is it trying to protect you from?", help: "Go a layer deeper than “failing”. What would failing have meant back then?",
        render: () => P.area({ value: st.protect, onInput: (v) => (st.protect = v), rows: 4, placeholder: "Being laughed at. Being left out." }) },
      { id: "want", section: "What it wants", title: "What is it trying to get for you?", help: "Approval, safety, belonging, respect. It’s been working hard for something.",
        render: () => P.area({ value: st.want, onInput: (v) => (st.want = v), rows: 4 }) },
      { id: "rules", section: "Set the rules", title: "What’s okay, and what isn’t?",
        render: () => h("div", { class: "stack" },
          P.area({ label: "It can", value: st.okay, onInput: (v) => (st.okay = v), rows: 2, placeholder: "Point out a mistake once." }),
          P.area({ label: "It can’t", value: st.notOkay, onInput: (v) => (st.notOkay = v), rows: 2, placeholder: "Call me names. Bring up old stuff." }),
          P.area({ label: "What I say when it crosses the line", value: st.boundary || V.boundary, onInput: (v) => (st.boundary = v), rows: 2 }),
          h("p", { class: "q-help small" }, "A bit of anger behind it is fine. This is the line you’ll see every time you use Catch it.")) },
      { id: "job", section: "A new job", title: "Give it something useful to do.", help: "Pick one, or write your own.",
        render: () => h("div", { class: "stack" }, P.choices({ options: V.jobs, selected: st.job ? [st.job] : [], onChange: (v) => (st.job = v[0]) }),
          P.area({ label: "In my own words (optional)", value: st.jobNote, onInput: (v) => (st.jobNote = v), rows: 2 })) },
      { id: "tell", section: "A new job", title: "Tell it.", help: "Change the words until they’re yours, then say it out loud. Record it if you want to hear it again.",
        render: (ctx) => {
          const auto = letter();
          if (!st.letter || st.letter === st.letterAuto) { st.letter = auto; st.letterAuto = auto; }
          rec = P.recorder({ id: "critic", recordLabel: "Record it", playLabel: "Play it" });
          ctx.onLeave(() => rec.leave());
          return h("div", { class: "stack" }, rec.el, P.area({ value: st.letter, onInput: (v) => (st.letter = v), rows: 9 }));
        } },
      { id: "done", section: "Done", title: "Now you know who you’re dealing with.", nextLabel: "Save",
        render: () => h("div", { class: "stack" },
          h("p", { class: "lead" }, "It won’t change overnight. Give it three to six months of catching it and giving it the new job."),
          h("p", { class: "q-help" }, "Your lines are ready in Catch it. Come back here in a month and see what’s changed."),
          h("p", { class: "q-help" }, "You can share a summary with your psychologist from the Inner voice page.")) }
    ];
    steps.forEach((s) => { const r = s.render; s.render = (ctx) => { st.step = s.id; return r(ctx); }; });

    P.flow({
      theme: "dusk", steps, state: st, finishLabel: "Save", startAt: st.completedAt ? null : st.step,
      onSave: async (state, done) => { if (done) { st.completedAt = new Date().toISOString(); st.step = ""; } await P.kv.set("critic", st); },
      onDone: async () => { await importLines(st.says); P.toast("Saved"); P.route(); },
      onClose: async () => { await importLines(st.says); P.route(); }
    });
  };
  const criticRows = (c) => {
    const job = V.jobs.find((x) => x.id === c.job);
    return [["What I noticed hearing it", c.notice], ["Who it sounds like", c.who], ["Lines I’ve heard before", c.familiar], ["When it started", [(c.origins || []).join(", "), c.originNote].filter(Boolean).join(". ")],
      ["Protecting me from", c.protect], ["Trying to get me", c.want], ["It can", c.okay], ["It can’t", c.notOkay], ["My line", c.boundary], ["Its new job", (c.jobNote && c.jobNote.trim()) || (job && job.line)]].filter(([, v]) => v && String(v).trim());
  };

  /* ---------- Patterns ---------- */
  P.voicePatterns = function voicePatterns(days) {
    const today = P.todayKey(), from = P.addDays(today, -29);
    const recent = days.filter((d) => d.key >= from), catches = P.allCatches(recent);
    const between = (a, b) => catches.filter((c) => c.key >= P.addDays(today, a) && c.key <= P.addDays(today, b)).length;
    const tally = (list) => { const m = new Map(); list.filter(Boolean).forEach((x) => m.set(x, (m.get(x) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5); };
    const names = {}; catches.forEach((c) => { names[c.lineId || norm(c.line)] = names[c.lineId || norm(c.line)] || c.line; });
    const slot = (c) => { let hr = new Date(c.at).getHours(); if (hr < 4) hr += 24; return (V.times.find(([, a, b]) => hr >= a && hr < b) || [""])[0]; };
    const byKey = Object.fromEntries(recent.map((d) => [d.key, d]));
    const keys = []; for (let i = 29; i >= 0; i--) keys.push(P.addDays(today, -i));
    const scores = keys.map((k) => (byKey[k] && byKey[k].evening && byKey[k].evening.at && byKey[k].evening.voiceScore) || null);
    const fair = recent.map((d) => d.evening && d.evening.at && d.evening.voice).filter(Boolean);
    return {
      total: catches.length, week: between(-6, 0), prev: between(-13, -7),
      perDay: keys.map((k) => ((byKey[k] && byKey[k].catches) || []).length), scores,
      lines: tally(catches.map((c) => c.lineId || norm(c.line))).map(([k, n]) => [names[k], n]),
      sides: tally(catches.flatMap((c) => c.sides || [])), needs: tally(catches.flatMap((c) => c.needs || [])), times: tally(catches.map(slot)), places: tally(catches.map((c) => c.place)), moves: tally(catches.map((c) => c.move)),
      fair: tally(fair).map(([k, n]) => [(V.fair.find((x) => x.id === k) || { name: k }).name, n])
    };
  };
  function patternsBlock(days) {
    const p = P.voicePatterns(days);
    const block = h("section", { class: "block map" }, h("h2", { class: "block-title" }, "Patterns, last 30 days"));
    const scored = p.scores.filter(Boolean);
    if (p.total < 3 && scored.length < 2) { block.append(h("p", { class: "q-help" }, "After a few catches you’ll see which lines come up most, when they hit and where you are when they do.")); return block; }
    if (p.total) {
      const max = Math.max(...p.perDay, 1);
      block.append(h("div", { class: "trend" }, h("div", { class: "trend-k" }, h("span", null, "Caught this week"), h("span", { class: "trend-v" }, String(p.week))),
        h("div", { class: "daybars", role: "img", "aria-label": `Catches per day over 30 days. ${p.total} in total.` }, p.perDay.map((n) => h("span", { class: n ? "on" : "", style: { height: n ? Math.max(14, (n / max) * 100) + "%" : "3px" } }))),
        h("p", { class: "q-help small" }, `${p.prev} the week before. Expect this to go up at first. It means you’re noticing more, not getting worse.`)));
    }
    if (scored.length >= 2) {
      const avg = (a) => { const r = a.filter(Boolean); return r.length ? r.reduce((t, x) => t + x, 0) / r.length : null; };
      const a7 = avg(p.scores.slice(-7)), b7 = avg(p.scores.slice(-14, -7)), d = a7 !== null && b7 !== null ? a7 - b7 : null;
      block.append(h("div", { class: "trend" }, h("div", { class: "trend-k" }, h("span", null, "How I talk to myself"), h("span", { class: "trend-v" }, a7 !== null ? a7.toFixed(1) : "–",
        d !== null && Math.abs(d) >= 0.1 ? h("span", { class: "delta " + (d > 0 ? "up" : "down") }, (d > 0 ? "+" : "") + d.toFixed(1)) : null)), P.spark(p.scores),
        h("p", { class: "q-help small" }, "From your evening reviews. This is the one to watch over three to six months.")));
    }
    [["What it says most", p.lines, true], ["Which side shows up", p.sides], ["What I need", p.needs], ["When it hits", p.times], ["Where you are", p.places], ["What you do next", p.moves], ["Was it fair?", p.fair]].filter(([, l]) => l.length).forEach(([title, list, wrap]) => {
      block.append(h("div", { class: "bars" + (wrap ? " wrap" : "") }, h("h3", null, title), list.map(([k, n]) => h("div", { class: "bar-row" },
        h("span", { class: "bar-k" }, k), h("span", { class: "bar-track" }, h("span", { class: "bar-fill", style: { width: (n / list[0][1]) * 100 + "%" } })), h("span", { class: "bar-v" }, String(n))))));
    });
    return block;
  }

  /* ---------- Sharing: for Claude or a psychologist. Plain text, and only when you press the button. ---------- */
  P.voiceSummary = async function voiceSummary() {
    const [days, critic, lines] = await Promise.all([P.allDays(), P.getCritic(), P.getLines()]);
    const p = P.voicePatterns(days), L = ["My inner critic", `Written ${P.fmtDay(P.todayKey(), { day: "numeric", month: "long", year: "numeric" })}`];
    const said = lines.map((x) => `- ${x.text}${x.answer ? ` (I answer: ${x.answer})` : ""}`);
    if (said.length) L.push("", "What it says", ...said);
    criticRows(critic).forEach(([k, v]) => L.push("", k, String(v).trim()));
    if (p.total) {
      L.push("", "Last 30 days", `- Caught it ${p.total} ${p.total === 1 ? "time" : "times"}`);
      [["Most common", p.lines], ["Which side shows up", p.sides], ["What I needed", p.needs], ["When", p.times], ["Where", p.places]].forEach(([k, l]) => { if (l.length) L.push(`- ${k}: ${l.slice(0, 3).map(([t, n]) => `${t.replace(/\.$/, "")} (${n})`).join("; ")}`); });
    }
    const s = p.scores.filter(Boolean);
    if (s.length) L.push(...(p.total ? [] : ["", "Last 30 days"]), `- How I talk to myself, out of 10: ${(s.reduce((t, x) => t + x, 0) / s.length).toFixed(1)} on average over ${s.length} ${s.length === 1 ? "day" : "days"}`);
    return L.join("\n");
  };
  P.shareVoice = async function shareVoice() {
    let text = await P.voiceSummary();
    P.sheet({ title: "Share a summary", body: h("div", { class: "stack" }, h("p", { class: "q-help" }, "Read it first and take out anything you’re not ready to share. Nothing is sent until you choose where."), P.area({ value: text, onInput: (v) => (text = v), rows: 12 })),
      actions: [{ label: "Cancel", cls: "ghost" }, { label: "Copy", cls: "ghost", onClick: async () => { await P.copy(text); return true; } },
        { label: "Share", cls: "primary", onClick: async () => { if (navigator.share) { try { await navigator.share({ title: "My inner critic", text }); } catch (e) { if (e && e.name !== "AbortError") await P.copy(text); } } else await P.copy(text); } }] });
  };
  P.voiceExport = async function voiceExport(a, b) {
    const days = (await P.allDays()).filter((d) => d.key >= a && d.key <= b), L = [], critic = await P.getCritic();
    const catches = P.allCatches(days).reverse(), rows = criticRows(critic);
    if (!catches.length && !rows.length) return L;
    L.push("", "## Inner voice");
    catches.forEach((c) => L.push(`- ${P.fmtShort(c.key)}, ${P.fmtTime(c.at)}: it said "${c.line}"${P.catchSides(c) ? `; side: ${P.catchSides(c).toLowerCase()}` : ""}${P.catchNeeds(c) ? `; I needed: ${P.catchNeeds(c)}` : ""}${c.answer ? `; I said back "${c.answer}"` : ""}${c.move ? `; next move: ${c.move.toLowerCase()}` : ""}${c.place ? ` (${c.place.toLowerCase()})` : ""}`));
    if (rows.length) { L.push("**Meet the critic**"); rows.forEach(([k, v]) => L.push(`- ${k}: ${String(v).trim().replace(/\n+/g, " ")}`)); }
    return L;
  };

  /* ---------- Lines and answers ---------- */
  P.editLine = function editLine(x) {
    const isNew = !x, st = { id: x ? x.id : P.uid(), text: x ? x.text : "", answer: x ? x.answer || "" : "" };
    const r = isNew ? null : P.recorder({ id: "line-" + st.id, recordLabel: "Record my answer", playLabel: "Hear my answer", maxSecs: 60 });
    const leave = () => { if (r) r.leave(); };
    P.sheet({ title: isNew ? "Add a line" : "Edit the line", body: h("div", { class: "stack" },
      P.area({ label: "What it says", value: st.text, onInput: (v) => (st.text = v), rows: 2 }),
      P.area({ label: "What I say back", value: st.answer, onInput: (v) => (st.answer = v), rows: 3, placeholder: "Something true that you actually believe." }),
      r ? r.el : null),
      actions: [
        isNew ? null : { label: "Delete", cls: "ghost danger", onClick: async () => { if (!confirm("Remove this line and your answer?")) return true; leave(); await P.delRec("line-" + st.id); await P.saveLines((await P.getLines()).filter((y) => y.id !== st.id)); P.route(); } },
        { label: "Cancel", cls: "ghost", onClick: leave },
        { label: "Save", cls: "primary", onClick: async () => {
          if (!st.text.trim()) { P.toast("Write what it says first."); return true; }
          leave();
          const list = await P.getLines(), y = list.find((z) => z.id === st.id);
          if (y) { y.text = st.text.trim(); y.answer = st.answer.trim(); } else list.push({ id: st.id, text: st.text.trim(), answer: st.answer.trim(), added: new Date().toISOString() });
          await P.saveLines(list); P.route();
        } }].filter(Boolean) });
  };

  /* ---------- Inner voice page ---------- */
  P.screens = P.screens || {};
  P.screens.voice = async function voiceScreen(v) {
    const key = P.todayKey();
    const [days, lines, critic] = await Promise.all([P.allDays(), P.getLines(), P.getCritic()]);
    const today = P.allCatches(days.filter((d) => d.key === key));
    const msg = P.morningVoice({ proof: null, showPhoneVoice: true });
    P.onLeaveScreen = () => msg.leave();
    const rows = criticRows(critic);

    v.append(...[
      P.pageHead("Inner voice", "Catch how you talk to yourself, and answer it.", true),
      h("section", { class: "block form" },
        P.btn("Catch it", P.startCatch, "primary wide"),
        h("p", { class: "q-help" }, "When your watch buzzes, ask: what was I just saying to myself? If it was harsh, catch it. If it was quiet, give yourself credit for one real thing."),
        h("p", { class: "q-help small" }, "Driving? Say “enough” out loud, and log it once you’re parked."),
        today.length ? h("div", { class: "rows" }, today.map(P.catchRow)) : null),
      h("section", { class: "block" }, h("h2", { class: "block-title" }, "My morning message"), msg.el),
      h("section", { class: "block" }, h("h2", { class: "block-title" }, "What it says, and what I say back"),
        lines.length ? h("div", { class: "rows" }, lines.map((x) => h("button", { type: "button", class: "list-row", onclick: () => P.editLine(x) },
          h("span", { class: "list-main" }, h("span", { class: "list-title" }, x.text), h("span", { class: "list-meta" + (x.answer ? " said-back" : "") }, x.answer || "No answer yet. Tap to write one.")),
          h("span", { class: "list-go", "aria-hidden": "true" }, P.svg(P.icons.back, "flip"))))) : h("p", { class: "q-help" }, "Your lines collect here as you catch them. Each one keeps your best answer, so it’s ready next time."),
        h("div", { class: "row voice-add" }, P.btn("Add a line", () => P.editLine(null), "small outline"))),
      h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Meet the critic"),
        critic.completedAt ? h("p", { class: "q-help small" }, `Last done ${P.fmtDay(P.keyOf(new Date(critic.completedAt)), { day: "numeric", month: "long" })}.`) : h("p", { class: "q-help" }, critic.step && critic.step !== "intro" ? "You’ve started this. Pick up where you left off." : "A one-off guided session: where the voice came from, what it wants, the rules, and its new job. About 15 minutes, somewhere quiet."),
        critic.completedAt && rows.length ? h("details", { class: "critic-sum" }, h("summary", null, "What I worked out"), h("dl", { class: "detail" }, rows.map(([k, t]) => [h("dt", null, k), h("dd", null, t)]))) : null,
        h("div", { class: "row" }, P.btn(critic.completedAt ? "Go through it again" : critic.step && critic.step !== "intro" ? "Carry on" : "Start", P.startCritic, "outline"))),
      patternsBlock(days),
      lines.length || rows.length ? h("section", { class: "block form" }, h("h2", { class: "block-title" }, "For your psychologist"),
        h("p", { class: "q-help" }, "Turn this page into a short summary you can read out, print or send. You see it and edit it first."),
        h("div", { class: "row" }, P.btn("Make a summary", P.shareVoice, "outline", P.icons.share))) : null,
      h("section", { class: "block" }, P.helpCard(false))
    ].filter(Boolean));
  };
})();
