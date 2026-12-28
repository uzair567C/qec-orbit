// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
(() => {
  const page = Orbit.route(location.href);
  if (page < 0) return;
  const api = globalThis.browser ?? chrome;
  const send = (op, extra = {}) => api.runtime.sendMessage({ op, ...extra });
  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const all = (selector, root = document) => [
    ...root.querySelectorAll(selector),
  ];
  const visible = (el) =>
    !!el.getClientRects().length &&
    getComputedStyle(el).visibility !== "hidden";
  const text = (el) => (el?.textContent || "").replace(/\s+/g, " ").trim();
  let job,
    acknowledged = false,
    cancelled = false;
  const update = (op, extra) => send(op, { job: job?.id, ...extra });
  const marker = "orbit:awaiting";
  let badge;
  function progress(batch, phase = "running") {
    if (!batch || !document.body) return;
    const ur = batch.lang === "ur";
    const done = phase === "complete" ? Orbit.pages.length : batch.step;
    const phases = {
      running: ur ? "مکمل زمرے" : "categories checked",
      paused: ur ? "عارضی وقفہ" : "paused",
      stopped: ur ? "عمل رک گیا" : "stopped",
      complete: ur ? "جانچ مکمل" : "categories checked",
    };
    if (!badge) {
      badge = document.createElement("div");
      badge.id = "orbit-progress";
      badge.role = "status";
      Object.assign(badge.style, {
        position: "fixed",
        bottom: "14px",
        right: "14px",
        zIndex: "2147483647",
        background: "#111e31",
        color: "#e7effc",
        padding: "11px 15px",
        font: "13px/1.55 system-ui, sans-serif",
        borderRadius: "13px",
        boxShadow: "0 5px 25px #0003",
        border: "1px solid #344963",
        maxWidth: "85vw",
        pointerEvents: "none",
      });
      document.body.append(badge);
    }
    const title = document.createElement("strong");
    title.textContent = "QEC Orbit · " + done + "/" + Orbit.pages.length;
    title.style.color = "#8ce3d1";
    title.dir = "ltr";
    const detail = document.createElement("div");
    detail.dir = ur ? "rtl" : "ltr";
    detail.textContent =
      phases[phase] + " · " + batch.seen.length + (ur ? " محفوظ" : " saved");
    badge.replaceChildren(title, detail);
    if (phase === "complete" || phase === "stopped") {
      const finished = badge;
      setTimeout(() => finished.remove(), 5000);
    }
  }
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.op !== "progress" || !job || msg.id !== job.id) return;
    if (msg.phase === "stopped") cancelled = true;
    progress(job, msg.phase);
  });
  function note(message) {
    const box = document.createElement("div");
    box.role = "status";
    Object.assign(box.style, {
      position: "fixed",
      bottom: "18px",
      right: "18px",
      padding: "14px 18px",
      color: "#aeebda",
      background: "#111e31",
      borderRadius: "14px",
      zIndex: "2147483647",
      font: "15px system-ui",
      maxWidth: "80vw",
      boxShadow: "0 5px 24px #0003",
    });
    box.textContent = "QEC Orbit · " + message;
    document.body?.append(box);
    setTimeout(() => box.remove(), 4500);
  }
  function optionLabel(input) {
    const direct = text(input.labels?.[0]) || input.getAttribute("aria-label");
    if (direct) return direct;
    // Some table rows put a bare letter or a bold label after each radio.
    for (
      let sibling = input.nextSibling;
      sibling;
      sibling = sibling.nextSibling
    ) {
      if (sibling.nodeType === 8) continue;
      if (sibling.matches?.("input") || sibling.querySelector?.("input")) break;
      if (text(sibling)) return text(sibling);
    }
    return input.title;
  }
  function scan() {
    if (document.querySelector("input[type=password]"))
      return { error: "login" };
    const menus = all("select").filter(
      (s) =>
        visible(s) &&
        !s.disabled &&
        !/theme|language/i.test(s.id + " " + s.name),
    );
    const subjects = menus.filter((s) =>
      /subject|course/i.test(
        s.id + " " + s.name + " " + text(s.closest("tr")?.cells[0]),
      ),
    );
    const menu =
      subjects.length === 1
        ? subjects[0]
        : menus.length === 1
          ? menus[0]
          : null;
    if (!menu) return { error: "layout" };
    const options = [...menu.options].filter(
      (o) =>
        !o.disabled &&
        o.value.trim() &&
        !/^(?:-*\s*select\b|--+)/i.test(o.text.trim()),
    );
    const selected = options.find((o) => o.selected);
    const result = { menu, options, selected };
    if (!selected)
      return { ...result, error: options.length ? "choose" : "empty" };
    const byName = new Map();
    for (const el of all("input[type=radio]").filter(visible)) {
      if (!el.name) return { ...result, error: "layout" };
      if (!byName.has(el.name)) byName.set(el.name, []);
      byName.get(el.name).push(el);
    }
    if (!byName.size) return { ...result, error: "choose" };
    const questions = [];
    for (const inputs of byName.values()) {
      const ratings = Orbit.ratingGroup(
        inputs.map((input) => ({
          label: optionLabel(input),
          value: input.value,
        })),
      );
      if (!ratings) return { ...result, error: "scale" };
      // Only real answers participate in conflict detection and submission checks.
      const group = ratings.map((r) => inputs[r.index]);
      const keys = ratings.map((r) => r.key);
      if (group.some((input) => input.disabled))
        return { ...result, error: "layout" };
      let row = group[0].closest("tr");
      while (
        row &&
        ![...row.cells].some((c) => !c.querySelector("input") && text(c))
      ) {
        const outer = row.parentElement?.closest("tr");
        if (!outer || row.previousElementSibling) break;
        row = outer;
      }
      const prior = row?.previousElementSibling;
      const previousQuestion =
        prior && !prior.querySelector("input,select,textarea")
          ? text(prior)
          : "";
      const prompt =
        text(group[0].closest("fieldset")?.querySelector("legend")) ||
        [...(row?.cells || [])]
          .filter((cell) => !cell.querySelector("input"))
          .map(text)
          .join(" ") ||
        previousQuestion;
      questions.push({ group, keys, prompt });
    }
    const teacher =
      text(
        document.querySelector(
          '[id*="teacher" i]:not(input),[id*="instructor" i]:not(input)',
        ),
      ) ||
      text(
        all("td,th").find((cell) =>
          /^(teacher|instructor|faculty)( name)?\s*:?$/i.test(text(cell)),
        )?.nextElementSibling,
      );
    const fields = all("textarea").filter(
      (el) => visible(el) && !el.disabled && !el.readOnly,
    );
    const buttons = all("input[type=submit],input[type=button],button").filter(
      (el) =>
        visible(el) &&
        !el.disabled &&
        /^(save|submit)( (the )?(form|proforma|pro forma|feedback|evaluation))?[.!]?$/i.test(
          (el.value || text(el)).trim(),
        ),
    );
    return {
      ...result,
      questions,
      teacher,
      fields,
      button: buttons.length === 1 ? buttons[0] : null,
    };
  }
  function apply(form, profile, lang, batch) {
    const notes = new Set(),
      picks = [];
    for (const [index, q] of form.questions.entries()) {
      const answer = Orbit.decide(profile, {
        teacher: form.teacher,
        course: form.selected.text,
        question: q.prompt,
        number: index + 1,
      });
      const pick = q.group[q.keys.indexOf(answer.answer)];
      if (!pick || (batch && q.group.some((r) => r.checked && r !== pick)))
        throw Error("conflict");
      picks.push(pick);
      if (answer.note && answer.note !== profile.note) notes.add(answer.note);
    }
    if (notes.size > 1) throw Error("conflict");
    const comment =
      [...notes][0] ||
      profile.note ||
      (profile.preset
        ? lang === "ur"
          ? "مجھے اس کورس سے سیکھنے میں مدد ملی۔"
          : "I found this course helpful for my learning."
        : "");
    for (const el of form.fields) {
      if (comment && el.maxLength >= 0 && comment.length > el.maxLength)
        throw Error("length");
      if (batch && el.value.trim() && el.value !== comment)
        throw Error("conflict");
    }
    for (const el of picks) if (!el.checked) el.click();
    for (const el of form.fields) {
      if (el.value.trim() || !comment) continue;
      el.value = comment;
      for (const kind of ["input", "change"])
        el.dispatchEvent(new Event(kind, { bubbles: true }));
    }
    if (picks.some((el) => !el.checked || !el.isConnected))
      throw Error("layout");
    return picks.length;
  }
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (!["inspect", "review"].includes(msg.op)) return;
    try {
      const f = scan();
      if (msg.op === "inspect")
        reply({
          error: f.error,
          count: f.questions?.length || 0,
          category: page,
        });
      else if (f.error) reply({ error: f.error });
      else {
        const settings = Orbit.validate(msg.settings);
        const count = apply(
          f,
          settings.profiles[settings.index],
          settings.lang,
          false,
        );
        note(
          settings.lang === "ur"
            ? "جوابات دیکھ کر خود جمع کریں۔"
            : "Review your answers before submitting.",
        );
        reply({ count });
      }
    } catch (err) {
      reply({ error: err.message });
    }
  });
  async function stop(reason) {
    cancelled = true;
    sessionStorage.removeItem(marker);
    if (job && (await update("halt", { reason }))) progress(job, "stopped");
  }
  async function active() {
    while (!cancelled) {
      const current = await send("status");
      if (!current || current.id !== job?.id || current.step !== page)
        return false;
      if (!current.hold) return true;
      await wait(450);
    }
    return false;
  }
  document.addEventListener("orbit:receipt", async () => {
    acknowledged = true;
    job = await send("status");
    if (job?.pending && (await update("receipt")))
      location.replace(location.origin + location.pathname);
    else await stop("unconfirmed");
  });
  document.addEventListener("orbit:problem", async () => {
    cancelled = true;
    job = await send("status");
    await stop("unconfirmed");
  });
  async function processPage() {
    job = await send("status");
    if (!job || acknowledged || cancelled) return;
    if (job.step !== page) return stop("layout");
    progress(job, job.hold ? "paused" : "running");
    if (job.pending) {
      await wait(1200);
      if (!acknowledged) await stop("unconfirmed");
      return;
    }
    await wait(850);
    if (!(await active())) return;
    let f = scan();
    if (f.error === "empty") {
      if (await update("next")) {
        if (page + 1 === Orbit.pages.length) progress(job, "complete");
        else location.assign(new URL(Orbit.pages[page + 1], location.href));
      }
      return;
    }
    if (f.error === "choose" && !f.selected) {
      f.menu.selectedIndex = f.options[0].index;
      f.menu.dispatchEvent(new Event("change", { bubbles: true }));
    }
    for (let i = 0; f.error === "choose" && i < 25; i++) {
      await wait(400);
      f = scan();
    }
    if (f.error) return stop(f.error);
    if (!f.button) return stop("layout");
    const action = f.button.hasAttribute("formaction")
      ? f.button.formAction
      : f.button.form?.action;
    if (action && Orbit.route(action) !== page) return stop("layout");
    if (!(await active())) return;
    const key = JSON.stringify([page, f.selected.value, f.selected.text]);
    if (job.seen.includes(key)) return stop("duplicate");
    const count = apply(f, job.profile, job.lang, true);
    const checked = f.questions.map((q) => q.group.find((el) => el.checked));
    const comments = f.fields.map((el) => el.value);
    await wait(750);
    if (!(await active())) return;
    const live = scan();
    if (
      checked.some((el) => !el?.isConnected || !el.checked) ||
      live.fields?.length !== comments.length ||
      live.fields.some((el, i) => el.value !== comments[i]) ||
      live.button !== f.button ||
      live.selected !== f.selected ||
      live.questions?.length !== count ||
      !live.questions.every((q) => q.group.some((el) => el.checked)) ||
      f.button.form?.checkValidity() === false
    )
      return stop("layout");
    if (!(await update("reserve", { key }))) return stop("duplicate");
    sessionStorage.setItem(marker, String(Date.now()));
    f.button.click();
    setTimeout(() => {
      if (!acknowledged) stop("unconfirmed");
    }, 30000);
  }
  const begin = () =>
    processPage().catch((e) =>
      stop(["length", "conflict"].includes(e.message) ? e.message : "error"),
    );
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", begin, { once: true });
  else begin();
})();
