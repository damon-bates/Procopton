/* Procopton — screens, navigation, lock, onboarding, export and backup. */
window.P = window.P || {};
(function () {
  const h = P.h, C = P.content;
  P.screens = P.screens || {};
  const view = () => document.getElementById("view");

  /* ---------- Router ---------- */
  const tabs = [
    { id: "today", label: "Today", icon: "today" },
    { id: "habits", label: "Habits", icon: "habits" },
    { id: "reset", label: "Reset", icon: "reset", special: true },
    { id: "journal", label: "Journal", icon: "journal" },
    { id: "why", label: "Why", icon: "why" }
  ];
  const routes = tabs.map((t) => t.id).concat(["more", "voice"]);
  P.go = (hash) => { if (location.hash !== hash) location.hash = hash; else P.route(); };
  P.route = async function route() {
    const hash = location.hash || "#/today";
    const id = (hash.replace("#/", "").split("?")[0]) || "today";
    if (id === "sos") { history.replaceState(null, "", "#/reset"); paintNav("reset"); await render("reset"); if (!document.querySelector(".flow")) P.startSOS(P.isLocked()); return; }
    if (id === "catch") { history.replaceState(null, "", "#/today"); paintNav("today"); await render("today"); openCatch(); return; }
    const tab = routes.includes(id) ? id : "today";
    paintNav(tab);
    await render(tab);
  };
  /* Catch it shows private lines, so on a locked phone it waits for the PIN. */
  let catchWaiting = false;
  function openCatch() { if (lockUI) catchWaiting = true; else if (!document.querySelector(".flow:not(.out)")) P.startCatch(); }
  async function render(tab) {
    const v = view();
    if (P.onLeaveScreen) { const leave = P.onLeaveScreen; P.onLeaveScreen = null; leave(); }
    try { P.habitCache = await P.getHabits(true); } catch (e) {}
    /* Only fade in when you change tabs. Ticking something redraws the same screen, and that shouldn't flash or lose your place. */
    const same = document.body.dataset.tab === tab;
    const fresh = h("div", { class: "screen screen-" + tab + (same ? "" : " enter") });
    try { await P.screens[tab](fresh); }
    catch (e) { console.error(e); fresh.append(h("p", { class: "q-help" }, "Something went wrong loading this screen. Close and reopen the app.")); }
    const scrollers = ".panes, .pane, .page";
    const kept = same ? [...v.querySelectorAll(scrollers)].map((x) => [x.scrollLeft, x.scrollTop]) : [];
    v.replaceChildren(fresh);
    fresh.querySelectorAll(scrollers).forEach((x, i) => { if (!kept[i]) return; x.scrollLeft = kept[i][0]; x.scrollTop = kept[i][1]; });
    fresh.querySelectorAll(".panes").forEach((x) => x.dispatchEvent(new Event("scroll")));
    if (!same) window.scrollTo(0, 0);
    document.body.dataset.tab = tab;
  }
  function paintNav(active) {
    const nav = document.getElementById("nav");
    if (!nav.childElementCount) {
      tabs.forEach((t) => nav.append(h("a", { href: "#/" + t.id, class: "tab" + (t.special ? " tab-reset" : ""), "data-tab": t.id, "aria-label": t.label },
        P.svg(P.icons[t.icon]), h("span", { class: "tab-label" }, t.label))));
    }
    nav.querySelectorAll(".tab").forEach((a) => { const on = a.dataset.tab === active; a.classList.toggle("on", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
  }

  P.pageHead = function pageHead(title, sub, back) {
    return h("header", { class: "page-head" },
      h("div", { class: "page-head-row" }, h("h1", null, title),
        back ? h("a", { href: "#/today", class: "icon-btn", "aria-label": "Back to Today" }, P.svg(P.icons.close))
          : h("a", { href: "#/more", class: "icon-btn", "aria-label": "Settings" }, P.svg(P.icons.more))),
      sub ? h("p", { class: "page-sub" }, sub) : null);
  };

  /* ---------- Sky (the one bold thing): reflects time of day ---------- */
  function skyFor(date) {
    const hr = date.getHours() + date.getMinutes() / 60;
    if (hr >= 4.5 && hr < 10.5) return "dawn";
    if (hr >= 10.5 && hr < 16) return "day";
    if (hr >= 16 && hr < 19.5) return "dusk";
    return "night";
  }
  function sky(greeting, sub) {
    const now = new Date();
    const phase = skyFor(now);
    const hr = now.getHours() + now.getMinutes() / 60;
    /* Sun travels an arc from 5am to 8pm; outside that, the moon sits high. */
    const t = Math.min(1, Math.max(0, (hr - 5) / 15));
    /* app.css turns these into a position: low along the horizon when folded, a higher arc on the right when opened out. */
    const body = phase === "night" ? h("span", { class: "moon" }) : h("span", { class: "sun", style: `--sx:${t.toFixed(3)};--sy:${Math.sin(t * Math.PI).toFixed(3)}` });
    return h("header", { class: "sky sky-" + phase },
      h("div", { class: "sky-glow" }), body, h("div", { class: "horizon" }),
      h("div", { class: "sky-top" },
        h("span", { class: "sky-date" }, now.toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" })),
        h("a", { href: "#/more", class: "icon-btn on-sky", "aria-label": "Settings" }, P.svg(P.icons.more))),
      h("div", { class: "sky-text" }, h("h1", { class: "greet" }, greeting), sub ? h("p", { class: "sky-sub" }, sub) : null));
  }
  P.skyPhase = () => skyFor(new Date());

  /* ---------- Today ---------- */
  /* Folded, Today's panes are pages you swipe between, with this bar on top. Opened out, they sit side by side and the bar goes.
     The switch is all in app.css, so opening the phone never redraws the screen or loses what you're typing. */
  function pagerBar(panes, habitCount) {
    const todoCount = () => panes.querySelectorAll(".page-list .check:not(.on)").length || "";
    const pages = [["Day", () => ""], ["Habits", () => habitCount], ["To-dos", todoCount]];
    const btns = pages.map(([name], i) => h("button", { type: "button", class: "pager-b", onclick: () => panes.scrollTo({ left: i * panes.clientWidth, behavior: "smooth" }) }, name, h("span", { class: "pager-n" })));
    const paint = () => {
      const at = panes.clientWidth ? Math.round(panes.scrollLeft / panes.clientWidth) : 0;
      btns.forEach((b, i) => { b.classList.toggle("on", i === at); b.setAttribute("aria-pressed", i === at ? "true" : "false"); b.lastChild.textContent = pages[i][1](); });
    };
    panes.addEventListener("scroll", paint, { passive: true });
    panes.addEventListener("click", () => setTimeout(paint, 0));
    paint();
    return h("div", { class: "pager" }, h("div", { class: "pager-tabs", role: "group", "aria-label": "Today" }, btns),
      h("button", { type: "button", class: "pager-log", onclick: P.openLog, "aria-label": "Log something" }, h("span", { "aria-hidden": "true" }, "+")));
  }

  /* A page head with two sides under it. Folded, the sides simply stack in order. */
  P.sides = (v, head, left, right) => {
    v.classList.add("sides");
    v.append(head, h("div", { class: "panes" }, h("div", { class: "pane" }, left), h("div", { class: "pane" }, right)));
  };

  P.screens.today = async function today(v) {
    const key = P.todayKey();
    const day = await P.getDay(key);
    const name = P.settings.name ? `, ${P.settings.name}` : "";
    const phase = skyFor(new Date());
    const late = phase === "dusk" || phase === "night";
    const greeting = { dawn: `Morning${name}.`, day: `Keep going${name}.`, dusk: `Evening${name}.`, night: `Rest up${name}.` }[phase];
    const m = day.morning && day.morning.at ? day.morning : null;
    const e = day.evening && day.evening.at ? day.evening : null;
    const q = phase === "dusk" || phase === "night" ? P.quoteFor("evening") : P.quoteFor("morning");
    const avg = P.dayAvg(e);
    const virtue = m && C.virtues.find((x) => x.id === m.virtue);
    const [todos, habitsAll, days] = await Promise.all([P.getTodos(), P.getHabits(), P.allDays()]);
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    byKey[key] = day;
    const sub = P.checkinLine(byKey, key);
    const when = (x) => P.fmtTime(x.at);
    const lvl = (x) => `${P.levelName(P.levelOf(x))}.`;
    const again = (x) => (P.levelOf(x) === "full" ? "View or edit" : "View or add more");
    const habitsToday = habitsAll.filter((x) => P.isScheduled(x, key));
    const habitsDone = habitsToday.filter((x) => day.habits && day.habits[x.id]).length;
    const top3 = (day.morning && day.morning.top3) || [];
    const done3 = (day.morning && day.morning.top3Done) || [false, false, false];
    const top3Set = top3.filter(Boolean).length;
    const top3Done = top3.filter((t, i) => t && done3[i]).length;

    const node = (cls, title, meta, ...body) => h("li", { class: "node " + cls }, h("span", { class: "dot" }),
      h("div", { class: "node-body" }, h("div", { class: "node-head" }, h("h2", null, title), meta ? h("span", { class: "node-time" }, meta) : null), body));

    const pulse = (m && m.pulse) || {};
    const morningNode = node("n-dawn" + (m ? " done" : (phase === "dawn" ? " now" : "")), "Morning check-in", m ? when(m) : null,
      m ? h("p", { class: "node-sum" }, h("strong", { class: "lvl-tag" }, lvl(m)), ` Sleep ${pulse.sleep || "–"}, energy ${pulse.energy || "–"}, mood ${pulse.mood || "–"}.`)
        : h("p", { class: "node-sum" }, late ? "Not done today. The minimum still only takes a minute." : "One minute: your words, a pulse check and your top 3. Keep going if you’ve got time."),
      P.btn(m ? again(m) : "Start morning", P.startMorning, m || late ? "small outline" : "primary"));

    const listNode = node("n-day" + (top3Set && top3Done === top3Set ? " done" : ""), "Today’s list", top3Set ? `${top3Done} of ${top3Set} top 3` : null,
      top3Set ? h("div", { class: "checklist top3" }, top3.map((t, i) => t ? P.checkRow(t, done3[i], async (val) => { const d = await P.getDay(key); d.morning.top3Done = d.morning.top3Done || [false, false, false]; d.morning.top3Done[i] = val; await P.saveDay(d); await P.syncTodo(t, val); }) : null))
        : (late ? null : h("p", { class: "node-sum" }, "Your top 3 lands here after the morning check-in.")),
      virtue ? h("p", { class: "virtue-line" }, h("strong", null, virtue.name), `. ${virtue.line}`) : null,
      P.todoNode(todos, key));

    const habitsNode = node("n-day" + (habitsToday.length && habitsDone === habitsToday.length ? " done" : ""), "Habits", habitsToday.length ? `${habitsDone} of ${habitsToday.length}` : null,
      habitsAll.length
        ? (habitsToday.length ? h("div", { class: "habit-list compact" }, habitsToday.map((x) => P.habitRow(x, byKey, key, { compact: true, onChange: () => P.route() }))) : h("p", { class: "node-sum" }, "Nothing scheduled today. Rest is part of it."))
        : h("div", null, h("p", { class: "node-sum" }, "Pick two or three small habits to build."), P.btn("Set up habits", () => P.go("#/habits"), "small outline")));

    const voice = await P.voiceNode(day);
    const voiceNode = node("n-day", "Inner voice", voice.meta, voice.body);

    const logNode = node("n-day", "Log", (day.log || []).length ? String(day.log.length) : null, P.logNode(day));

    const eveningNode = node("n-dusk" + (e ? " done" : (phase === "dusk" || phase === "night" ? " now" : "")), "Evening review", e ? when(e) : null,
      e ? h("p", { class: "node-sum" }, h("strong", { class: "lvl-tag" }, lvl(e)), " " + ([avg ? `Day scored ${avg} on average.` : "", e.onePercent ? `Your 1%: ${e.onePercent}` : ""].filter(Boolean).join(" ") || "Day closed."))
        : h("p", { class: "node-sum" }, "One minute: your 1% and tomorrow’s top 3. Keep going if you’ve got time."),
      P.btn(e ? again(e) : "Start evening", P.startEvening, e ? "small outline" : (late ? "primary" : "small outline")));

    const why = await P.kv.get("why", {});
    const nudge = await backupNudge();
    const whyMini = why.purpose ? h("section", { class: "block why-mini" }, h("h2", { class: "block-title" }, "Why you’re doing this"), h("p", null, why.purpose), h("a", { href: "#/why", class: "text-link" }, "Open your why")) : null;
    /* The check-in that matters now leads. The other one waits at the end. */
    const line = h("ol", { class: "dayline" + (late ? " late" : ""), "aria-label": "Your day" }, late ? eveningNode : morningNode, voiceNode, logNode, late ? morningNode : eveningNode);
    const panes = h("div", { class: "panes" },
      h("div", { class: "pane pane-day" }, line, P.quote(q, "today-quote"), whyMini, nudge),
      h("div", { class: "pane pane-do" },
        h("ol", { class: "page page-habits", "aria-label": "Habits today" }, habitsNode),
        h("ol", { class: "page page-list", "aria-label": "To do today" }, listNode)));
    v.append(sky(greeting, sub), pagerBar(panes, habitsToday.length ? `${habitsDone}/${habitsToday.length}` : ""), panes);
  };

  async function backupNudge() {
    const days = await P.allDays();
    if (days.length < 5) return null;
    const last = P.settings.lastBackup ? new Date(P.settings.lastBackup) : null;
    if (last && Date.now() - last < 14 * 864e5) return null;
    return h("section", { class: "block nudge" },
      h("p", null, last ? `Last backup was ${Math.round((Date.now() - last) / 864e5)} days ago.` : "You haven’t backed up yet. Everything lives on this phone only."),
      P.btn("Back up now", P.backup, "small outline"));
  }

  /* Check-ins are counted like a habit, not a chain: how many of the last 7 days, and don't miss twice.
     A day counts if either check-in was done, at any level. */
  P.checkinLine = function checkinLine(byKey, key) {
    const hit = (k) => P.checkedIn(byKey[k]);
    if (!Object.keys(byKey).some(hit)) return "1% better than yesterday. That’s the whole game.";
    let last7 = 0;
    for (let i = 0; i < 7; i++) if (hit(P.addDays(key, -i))) last7++;
    if (hit(key)) return `${last7} of the last 7 days. Today’s in.`;
    let gap = 0;
    for (let k = P.addDays(key, -1); gap < 400 && !hit(k); k = P.addDays(k, -1)) gap++;
    if (gap === 0) return `${last7} of the last 7 days. Keep it going.`;
    if (gap === 1) return "Missed yesterday. Don’t miss twice.";
    return `${gap + 1} days since your last check-in. The minimum takes a minute.`;
  };

  /* Journal: the one number to watch for now. Weeks run Monday to Sunday. */
  function checkinWeeks(byKey) {
    const today = P.todayKey();
    const dow = (P.dateOf(today).getDay() + 6) % 7;
    const monday = P.addDays(today, -dow);
    const block = h("section", { class: "block" }, h("h2", { class: "block-title" }, "Check-ins per week"));
    for (let w = 0; w < 4; w++) {
      const start = P.addDays(monday, -7 * w), len = w === 0 ? dow + 1 : 7;
      let n = 0;
      for (let i = 0; i < len; i++) if (P.checkedIn(byKey[P.addDays(start, i)])) n++;
      block.append(h("div", { class: "hstat" },
        h("div", { class: "trend-k" }, h("span", null, w === 0 ? "This week" : `Week of ${P.fmtDay(start, { day: "numeric", month: "short" })}`),
          h("span", { class: "trend-v week-n" }, w === 0 ? `${n} of ${len} so far` : `${n} of 7`)),
        h("div", { class: "sum-bar" }, h("span", { style: { width: (n / 7) * 100 + "%" } }))));
    }
    block.append(h("p", { class: "q-help small" }, "A day counts if you did either check-in, at any level."));
    return block;
  }

  /* ---------- Journal ---------- */
  P.screens.journal = async function journal(v) {
    const days = await P.allDays();
    const scored = days.filter((d) => d.evening && d.evening.at && P.dayAvg(d.evening));
    const head = P.pageHead("Journal", "Your days, and where they’re heading.");
    if (!days.length) {
      v.append(head, h("section", { class: "block empty" }, h("p", null, "Nothing here yet. Do your first check-in on Today and it’ll show up here."), P.btn("Go to Today", () => P.go("#/today"), "outline")));
      return;
    }
    /* Trends: last 30 days per area */
    const keys = []; for (let i = 29; i >= 0; i--) keys.push(P.addDays(P.todayKey(), -i));
    const byKey = Object.fromEntries(days.map((d) => [d.key, d]));
    const trend = h("section", { class: "block" }, h("h2", { class: "block-title" }, "Last 30 days"));
    if (scored.length < 2) trend.append(h("p", { class: "q-help" }, "Trends appear after two evenings with scores. Scoring your day is part of the normal evening."));
    else {
      C.areas.forEach((a) => {
        const vals = keys.map((k) => byKey[k] && byKey[k].evening && byKey[k].evening.at ? byKey[k].evening.scores[a.id] : null);
        const real = vals.filter((x) => x);
        const last7 = vals.slice(-7).filter((x) => x), prev7 = vals.slice(-14, -7).filter((x) => x);
        const avg7 = last7.length ? last7.reduce((t, x) => t + x, 0) / last7.length : null;
        const avgPrev = prev7.length ? prev7.reduce((t, x) => t + x, 0) / prev7.length : null;
        const delta = avg7 !== null && avgPrev !== null ? avg7 - avgPrev : null;
        trend.append(h("div", { class: "trend" },
          h("div", { class: "trend-k" }, h("span", null, a.name), h("span", { class: "trend-v" }, avg7 !== null ? avg7.toFixed(1) : (real.length ? real[real.length - 1] : "–"),
            delta !== null && Math.abs(delta) >= 0.1 ? h("span", { class: "delta " + (delta > 0 ? "up" : "down") }, (delta > 0 ? "+" : "") + delta.toFixed(1)) : null)),
          spark(vals)));
      });
      trend.append(h("p", { class: "q-help small" }, "Big number is your 7-day average. The small one is the change from the week before."));
    }
    const habits = await P.getHabits();
    let habitBlock = null;
    if (habits.length) {
      const hs = h("section", { class: "block" }, h("h2", { class: "block-title" }, "Habits, last 30 days"));
      habits.forEach((x) => {
        const st = P.habitStats(x, byKey);
        hs.append(h("div", { class: "hstat" },
          h("div", { class: "trend-k" }, h("span", null, x.name), h("span", { class: "trend-v" }, st.rate === null ? "–" : st.rate + "%")),
          h("div", { class: "sum-bar" }, h("span", { style: { width: (st.rate || 0) + "%" } })),
          h("p", { class: "q-help small" }, `${st.hit} of ${st.sched} scheduled days. ${st.streak > 1 ? `Current streak: ${st.streak}. ` : ""}${st.best > 1 ? `Best: ${st.best}.` : ""}`)));
      });
      habitBlock = hs;
    }
    const voiceBlock = h("section", { class: "block" }, h("h2", { class: "block-title" }, "Inner voice"), h("p", { class: "q-help" }, "What it says, when it hits, and how you’re talking to yourself over time."), h("a", { href: "#/voice", class: "text-link" }, "See the patterns"));
    const daysBlock = h("section", { class: "block" }, h("h2", { class: "block-title" }, "Days"),
      h("div", { class: "rows" }, days.slice(0, 120).map((d) => {
        const e = d.evening && d.evening.at ? d.evening : null, m = d.morning && d.morning.at ? d.morning : null;
        const avg = P.dayAvg(e);
        const lvl = (x) => P.levelName(P.levelOf(x)).toLowerCase();
        const meta = [m ? `Morning (${lvl(m)})` : null, e ? `Evening (${lvl(e)})` : null].filter(Boolean).join(", ") || "Started";
        return h("button", { type: "button", class: "list-row", onclick: () => P.viewDay(d) },
          h("span", { class: "list-main" }, h("span", { class: "list-title" }, P.fmtDay(d.key)), h("span", { class: "list-meta" }, meta + (e && e.onePercent ? `. 1%: ${e.onePercent}` : ""))),
          avg ? h("span", { class: "list-score" }, avg) : null);
      })));
    /* Check-ins per week lead. Trends fill the left side once there are some. Until then, habits keep them company. */
    const weeks = checkinWeeks(byKey);
    if (scored.length < 2) P.sides(v, head, [weeks, trend, habitBlock, voiceBlock], [daysBlock]);
    else P.sides(v, head, [weeks, trend], [habitBlock, voiceBlock, daysBlock]);
  };

  function spark(vals) {
    const W = 300, H = 44, n = vals.length;
    const pts = vals.map((v, i) => (v ? [i * (W / (n - 1)), H - 4 - ((v - 1) / 9) * (H - 8)] : null));
    let d = "", pen = false;
    pts.forEach((p) => { if (!p) { pen = false; return; } d += (pen ? "L" : "M") + p[0].toFixed(1) + " " + p[1].toFixed(1) + " "; pen = true; });
    const dots = pts.filter(Boolean).map((p) => `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.2"/>`).join("");
    const el = h("div", { class: "spark" });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Trend"><line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" class="mid"/><path d="${d}"/>${dots}</svg>`;
    return el;
  }

  P.spark = spark;

  P.habitCache = [];
  P.habitLines = (d) => {
    const all = P.habitCache || [];
    return all.filter((x) => (d.habits && d.habits[x.id]) || (!x.archived && P.isScheduled(x, d.key) && (!x.created || P.keyOf(new Date(x.created)) <= d.key)))
      .map((x) => { const l = d.habits && d.habits[x.id]; return `${x.name}: ${l ? (C.levels.find((y) => y.id === l) || { name: l }).name.toLowerCase() : "missed"}`; });
  };
  P.viewDay = function viewDay(d) {
    const m = d.morning || {}, e = d.evening || {};
    const virtue = C.virtues.find((x) => x.id === m.virtue);
    const hasScores = !!(e.scores && Object.values(e.scores).some(Boolean));
    const rows = [
      ["Morning", m.at ? P.levelName(P.levelOf(m)) : ""], ["Evening", e.at ? P.levelName(P.levelOf(e)) : ""],
      ["Pulse", m.pulse && Object.values(m.pulse).some(Boolean) ? `Sleep ${m.pulse.sleep || "–"}, energy ${m.pulse.energy || "–"}, mood ${m.pulse.mood || "–"}` : ""],
      ["My words", P.saidWords(m) ? "Said out loud" : ""],
      ["In my control", m.control], ["Not in my control", m.notControl], ["Might test me", m.test], ["How I’ll meet it", m.meet],
      ["Virtue", virtue ? virtue.name + (e.virtueKept ? ` (${e.virtueKept.toLowerCase()})` : "") : ""],
      ["Top 3", (m.top3 || []).filter(Boolean).map((t, i) => ((m.top3Done || [])[i] ? "✓ " : "") + t).join("\n")],
      ["Scores", hasScores ? C.areas.map((a) => `${a.name} ${e.scores[a.id] || "–"}`).join("\n") : ""],
      ["Trained or moved", e.at && typeof e.moved === "boolean" ? (e.moved ? "Yes" : "No") : ""],
      ["Did well", e.wentWell], ["Fell short", e.fellShort], ["Better tomorrow", e.better],
      ["Triggered", e.triggered ? e.triggered + (e.triggerNote ? `. ${e.triggerNote}` : "") : ""],
      ["Inner voice", (d.catches || []).map((x) => `${P.fmtTime(x.at)}  ${x.line}${P.catchSides(x) ? `\nSide: ${P.catchSides(x)}` : ""}${P.catchNeeds(x) ? `\nI needed: ${P.catchNeeds(x)}` : ""}${x.answer ? `\nI said back: ${x.answer}` : ""}`).join("\n")],
      ["How I talked to myself", e.voiceScore ? `${e.voiceScore} out of 10` : ""], ["The voice was", e.voice ? (P.voiceContent.fair.find((x) => x.id === e.voice) || { name: "" }).name : ""], ["The useful bit", e.voiceLesson],
      ["My 1%", e.onePercent], ["Tomorrow’s top 3", (e.tomorrow || []).filter(Boolean).join("\n")],
      ["Habits", P.habitLines ? P.habitLines(d).join("\n") : ""],
      ["Log", (d.log || []).map((x) => `${P.fmtTime(x.at)}  ${[x.tags.join(", "), x.text].filter(Boolean).join(". ")}`).join("\n")]
    ].filter(([, v]) => v && String(v).trim());
    P.sheet({
      title: P.fmtDay(d.key),
      body: rows.length ? h("dl", { class: "detail" }, rows.map(([k, v]) => [h("dt", null, k), h("dd", null, v)])) : h("p", { class: "sheet-text" }, "Nothing filled in for this day."),
      actions: [{ label: "Send to Claude", cls: "ghost", onClick: () => P.openExport({ from: d.key, to: d.key }) }, { label: "Close", cls: "primary" }]
    });
  };

  /* ---------- Why ---------- */
  P.screens.why = async function whyScreen(v) {
    const why = await P.kv.get("why", {});
    const left = [], right = [], leaves = [];
    for (const sec of C.why) {
      const side = ["purpose", "affirmations", "goals"].includes(sec.id) ? left : right;
      if (sec.id === "anti" && P.soulBlock) right.push(await P.soulBlock());
      const val = why[sec.id] || "";
      const shown = h("div", { class: "why-shown" });
      const paint = (text) => {
        shown.innerHTML = "";
        if (!text.trim()) { shown.append(h("p", { class: "q-help" }, sec.prompt)); return; }
        if (sec.list) shown.append(h("ul", { class: "why-list" }, text.split("\n").map((s) => s.trim()).filter(Boolean).map((t) => h("li", null, t))));
        else shown.append(...text.split(/\n{2,}/).map((p) => h("p", null, p)));
      };
      paint(val);
      const block = h("section", { class: "block why-block why-" + sec.id });
      const editBtn = h("button", { type: "button", class: "icon-btn", "aria-label": "Edit " + sec.title, onclick: () => edit() }, P.svg(P.icons.edit));
      function edit() {
        let draft = why[sec.id] || "";
        const ed = P.area({ value: draft, onInput: (x) => (draft = x), rows: sec.list ? 5 : 4, placeholder: sec.prompt });
        const bar = h("div", { class: "row end" },
          P.btn("Cancel", () => { ed.remove(); bar.remove(); shown.hidden = false; editBtn.hidden = false; }, "small ghost"),
          P.btn("Save", async () => { why[sec.id] = draft; await P.kv.set("why", why); paint(draft); ed.remove(); bar.remove(); shown.hidden = false; editBtn.hidden = false; P.toast("Saved"); }, "small primary"));
        shown.hidden = true; editBtn.hidden = true;
        shown.after(ed, bar);
        ed.querySelector("textarea").focus();
      }
      block.append(h("div", { class: "block-head" }, h("h2", { class: "block-title" }, sec.title), editBtn), shown);
      /* My words: the lines, and one recording of you saying them. The old morning message recording carries straight over. */
      if (sec.id === "affirmations" && P.recorder) {
        const r = P.recorder({ id: "morning", recordLabel: "Record them in my voice", playLabel: "Play my words" });
        leaves.push(r.leave);
        const old = await P.getOldScript();
        block.append(h("div", { class: "words-rec" },
          h("p", { class: "q-help small" }, "Record yourself saying them once, and you can play them on the drive in."),
          r.el,
          old ? h("details", { class: "old-msg" }, h("summary", null, "My old morning message"),
            ...old.split(/\n\s*\n/).map((p) => h("p", null, p.trim()))) : null));
      }
      side.push(block);
    }
    P.onLeaveScreen = () => leaves.forEach((f) => f());
    P.sides(v, P.pageHead("Why", "Who you’re becoming, and what’s at stake if you don’t."), left, right);
  };

  /* ---------- More / settings ---------- */
  P.screens.more = async function more(v) {
    const S = P.settings;
    const persisted = navigator.storage && navigator.storage.persisted ? await navigator.storage.persisted().catch(() => false) : false;
    v.append(P.pageHead("Settings", "Your routine, lock, backups, and sending to Claude.", true));

    v.append(h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Send to Claude"),
      h("p", { class: "q-help" }, "Pick the days and what to include. It’s turned into a summary you can share straight to the Claude app. Nothing leaves your phone unless you send it."),
      P.btn("Choose what to send", () => P.openExport({}), "primary wide", P.icons.share)));

    v.append(h("section", { class: "block form" }, h("h2", { class: "block-title" }, "You"),
      P.input({ label: "Your first name", value: S.name, onInput: (x) => P.saveSettings({ name: x.trim() }), autocomplete: "given-name" })));

    const pinBlock = h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Lock"),
      h("p", { class: "q-help" }, S.pinHash ? "Your PIN is on. The Reset button on the lock screen works without it, so it’s there when you need it fast." : "Add a PIN so nobody else can read your entries if they pick up your phone."),
      h("div", { class: "row" },
        P.btn(S.pinHash ? "Change PIN" : "Set a PIN", () => P.setPin(), "outline"),
        S.pinHash ? P.btn("Turn off PIN", async () => { if (confirm("Turn off your PIN?")) { await P.saveSettings({ pinHash: "", pinSalt: "" }); P.route(); } }, "ghost") : null),
      S.pinHash ? h("div", { class: "field" }, h("span", { class: "field-label" }, "Lock again after leaving the app for"),
        P.chips({ options: ["1 min", "5 min", "15 min", "1 hour"], selected: [{ 1: "1 min", 5: "5 min", 15: "15 min", 60: "1 hour" }[S.lockAfter] || "5 min"], single: true,
          onChange: (x) => P.saveSettings({ lockAfter: { "1 min": 1, "5 min": 5, "15 min": 15, "1 hour": 60 }[x[0]] || 5 }) })) : null);
    v.append(pinBlock);

    v.append(h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Reset"),
      P.toggle({ label: "Vibrate with the breath", hint: "So you can close your eyes and follow along.", value: S.haptics, onChange: (x) => P.saveSettings({ haptics: x }) }),
      P.toggle({ label: "Read guidance aloud", hint: "Uses your phone’s built-in voice.", value: S.voice, onChange: (x) => P.saveSettings({ voice: x }) }),
      h("div", { class: "field" }, h("span", { class: "field-label" }, "Default breathing"),
        P.chips({ options: Object.values(C.breathing).map((b) => b.name), selected: [C.breathing[S.breath] ? C.breathing[S.breath].name : C.breathing.sigh.name], single: true,
          onChange: (x) => { const k = Object.keys(C.breathing).find((y) => C.breathing[y].name === x[0]); if (k) P.saveSettings({ breath: k }); } })),
      P.input({ label: "Someone you can call", placeholder: "A mate’s name", value: S.supportName, onInput: (x) => P.saveSettings({ supportName: x.trim() }) }),
      P.input({ label: "Their number", type: "tel", inputmode: "tel", value: S.supportPhone, onInput: (x) => P.saveSettings({ supportPhone: x.trim() }) }),
      P.input({ label: "Link to Ryan’s resourcing hold", type: "url", placeholder: "Paste the link once you’ve downloaded it", value: S.holdUrl, onInput: (x) => P.saveSettings({ holdUrl: x.trim() }) })));

    v.append(h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Backup"),
      h("p", { class: "q-help" }, `Everything is stored on this phone only. ${persisted ? "Your phone has marked it to be kept." : ""} Back up every week or two and save the file to Google Drive, so a lost or reset phone doesn’t take your history with it. Your voice recordings are included.`),
      S.lastBackup ? h("p", { class: "q-help small" }, `Last backup: ${new Date(S.lastBackup).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}.`) : null,
      h("div", { class: "row" }, P.btn("Back up now", P.backup, "outline"), P.btn("Restore a backup", P.restore, "ghost"))));

    if (P.installPrompt) v.append(h("section", { class: "block form" }, h("h2", { class: "block-title" }, "Install"),
      h("p", { class: "q-help" }, "Add Procopton to your home screen so it opens like a normal app, even without signal."),
      P.btn("Install Procopton", async () => { P.installPrompt.prompt(); await P.installPrompt.userChoice; P.installPrompt = null; P.route(); }, "primary")));

    v.append(h("section", { class: "block about" }, h("h2", { class: "block-title" }, "About"),
      h("p", null, "Procopton, from the Greek for “one who is making progress.” Epictetus used it for the student who hasn’t arrived, but is moving."),
      h("p", { class: "q-help small" }, "Reset follows the five-step trigger process taught by Ryan Mosby White, in our own words. Inner voice draws on Connor Beaton’s talk on the inner critic. Stoic lines are from public-domain translations by George Long, Richard M. Gummere and Aubrey Stewart."),
      h("p", { class: "q-help small" }, "Version " + P.VERSION),
      P.btn("Erase everything", P.eraseAll, "small ghost danger")));
  };

  /* ---------- PIN and lock ---------- */
  P.setPin = function setPin() {
    let first = "";
    pad({
      title: "Choose a 4-digit PIN", onDone: (pin, ui) => {
        if (!first) { first = pin; ui.reset("Enter it again"); return; }
        if (pin !== first) { first = ""; ui.reset("Didn’t match. Choose a PIN"); ui.shake(); return; }
        const salt = P.uid();
        P.hashPin(pin, salt).then(async (hash) => { await P.saveSettings({ pinHash: hash, pinSalt: salt }); ui.close(); P.toast("PIN set"); P.route(); });
      }, cancellable: true
    });
  };
  let lockUI = null;
  P.isLocked = () => !!lockUI;
  P.lock = function lock() {
    if (!P.settings.pinHash) return;
    if (lockUI) return;
    lockUI = pad({
      title: "Enter your PIN", lockScreen: true,
      onDone: async (pin, ui) => {
        const hash = await P.hashPin(pin, P.settings.pinSalt);
        if (hash === P.settings.pinHash) { ui.close(); lockUI = null; P.ssSet("p-unlocked", String(Date.now())); await P.route(); if (catchWaiting) { catchWaiting = false; openCatch(); } }
        else { ui.shake(); ui.reset("Wrong PIN. Try again"); }
      }
    });
  };
  function pad({ title, onDone, cancellable, lockScreen }) {
    let pin = "";
    const label = h("p", { class: "pad-title" }, title);
    const dots = h("div", { class: "pad-dots" }, [0, 1, 2, 3].map(() => h("span")));
    const paintDots = () => dots.querySelectorAll("span").forEach((d, i) => d.classList.toggle("on", i < pin.length));
    const press = (k) => {
      if (k === "del") pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
      paintDots(); P.buzz(6);
      if (pin.length === 4) setTimeout(() => onDone(pin, ui), 120);
    };
    const keys = h("div", { class: "pad-keys" }, ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "del"].map((k) =>
      k ? h("button", { type: "button", class: "pad-key" + (k === "del" ? " del" : ""), "aria-label": k === "del" ? "Delete" : k, onclick: () => press(k) }, k === "del" ? P.svg(P.icons.back) : k) : h("span")));
    const root = h("div", { class: "pad" + (lockScreen ? " lockscreen" : ""), role: "dialog", "aria-modal": "true", "aria-label": title },
      h("div", { class: "pad-inner" },
        lockScreen ? h("div", { class: "pad-brand" }, h("span", { class: "wordmark" }, "Procopton")) : null,
        label, dots, keys,
        lockScreen ? h("button", { type: "button", class: "btn calm wide", onclick: () => P.startSOS(true) }, "I’m triggered. Reset now") : null,
        cancellable ? P.btn("Cancel", () => ui.close(), "ghost") : null));
    const onKey = (e) => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === "Backspace") press("del"); };
    window.addEventListener("keydown", onKey);
    const ui = {
      reset(t) { pin = ""; paintDots(); label.textContent = t; },
      shake() { dots.classList.remove("shake"); void dots.offsetWidth; dots.classList.add("shake"); P.buzz([30, 40, 30]); },
      close() { window.removeEventListener("keydown", onKey); root.classList.remove("in"); setTimeout(() => root.remove(), 200); }
    };
    document.body.append(root);
    requestAnimationFrame(() => root.classList.add("in"));
    return ui;
  }

  /* Lock again after the app has been in the background for a while. */
  let hiddenAt = 0;
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (P.settings.pinHash && hiddenAt && Date.now() - hiddenAt > (P.settings.lockAfter || 5) * 60000) P.lock();
  });

  /* ---------- Send to Claude ---------- */
  P.openExport = async function openExport({ from, to }) {
    const today = P.todayKey();
    const st = { from: from || P.addDays(today, -6), to: to || today, morning: true, evening: true, extras: true, resets: false, voice: false, why: false, note: "" };
    const body = h("div", { class: "stack" });
    const range = P.chips({ options: ["Today", "Last 7 days", "Last 30 days"], selected: from ? [] : ["Last 7 days"], single: true,
      onChange: (x) => { const n = { Today: 0, "Last 7 days": 6, "Last 30 days": 29 }[x[0]]; if (n !== undefined) { st.from = P.addDays(today, -n); st.to = today; fromI.querySelector("input").value = st.from; toI.querySelector("input").value = st.to; } } });
    const fromI = P.input({ label: "From", type: "date", value: st.from, onInput: (x) => (st.from = x) });
    const toI = P.input({ label: "To", type: "date", value: st.to, onInput: (x) => (st.to = x) });
    body.append(range, h("div", { class: "row two" }, fromI, toI),
      P.toggle({ label: "Morning check-ins", value: st.morning, onChange: (x) => (st.morning = x) }),
      P.toggle({ label: "Evening reviews", value: st.evening, onChange: (x) => (st.evening = x) }),
      P.toggle({ label: "Habits, to-dos and log", value: st.extras, onChange: (x) => (st.extras = x) }),
      P.toggle({ label: "Reset entries", hint: "Your triggers and debriefs. Off by default.", value: st.resets, onChange: (x) => (st.resets = x) }),
      P.toggle({ label: "Inner voice", hint: "What it said, your answers and Meet the critic. Off by default.", value: st.voice, onChange: (x) => (st.voice = x) }),
      P.toggle({ label: "My why", value: st.why, onChange: (x) => (st.why = x) }),
      P.area({ label: "A note to Claude (optional)", value: st.note, onInput: (x) => (st.note = x), rows: 2, placeholder: "Help me look at this week and plan tomorrow." }));
    P.sheet({
      title: "Send to Claude", body,
      actions: [
        { label: "Cancel", cls: "ghost" },
        { label: "Copy", cls: "ghost", onClick: async () => { await P.copy(await P.buildExport(st)); return true; } },
        { label: "Share", cls: "primary", onClick: async () => {
          const text = await P.buildExport(st);
          if (navigator.share) { try { await navigator.share({ title: "Procopton", text }); } catch (e) { if (e && e.name !== "AbortError") await P.copy(text); } }
          else await P.copy(text);
        } }
      ]
    });
  };

  P.buildExport = async function buildExport(st) {
    const L = [];
    const [a, b] = st.from <= st.to ? [st.from, st.to] : [st.to, st.from];
    L.push(`# Procopton: ${a === b ? P.fmtDay(a) : `${P.fmtShort(a)} to ${P.fmtShort(b)}`}`);
    if (st.note && st.note.trim()) L.push("", st.note.trim());
    if (st.why) {
      const why = await P.kv.get("why", {});
      L.push("", "## My why");
      C.why.forEach((s) => {
        const v = (why[s.id] || "").trim(); if (!v) return;
        if (s.list) { L.push(`**${s.title}:**`); v.split("\n").map((x) => x.trim()).filter(Boolean).forEach((x) => L.push(`- ${x}`)); }
        else L.push(`**${s.title}:** ${v.replace(/\n+/g, " ")}`);
      });
      const soul = await P.getSoul();
      if (soul.length) { L.push(`**${await P.soulTitle()}:**`); soul.forEach((x) => L.push(`- ${x.text.replace(/\n+/g, " ")}${x.by ? ` (${x.by})` : ""}`)); }
    }
    const days = (await P.allDays()).filter((d) => d.key >= a && d.key <= b).reverse();
    P.habitCache = await P.getHabits(true);
    const todos = st.extras ? await P.getTodos() : [];
    days.forEach((d) => {
      const m = d.morning && d.morning.at ? d.morning : null, e = d.evening && d.evening.at ? d.evening : null;
      const extra = st.extras ? { habits: P.habitLines(d), log: d.log || [], done: todos.filter((x) => x.done && x.doneAt && P.keyOf(new Date(x.doneAt)) === d.key) } : null;
      const hasExtra = extra && ((d.habits && Object.keys(d.habits).length) || extra.log.length || extra.done.length);
      if (!(st.morning && m) && !(st.evening && e) && !hasExtra) return;
      L.push("", `## ${P.fmtDay(d.key)}`);
      if (st.morning && m) {
        const virtue = C.virtues.find((x) => x.id === m.virtue);
        L.push(`**Morning** (${P.levelName(P.levelOf(m)).toLowerCase()})`);
        if (m.pulse && Object.values(m.pulse).some(Boolean)) L.push(`- Pulse: sleep ${m.pulse.sleep || "–"}, energy ${m.pulse.energy || "–"}, mood ${m.pulse.mood || "–"}`);
        if (P.saidWords(m)) L.push("- Said my words out loud");
        if (m.control) L.push(`- In my control: ${m.control}`);
        if (m.notControl) L.push(`- Not in my control: ${m.notControl}`);
        if (m.test) L.push(`- Might test me: ${m.test}`);
        if (m.meet) L.push(`- How I'll meet it: ${m.meet}`);
        if (virtue) L.push(`- Virtue: ${virtue.name}`);
        if (m.top3 && m.top3.some(Boolean)) L.push(`- Top 3: ${m.top3.filter(Boolean).map((t, i) => t + ((m.top3Done || [])[i] ? " (done)" : "")).join("; ")}`);
      }
      if (st.evening && e) {
        L.push(`**Evening** (${P.levelName(P.levelOf(e)).toLowerCase()})`);
        if (e.scores && Object.values(e.scores).some(Boolean)) L.push(`- Scores: ${C.areas.map((x) => `${x.name} ${e.scores[x.id] || "–"}`).join(", ")}`);
        if (typeof e.moved === "boolean") L.push(`- Trained or moved: ${e.moved ? "yes" : "no"}`);
        if (e.virtueKept) L.push(`- Practised the virtue: ${e.virtueKept}`);
        if (e.wentWell) L.push(`- Did well: ${e.wentWell}`);
        if (e.fellShort) L.push(`- Fell short: ${e.fellShort}`);
        if (e.better) L.push(`- Better tomorrow: ${e.better}`);
        if (e.triggered) L.push(`- Triggered: ${e.triggered}${e.triggerNote ? `. ${e.triggerNote}` : ""}`);
        if (e.voiceScore) L.push(`- How I talked to myself: ${e.voiceScore} out of 10`);
        if (e.voiceLesson) L.push(`- Useful bit from the inner critic: ${e.voiceLesson}`);
        if (e.onePercent) L.push(`- My 1%: ${e.onePercent}`);
        if (e.tomorrow && e.tomorrow.some(Boolean)) L.push(`- Tomorrow's top 3: ${e.tomorrow.filter(Boolean).join("; ")}`);
      }
      if (hasExtra) {
        L.push("**Through the day**");
        if (extra.habits.length) L.push(`- Habits: ${extra.habits.join("; ")}`);
        if (extra.done.length) L.push(`- To-dos done: ${extra.done.map((x) => x.title).join("; ")}`);
        extra.log.forEach((x) => L.push(`- Log ${P.fmtTime(x.at)}: ${[x.tags.join(", "), x.text].filter(Boolean).join(". ")}`));
      }
    });
    if (st.extras) {
      const open = todos.filter((x) => !x.done);
      if (open.length) { L.push("", "## Still on my list"); open.forEach((x) => L.push(`- ${x.title} (${P.dueLabel(x.due).replace(/^(Today|Tomorrow|Someday|Yesterday)$/, (w) => w.toLowerCase())})`)); }
    }
    if (st.resets) {
      const rs = (await P.allResets()).filter((r) => { const k = P.keyOf(new Date(r.createdAt)); return k >= a && k <= b; }).reverse();
      if (rs.length) {
        L.push("", "## Reset entries");
        rs.forEach((r) => {
          const s = r.sos || {}, d = r.debrief || {};
          L.push("", `### ${P.fmtShort(P.keyOf(new Date(r.createdAt)))}, ${P.fmtTime(r.createdAt)} (${r.status === "complete" ? "debriefed" : "not debriefed yet"})`);
          const names = (ids, list) => (ids || []).map((id) => (list.find((x) => x.id === id) || { name: id }).name).join(", ");
          const add = (k, v) => { if (v && String(v).trim()) L.push(`- ${k}: ${v}`); };
          if (r.sos) {
            if (!r.debrief) { add("State", names(s.state, C.states)); add("Body", [...(s.sensations || []), s.sensationNote].filter(Boolean).join(", ")); }
            add("What I knew was true in the moment", s.truth); if (s.peak) add("Charge", `${s.peak} at worst, ${s.now || "–"} after Reset`);
            if (s.held) add("Message I held back", s.held);
          }
          if (r.debrief) {
            add("Body", [...(d.sensations || []), d.sensationNote].filter(Boolean).join(", "));
            add("What happened", d.what); add("Before", d.before); add("Cue", [...(d.cue || []), d.cueNote].filter(Boolean).join(", "));
            add("State", names(d.state, C.states)); add("Felt", [...(d.feelings || []), d.feelingNote].filter(Boolean).join(", "));
            add("Thoughts", d.thoughts); add("Protected by", [...(d.behaviours || []), d.behaviourNote].filter(Boolean).join(", "));
            add("The part that showed up", [d.partAge ? `about ${d.partAge} years old` : "", d.part].filter(Boolean).join(", "));
            add("Old belief", d.belief); add("Where it started", d.origin); add("Unmet need", names(d.needs, C.needs));
            add("What's true now", d.truth); add("I feel", d.feel); add("I need", d.ask); add("Next move", (d.next || []).join(", "));
          }
        });
      }
    }
    if (st.voice) L.push(...(await P.voiceExport(a, b)));
    if (L.length <= 2) L.push("", "(No entries in this range.)");
    L.push("", "_Sent from Procopton._");
    return L.join("\n");
  };

  /* ---------- Backup ---------- */
  P.backup = async function backup() {
    const data = { app: "procopton", version: 1, exportedAt: new Date().toISOString(), days: await P.db.all("days"), resets: await P.db.all("resets"), kv: (await P.db.all("kv")).filter((x) => x.k !== "settings"), settings: { ...P.settings, pinHash: "", pinSalt: "" } };
    const text = JSON.stringify(data);
    const name = `procopton-backup-${P.todayKey()}.json`;
    let shared = false;
    try {
      const file = new File([text], name, { type: "application/json" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: "Procopton backup" }); shared = true; }
    } catch (e) { if (e && e.name === "AbortError") return; }
    if (!shared) P.download(name, text);
    await P.saveSettings({ lastBackup: new Date().toISOString() });
    P.toast("Backup saved");
    if (location.hash === "#/more" || location.hash === "#/today" || !location.hash) P.route();
  };
  P.restore = function restore() {
    const inp = h("input", { type: "file", accept: "application/json,.json", style: { display: "none" } });
    inp.addEventListener("change", async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      try {
        const data = JSON.parse(await f.text());
        if (data.app !== "procopton") throw new Error("not ours");
        if (!confirm(`Restore this backup from ${new Date(data.exportedAt).toLocaleDateString("en-AU")}? Entries with the same date are replaced by the backup.`)) return;
        for (const d of data.days || []) await P.db.put("days", d);
        for (const r of data.resets || []) await P.db.put("resets", r);
        for (const k of data.kv || []) await P.db.put("kv", k);
        if (data.settings) { const keep = { pinHash: P.settings.pinHash, pinSalt: P.settings.pinSalt }; await P.saveSettings({ ...data.settings, ...keep }); }
        /* A backup from before v1.6 may still have lines under The man I'm becoming. Fold them into My words. */
        await P.db.del("kv", "wordsMerged"); await P.migrateWords();
        P.toast("Backup restored"); P.route();
      } catch (e) { P.toast("That file isn’t a Procopton backup."); }
      inp.remove();
    });
    document.body.append(inp); inp.click();
  };
  P.eraseAll = async function eraseAll() {
    if (!confirm("Erase every check-in, Reset entry and setting on this phone? This can’t be undone.")) return;
    if (prompt("Type ERASE to confirm") !== "ERASE") { P.toast("Nothing was erased."); return; }
    await P.db.clear("days"); await P.db.clear("resets"); await P.db.clear("kv");
    P.settings = { ...P.defaultSettings };
    location.hash = "#/today"; location.reload();
  };

  /* ---------- Onboarding ---------- */
  function onboard() {
    const st = { name: "" };
    const steps = [
      { id: "hello", kicker: "Welcome", title: "Procopton.", nextLabel: "Begin",
        render: () => h("div", { class: "stack" },
          h("p", { class: "lead" }, "The Stoics had a word for someone who hasn’t arrived yet, but is moving: prokopton. One who is making progress."),
          h("p", { class: "q-help" }, "This is where you check in every morning and evening, catch yourself when you’re triggered, and keep your why in front of you. One percent a day.")) },
      { id: "name", title: "What should Procopton call you?", autofocus: true,
        render: () => P.input({ label: "First name", value: st.name, onInput: (x) => (st.name = x.trim()), autocomplete: "given-name" }) },
      { id: "private", title: "Everything stays on this phone.", nextLabel: "Got it",
        render: () => h("div", { class: "stack" },
          h("p", { class: "lead" }, "There’s no account and no cloud. What you write here never leaves your phone unless you send it to Claude or make a backup."),
          h("p", { class: "q-help" }, "You can add a PIN under More. The Reset button stays reachable from the lock screen, so it’s there when you need it fast.")) },
      { id: "install", title: "Put it on your home screen.", nextLabel: "Start",
        render: () => h("div", { class: "stack" },
          h("p", { class: "q-help" }, "In Chrome, tap the three-dot menu, then “Add to home screen” or “Install app”. It’ll open full-screen like a normal app and work without signal."),
          h("p", { class: "q-help" }, "Tip: press and hold the icon to jump straight into Reset."),
          P.installPrompt ? P.btn("Install now", async () => { P.installPrompt.prompt(); await P.installPrompt.userChoice; P.installPrompt = null; }, "outline") : null) }
    ];
    P.flow({
      theme: "dawn", steps, state: st, finishLabel: "Start",
      onSave: async (s, done) => { if (done) { await P.saveSettings({ name: s.name, onboarded: true }); } },
      onDone: () => P.route(),
      onClose: async () => { await P.saveSettings({ name: st.name, onboarded: true }); P.route(); }
    });
  }

  /* ---------- My words, once ---------- */
  /* v1.6 merged The man I'm becoming into My words. This copies those lines across once, skipping any already there,
     and leaves the old ones stored untouched. */
  P.migrateWords = async function migrateWords() {
    try {
      if (await P.kv.get("wordsMerged", false)) return;
      const why = await P.kv.get("why", {});
      const split = (t) => (t || "").split("\n").map((s) => s.trim()).filter(Boolean);
      const norm = (t) => t.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim();
      const have = split(why.affirmations);
      const add = split(why.identity).filter((t) => !have.some((x) => norm(x) === norm(t)));
      if (add.length) { why.affirmations = have.concat(add).join("\n"); await P.kv.set("why", why); }
      await P.kv.set("wordsMerged", true);
    } catch (e) { console.error(e); }
  };

  /* ---------- Boot ---------- */
  P.VERSION = "1.6.0";
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); P.installPrompt = e; });
  window.addEventListener("hashchange", () => P.route());
  async function boot() {
    await P.loadSettings();
    await P.migrateWords();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if ("speechSynthesis" in window) { speechSynthesis.getVoices(); speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices(); }
    const wantsSOS = location.hash.startsWith("#/sos");
    if (wantsSOS) { history.replaceState(null, "", "#/reset"); }
    const wantsCatch = location.hash.startsWith("#/catch");
    if (wantsCatch) { history.replaceState(null, "", "#/today"); }
    await P.route();
    if (P.settings.pinHash) {
      const last = Number(P.ssGet("p-unlocked") || 0);
      if (!last || Date.now() - last > (P.settings.lockAfter || 5) * 60000) P.lock();
    }
    if (wantsSOS) P.startSOS(P.isLocked());
    else if (!P.settings.onboarded) onboard();
    else if (wantsCatch) openCatch();
    if (P.memoryOnly) setTimeout(() => P.toast("Preview mode: nothing you enter here is saved."), 900);
    document.documentElement.classList.add("ready");
    if (P.settings.onboarded && P.settings.seenVersion !== P.VERSION) { P.toast(`Updated to v${P.VERSION}`); await P.saveSettings({ seenVersion: P.VERSION }); }
  }
  /* ---------- Updates ---------- */
  /* The service worker downloads a new version in the background. When it takes over, say so, and let the tap do the reload so nothing half-typed is lost. */
  function updateReady() {
    if (document.querySelector(".update")) return;
    const bar = h("div", { class: "update", role: "status" }, h("span", null, "A new version is ready."),
      P.btn("Later", () => bar.remove(), "small ghost"), P.btn("Update", () => location.reload(), "small primary"));
    document.body.append(bar);
  }
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    let firstInstall = !navigator.serviceWorker.controller, reg = null, checked = Date.now();
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (firstInstall) firstInstall = false; else updateReady(); });
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").then((r) => (reg = r)).catch(() => {}));
    /* Android keeps the app alive in the background for days, so also check when it comes back to the front. */
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState !== "visible" || !reg || Date.now() - checked < 10 * 60000) return;
      checked = Date.now(); reg.update().catch(() => {});
    });
  }
  boot();
})();
