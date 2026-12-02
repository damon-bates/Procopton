/* Procopton — UI building blocks: inputs and the step-by-step flow engine. */
window.P = window.P || {};
(function () {
  const h = P.h;

  /* Score gauge: ten segments, like a charge bar. */
  P.gauge = function gauge({ label, hint, value, onChange, max = 10, tone }) {
    let v = value || 0;
    const num = h("span", { class: "gauge-num" }, v ? String(v) : "–");
    const segs = [];
    const bar = h("div", { class: "gauge-bar", role: "radiogroup", "aria-label": label });
    for (let i = 1; i <= max; i++) {
      const s = h("button", {
        type: "button", class: "seg", role: "radio", "aria-label": `${label} ${i} out of ${max}`,
        onclick: () => { v = i; paint(); onChange && onChange(i); P.buzz(8); }
      });
      s.style.setProperty("--i", i);
      segs.push(s); bar.append(s);
    }
    function paint() {
      num.textContent = v ? String(v) : "–";
      segs.forEach((s, i) => { s.classList.toggle("on", i < v); s.setAttribute("aria-checked", i + 1 === v ? "true" : "false"); });
    }
    paint();
    return h("div", { class: "gauge" + (tone ? " tone-" + tone : "") },
      h("div", { class: "gauge-head" }, h("div", null, h("div", { class: "gauge-label" }, label), hint ? h("div", { class: "gauge-hint" }, hint) : null), num),
      bar);
  };

  /* Chips: multi-select by default. */
  P.chips = function chips({ options, selected, onChange, single }) {
    let sel = new Set(selected || []);
    const wrap = h("div", { class: "chips", role: single ? "radiogroup" : "group" });
    options.forEach((o) => {
      const b = h("button", {
        type: "button", class: "chip" + (sel.has(o) ? " on" : ""), "aria-pressed": sel.has(o) ? "true" : "false",
        onclick: () => {
          if (single) { sel = new Set(sel.has(o) ? [] : [o]); wrap.querySelectorAll(".chip").forEach((c) => { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); }); }
          else if (sel.has(o)) sel.delete(o); else sel.add(o);
          if (sel.has(o)) { b.classList.add("on"); b.setAttribute("aria-pressed", "true"); } else { b.classList.remove("on"); b.setAttribute("aria-pressed", "false"); }
          P.buzz(6);
          onChange && onChange(Array.from(sel));
        }
      }, o);
      wrap.append(b);
    });
    return wrap;
  };

  /* Choice rows: a name and a line of description. */
  P.choices = function choices({ options, selected, onChange, multi }) {
    let sel = new Set(selected || []);
    const wrap = h("div", { class: "choices" });
    options.forEach((o) => {
      const row = h("button", {
        type: "button", class: "choice" + (sel.has(o.id) ? " on" : ""), "aria-pressed": sel.has(o.id) ? "true" : "false",
        onclick: () => {
          if (!multi) { sel = new Set([o.id]); wrap.querySelectorAll(".choice").forEach((c) => { c.classList.remove("on"); c.setAttribute("aria-pressed", "false"); }); }
          else if (sel.has(o.id)) sel.delete(o.id); else sel.add(o.id);
          row.classList.toggle("on", sel.has(o.id)); row.setAttribute("aria-pressed", sel.has(o.id) ? "true" : "false");
          P.buzz(8);
          onChange && onChange(Array.from(sel));
        }
      },
        h("span", { class: "choice-mark" }, P.svg(P.icons.check)),
        h("span", { class: "choice-text" }, h("span", { class: "choice-name" }, o.name), o.line ? h("span", { class: "choice-line" }, o.line) : null));
      wrap.append(row);
    });
    return wrap;
  };

  /* Text area that grows with its content. */
  P.area = function area({ label, placeholder, value, onInput, rows = 3, id }) {
    const ta = h("textarea", { rows, placeholder: placeholder || "", id: id || "f" + P.uid() });
    ta.value = value || "";
    const fit = () => { ta.style.height = "auto"; ta.style.height = Math.min(ta.scrollHeight + 2, 420) + "px"; };
    ta.addEventListener("input", () => { fit(); onInput && onInput(ta.value); });
    requestAnimationFrame(fit);
    return h("label", { class: "field", for: ta.id }, label ? h("span", { class: "field-label" }, label) : null, ta);
  };

  P.input = function input({ label, placeholder, value, onInput, type = "text", id, inputmode, autocomplete }) {
    const el = h("input", { type, placeholder: placeholder || "", id: id || "f" + P.uid(), inputmode, autocomplete: autocomplete || "off" });
    el.value = value || "";
    el.addEventListener("input", () => onInput && onInput(el.value));
    return h("label", { class: "field", for: el.id }, label ? h("span", { class: "field-label" }, label) : null, el);
  };

  /* Three numbered lines, for top 3 lists. */
  P.three = function three({ values, onChange, placeholders }) {
    const vals = [0, 1, 2].map((i) => (values && values[i]) || "");
    return h("div", { class: "three" }, [0, 1, 2].map((i) => {
      const el = h("input", { type: "text", placeholder: (placeholders && placeholders[i]) || "", "aria-label": `Priority ${i + 1}` });
      el.value = vals[i];
      el.addEventListener("input", () => { vals[i] = el.value; onChange && onChange(vals.slice()); });
      return h("div", { class: "three-row" }, h("span", { class: "three-n" }, String(i + 1)), el);
    }));
  };

  P.toggle = function toggle({ label, value, onChange, hint }) {
    let v = !!value;
    const sw = h("button", { type: "button", class: "switch" + (v ? " on" : ""), role: "switch", "aria-checked": v ? "true" : "false", "aria-label": label,
      onclick: () => { v = !v; sw.classList.toggle("on", v); sw.setAttribute("aria-checked", v ? "true" : "false"); onChange && onChange(v); P.buzz(6); } },
      h("span", { class: "knob" }));
    return h("div", { class: "toggle-row" }, h("div", null, h("div", { class: "toggle-label" }, label), hint ? h("div", { class: "toggle-hint" }, hint) : null), sw);
  };

  P.quote = function quote(q, cls) {
    return h("figure", { class: "quote" + (cls ? " " + cls : "") },
      h("blockquote", null, q.t),
      h("figcaption", null, `${q.a}, ${q.s}`));
  };

  P.btn = function btn(label, onclick, cls, icon) {
    return h("button", { type: "button", class: "btn " + (cls || ""), onclick }, icon ? P.svg(icon) : null, h("span", null, label));
  };

  /* ---------- Flow engine ----------
     A full-screen, one-question-at-a-time sequence with a horizon progress line. */
  P.flow = function flow(opts) {
    const { theme = "dawn", steps: allSteps, state, onSave, onDone, onClose, startAt } = opts;
    const root = h("div", { class: `flow theme-${theme}`, role: "dialog", "aria-modal": "true" });
    const title = h("div", { class: "flow-section" });
    const count = h("div", { class: "flow-count" });
    const line = h("div", { class: "flow-line" }, h("div", { class: "flow-line-fill" }));
    const body = h("div", { class: "flow-body" });
    const backBtn = h("button", { type: "button", class: "btn ghost", onclick: () => go(-1) }, "Back");
    const nextBtn = h("button", { type: "button", class: "btn primary", onclick: () => go(1) }, "Next");
    const closeBtn = h("button", { type: "button", class: "icon-btn", "aria-label": "Close and save", onclick: () => close() }, P.svg(P.icons.close));
    root.append(
      h("header", { class: "flow-top" }, closeBtn, h("div", { class: "flow-titles" }, title, count)),
      line, body,
      h("footer", { class: "flow-foot" }, backBtn, nextBtn)
    );
    let idx = 0;
    let cleanup = null;
    const visible = () => allSteps.filter((s) => !s.when || s.when(state));

    function render() {
      if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
      P.hush();
      const steps = visible();
      if (idx >= steps.length) idx = steps.length - 1;
      const s = steps[idx];
      title.textContent = s.section || opts.title || "";
      count.textContent = `${idx + 1} of ${steps.length}`;
      line.firstChild.style.transform = `scaleX(${(idx + 1) / steps.length})`;
      body.innerHTML = "";
      backBtn.style.visibility = idx === 0 ? "hidden" : "visible";
      nextBtn.className = "btn primary";
      nextBtn.textContent = s.nextLabel || (idx === steps.length - 1 ? (opts.finishLabel || "Finish") : "Next");
      nextBtn.style.visibility = "visible";
      const ctx = {
        state, root, step: s,
        next: () => go(1), back: () => go(-1), close,
        setNext: (label, cls) => { nextBtn.textContent = label; if (cls !== undefined) nextBtn.className = "btn " + cls; },
        hideNext: (hide) => { nextBtn.style.visibility = hide ? "hidden" : "visible"; },
        onLeave: (fn) => { cleanup = fn; },
        rerender: render
      };
      const head = h("div", { class: "q-head" },
        s.kicker ? h("div", { class: "q-kicker" }, s.kicker) : null,
        s.title ? h("h2", { class: "q-title" }, s.title) : null,
        s.help ? h("p", { class: "q-help" }, s.help) : null);
      const content = s.render ? s.render(ctx) : null;
      body.append(h("div", { class: "q" + (s.wide ? " wide" : "") }, head, content));
      body.scrollTop = 0;
      if (s.after) s.after(ctx);
      const focusEl = body.querySelector("textarea, input");
      if (focusEl && s.autofocus) setTimeout(() => focusEl.focus({ preventScroll: true }), 60);
    }

    async function go(dir) {
      const steps = visible();
      const s = steps[idx];
      if (dir > 0 && s.validate) { const msg = s.validate(state); if (msg) { P.toast(msg); return; } }
      if (onSave) await onSave(state, false);
      if (dir > 0 && idx === steps.length - 1) { finish(); return; }
      idx = Math.max(0, Math.min(steps.length - 1, idx + dir));
      root.classList.remove("swap"); void root.offsetWidth; root.classList.add("swap");
      render();
    }
    async function finish() {
      if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
      P.hush();
      if (onSave) await onSave(state, true);
      teardown();
      onDone && onDone(state);
    }
    async function close() {
      if (cleanup) { try { cleanup(); } catch (e) {} cleanup = null; }
      P.hush();
      if (onSave) await onSave(state, false);
      teardown();
      onClose && onClose(state);
    }
    function teardown() {
      root.classList.add("out");
      document.body.classList.remove("flow-open");
      setTimeout(() => root.remove(), 220);
      window.removeEventListener("keydown", onKey);
    }
    function onKey(e) { if (e.key === "Escape") close(); }

    if (startAt) { const i = visible().findIndex((s) => s.id === startAt); if (i > 0) idx = i; }
    document.body.append(root);
    document.body.classList.add("flow-open");
    window.addEventListener("keydown", onKey);
    requestAnimationFrame(() => root.classList.add("in"));
    render();
    return { close, go, root };
  };

  /* Simple sheet for confirmations and small forms. */
  P.sheet = function sheet({ title, body, actions }) {
    const root = h("div", { class: "sheet-wrap", role: "dialog", "aria-modal": "true" });
    const panel = h("div", { class: "sheet" }, title ? h("h3", { class: "sheet-title" }, title) : null, body || null,
      h("div", { class: "sheet-actions" }, (actions || []).map((a) => h("button", { type: "button", class: "btn " + (a.cls || ""), onclick: async () => { const keep = a.onClick ? await a.onClick() : false; if (keep !== true) close(); } }, a.label))));
    root.append(panel);
    root.addEventListener("click", (e) => { if (e.target === root) close(); });
    function close() { root.classList.remove("in"); setTimeout(() => root.remove(), 200); }
    document.body.append(root);
    requestAnimationFrame(() => root.classList.add("in"));
    return { close };
  };
})();
