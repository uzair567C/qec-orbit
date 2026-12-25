// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
const api = globalThis.browser ?? chrome;
const $ = (id) => document.getElementById(id);
const list = (selector) => document.querySelectorAll(selector);
const t = (key) => words[key]?.[state.lang === "ur" ? 1 : 0] ?? words.error[0];
const profile = () => state.profiles[state.index];
const post = (op, info = {}) => api.runtime.sendMessage({ op, ...info });
const scope = { origins: [Orbit.site + "/*"] };
let state = Orbit.initial(),
  view = "home",
  tab,
  job,
  info = { error: "off" },
  edit = -1,
  timer,
  reason;
const node = (tag, label, style = "") => {
  const element = document.createElement(tag);
  element.textContent = label;
  element.className = style;
  return element;
};
function button(label, handler, style) {
  const b = node("button", label, style);
  b.onclick = handler;
  return b;
}
function promptUser(label, yes, action) {
  const modal = document.querySelector("dialog");
  $("prompt").textContent = label;
  $("yes").textContent = yes;
  $("yes").onclick = () => {
    modal.close();
    action();
  };
  $("no").onclick = () => modal.close();
  modal.showModal();
}
function status(key, temporary = false) {
  clearTimeout(timer);
  const result = job
    ? t("cat") +
      " " +
      (job.step + 1) +
      "/3 · " +
      job.seen.length +
      " " +
      t("saved")
    : info.error
      ? t(info.error)
      : t("ready") + " · " + info.count;
  $("status").textContent = key ? t(key) : result;
  $("status").dataset.ok = !key && (!info.error || !!job);
  if (temporary) timer = setTimeout(() => status(), 3500);
}
async function persist() {
  try {
    await api.storage.local.set({ settings: Orbit.validate(state) });
    return true;
  } catch {
    status("error");
    return false;
  }
}
function closeEditor() {
  edit = -1;
  $("editor").hidden = true;
  $("editor").reset();
}
function openEditor(index = -1) {
  closeEditor();
  edit = index;
  const rule = profile().rules[index];
  if (rule) {
    $("kind").value = rule.kind;
    $("match").value = rule.key;
    $("number").value = rule.number || "";
    $("override").value = rule.answer;
    $("remark").value = rule.note;
  } else $("override").value = profile().answer;
  $("editor").hidden = false;
  $("match").focus();
  $("editor").scrollIntoView({ block: "start" });
}
function rules() {
  $("total").textContent = profile().rules.length;
  $("ruleList").replaceChildren();
  profile().rules.forEach((r, i) => {
    const row = node("article", "");
    const details = node(
      "div",
      t(r.kind) + " · " + r.key + (r.number ? " #" + r.number : ""),
    );
    details.append(node("p", t(r.answer) + (r.note ? " · " + r.note : "")));
    row.append(
      details,
      button(t("change"), () => openEditor(i), "link"),
      button(
        "×",
        () => {
          profile().rules.splice(i, 1);
          closeEditor();
          rules();
          persist();
        },
        "danger link",
      ),
    );
    row.lastChild.setAttribute("aria-label", t("remove"));
    $("ruleList").append(row);
  });
}
function switchProfile(index) {
  closeEditor();
  state.index = index;
  $("name").value = "";
  persist();
  render();
}
async function historyView() {
  const { history = [] } = await api.storage.local.get("history");
  $("clear").disabled = !history.length;
  $("events").replaceChildren();
  if (!history.length) $("events").append(node("p", t("none")));
  for (const item of history) {
    const row = node("article", t("cat") + " " + (item.category + 1));
    row.append(node("small", new Date(item.date).toLocaleString(state.lang)));
    $("events").append(row);
  }
}
function controls() {
  $("home").inert = $("manage").inert = !!job;
  $("actions").hidden = !!job || view !== "home" || !$("grant").hidden;
  $("running").hidden = !job;
  $("pause").textContent = t(job?.hold ? "resume" : "pause");
  $("review").disabled = !!info.error;
  $("batch").disabled = !["choose", "empty", undefined].includes(info.error);
  status(job && ["home", "manage"].includes(view) ? null : reason);
}
function render() {
  const rtl = state.lang === "ur";
  document.documentElement.lang = state.lang;
  document.documentElement.dir = rtl ? "rtl" : "ltr";
  document.body.dataset.theme = state.theme;
  $("lang").textContent = rtl ? "EN" : "اردو";
  $("language").value = state.lang;
  list("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
  list("[data-ph]").forEach((el) => (el.placeholder = t(el.dataset.ph)));
  list("nav button").forEach((el) =>
    el.setAttribute("aria-pressed", String(el.dataset.t === view)),
  );
  list("section").forEach((el) => (el.hidden = el.id !== view));
  $("profile").replaceChildren();
  $("profiles").replaceChildren();
  state.profiles.forEach((p, i) => {
    $("profile").add(new Option(p.name, i, false, i === state.index));
    const b = button(p.name, () => switchProfile(i), "item");
    b.setAttribute("aria-pressed", String(i === state.index));
    $("profiles").append(b);
  });
  $("ratings").replaceChildren();
  const previous = $("override").value;
  $("override").replaceChildren();
  for (const key of Orbit.choices) {
    const label = node("label", "");
    const input = document.createElement("input");
    input.type = "radio";
    input.name = "rating";
    input.value = key;
    input.checked = profile().answer === key;
    input.onchange = () => {
      profile().answer = key;
      persist();
    };
    label.append(input, document.createTextNode(t(key)));
    $("ratings").append(label);
    $("override").add(new Option(t(key), key, false, key === previous));
  }
  $("note").value = profile().note;
  $("preset").checked = profile().preset;
  $("example").hidden = !profile().preset || !!profile().note;
  $("colors").replaceChildren();
  for (const theme of ["tide", "iris", "grove"]) {
    const b = button(
      t(theme),
      () => {
        state.theme = theme;
        persist();
        render();
      },
      "item",
    );
    b.dataset.theme = theme;
    b.setAttribute("aria-pressed", String(theme === state.theme));
    $("colors").append(b);
  }
  rules();
  historyView();
  controls();
}
list("nav button").forEach(
  (el) =>
    (el.onclick = () => {
      view = el.dataset.t;
      render();
      document.querySelector("main").scrollTop = 0;
    }),
);
$("profile").onchange = (e) => switchProfile(Number(e.target.value));
$("lang").onclick = () => {
  state.lang = state.lang === "ur" ? "en" : "ur";
  persist();
  render();
};
$("language").onchange = (e) => {
  state.lang = e.target.value;
  persist();
  render();
};
$("note").oninput = $("preset").onchange = () => {
  profile().note = $("note").value;
  profile().preset = $("preset").checked;
  $("example").hidden = !profile().preset || !!profile().note;
  persist();
};
$("add").onclick = () => openEditor();
$("close").onclick = closeEditor;
$("editor").onsubmit = (e) => {
  e.preventDefault();
  const key = $("match").value.trim();
  if (!key || (edit < 0 && profile().rules.length >= 80))
    return status("invalid", true);
  const rule = {
    kind: $("kind").value,
    key,
    answer: $("override").value,
    number: Number($("number").value),
    note: $("remark").value,
  };
  profile().rules.splice(
    edit < 0 ? profile().rules.length : edit,
    edit < 0 ? 0 : 1,
    rule,
  );
  closeEditor();
  rules();
  persist();
};
for (const op of ["create", "copy", "rename"])
  $(op).onclick = () => {
    const name = $("name").value.trim();
    if (
      !name ||
      state.profiles.some((p) => p.name.toLowerCase() === name.toLowerCase()) ||
      (op !== "rename" && state.profiles.length >= 20)
    )
      return status("badName", true);
    if (op === "rename") profile().name = name;
    else
      state.profiles.push(
        op === "copy"
          ? { ...structuredClone(profile()), name }
          : Orbit.blank(name),
      );
    switchProfile(op === "rename" ? state.index : state.profiles.length - 1);
  };
$("remove").onclick = () => {
  if (state.profiles.length < 2) return status("last", true);
  promptUser(t("remove") + " “" + profile().name + "”?", t("remove"), () => {
    state.profiles.splice(state.index, 1);
    switchProfile(0);
  });
};
$("clear").onclick = () =>
  promptUser(t("clear") + "?", t("clear"), async () => {
    await api.storage.local.remove("history");
    historyView();
  });
$("export").onclick = () => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }),
  );
  link.download = "orbit-profiles.json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 3000);
};
$("import").onclick = () => $("file").click();
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    if (file.size > 8000000) throw Error();
    const imported = Orbit.validate(JSON.parse(await file.text()));
    promptUser(t("replace"), t("import"), async () => {
      if (job) return;
      const old = state;
      state = imported;
      if (!(await persist())) state = old;
      closeEditor();
      render();
    });
  } catch {
    status("invalid", true);
  }
};
async function inspect() {
  $("grant").hidden = await api.permissions.contains(scope);
  [tab] = await api.tabs.query({ active: true, currentWindow: true });
  if (Orbit.route(tab?.url) < 0) info = { error: "off" };
  else
    try {
      info = (await api.tabs.sendMessage(tab.id, { op: "inspect" })) || {
        error: "refresh",
      };
    } catch {
      info = { error: "refresh" };
    }
  controls();
}
$("grant").onclick = async () => {
  await api.permissions.request(scope);
  await inspect();
};
$("review").onclick = async () => {
  try {
    if (!(await persist())) return;
    const result = await api.tabs.sendMessage(tab.id, {
      op: "review",
      settings: state,
    });
    if (result?.count) window.close();
    else status(result?.error || "error", true);
  } catch {
    status("refresh");
  }
};
$("batch").onclick = () =>
  promptUser(t("ask") + " · " + profile().name, t("confirm"), async () => {
    if ((await persist()) && (await post("start", { tab: tab.id })))
      window.close();
    else status("error");
  });
$("pause").onclick = () => post("pause");
$("stop").onclick = () => post("stop");
async function sync() {
  ({ batch: job, reason } = await api.storage.session.get(["batch", "reason"]));
  controls();
  if (!job) {
    await inspect();
    if (reason) status(reason, true);
  }
}
api.storage.onChanged.addListener((changes, area) => {
  if (area === "session") sync();
  if (changes.history) historyView();
});
async function init() {
  const stored = await api.storage.local.get("settings");
  if (stored.settings) state = Orbit.validate(stored.settings);
  render();
  await sync();
}
init().catch(() => status("error"));
