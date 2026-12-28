const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const model = require("../src/model.js");
const page = model.site + "/QEC/p1.aspx";
test("only recognized HTTPS evaluation pages pass", () => {
  assert.equal(model.route(page + "?a=1"), 0);
  assert.equal(model.route(model.site + "/qEc/P10.ASPX"), 1);
  for (const url of [
    "https://example.org/QEC/p1.aspx",
    page.replace("https:", "http:"),
    page + "/login",
    page.replace("p1", "login"),
    "invalid",
  ])
    assert.equal(model.route(url), -1);
});
test("default profile is local and preset comments are opt-in", () => {
  const data = model.initial();
  assert.equal(data.profiles[0].preset, false);
  assert.deepEqual(model.validate(JSON.parse(JSON.stringify(data))), data);
});
test("profile import drops unknown properties and rejects malformed records", () => {
  const base = model.initial();
  assert.deepEqual(model.validate({ ...base, history: ["private"] }), base);
  for (const change of [
    { index: -1 },
    { index: "0" },
    { profiles: [] },
    { profiles: [model.blank("X"), model.blank("x")] },
    { theme: "custom" },
    { lang: "invalid" },
    { schema: 1 },
  ]) {
    assert.throws(() => model.validate({ ...base, ...change }));
  }
  for (const change of [
    { answer: "Z" },
    { preset: 1 },
    { rules: [{}] },
    { name: " " },
    { note: "x".repeat(1001) },
  ]) {
    assert.throws(() =>
      model.validate({
        ...base,
        profiles: [{ ...base.profiles[0], ...change }],
      }),
    );
  }
});
test("rule priority respects course, teacher, text and question number", () => {
  const p = model.blank("Seminar");
  p.rules = [
    { kind: "course", key: "physics", number: 0, answer: "A", note: "Lab" },
    { kind: "teacher", key: "Khan", number: 2, answer: "C", note: "" },
    {
      kind: "question",
      key: "explain",
      number: 0,
      answer: "D",
      note: "Feedback",
    },
  ];
  const context = {
    teacher: "Dr Khan",
    course: "PHYSICS I",
    number: 2,
    question: "Timing",
  };
  assert.deepEqual(model.decide(p, context), { answer: "C", note: "Lab" });
  assert.equal(model.decide(p, { ...context, number: 1 }).answer, "A");
  assert.deepEqual(model.decide(p, { ...context, question: "Explains well" }), {
    answer: "D",
    note: "Feedback",
  });
});
test("map by labels even when reversed and fail closed on unknown scales", () => {
  const options = ["D", "C", "B", "A"].map((value) => ({ value, label: "" }));
  assert.deepEqual(model.mapping(options), ["D", "C", "B", "A"]);
  assert.equal(model.mapping(options.slice(1)), null);
  assert.equal(model.mapping(options.concat(options)), null);
  assert.equal(model.mapping(options.map((o) => ({ ...o, value: "1" }))), null);
  assert.deepEqual(
    model.mapping(
      ["Agree", "Disagree", "Strongly disagree", "Strongly agree"].map(
        (label) => ({ label, value: "1" }),
      ),
    ),
    ["B", "C", "D", "A"],
  );
});
function worker() {
  const storage = (values) => ({
    values,
    async get(k) {
      return { [k]: structuredClone(values[k]) };
    },
    async set(changes) {
      Object.assign(values, structuredClone(changes));
    },
    async remove(k) {
      delete values[k];
    },
  });
  const session = storage({}),
    local = storage({ settings: model.initial() });
  const noop = { addListener() {} };
  const chrome = {
    runtime: { getURL: (x) => x, onMessage: noop },
    storage: { session, local },
    tabs: {
      onRemoved: noop,
      onUpdated: noop,
      get: async (id) => ({ id, url: page }),
      update: async () => {},
    },
  };
  const context = vm.createContext({
    chrome,
    URL,
    crypto: webcrypto,
    Orbit: model,
  });
  vm.runInContext(fs.readFileSync("src/worker.js", "utf8"), context);
  const ui = (op) => context.dispatch({ op, tab: 3 }, { url: "panel.html" });
  const portal = (op, data = {}, id = 3) =>
    context.dispatch(
      { op, job: session.values.batch?.id, ...data },
      { url: page, frameId: 0, tab: { id } },
    );
  return { ui, portal, session, local };
}
test("only the initiating tab may reserve and acknowledge an evaluation once", async () => {
  const { ui, portal, local } = worker();
  assert.equal(await ui("start"), true);
  assert.equal(await portal("status", {}, 4), null);
  assert.equal(await portal("receipt"), false);
  assert.equal(await portal("reserve", { key: "course" }), true);
  assert.equal(await portal("reserve", { key: "course" }), false);
  assert.equal(await portal("next"), false);
  assert.equal(await portal("receipt"), true);
  assert.equal(await portal("reserve", { key: "course" }), false);
  assert.equal(local.values.history.length, 1);
  assert.deepEqual(Object.keys(local.values.history[0]).sort(), [
    "category",
    "date",
  ]);
});
test("pause, resume, stale runs and cancellation", async () => {
  const { ui, portal, session } = worker();
  await ui("start");
  await ui("pause");
  assert.equal(await portal("reserve", { key: "test" }), false);
  assert.equal(await portal("next"), false);
  await ui("pause");
  assert.equal(await portal("next", { job: "old" }), false);
  assert.equal(await portal("next"), true);
  await ui("stop");
  assert.equal(session.values.batch, undefined);
  assert.equal(await portal("status"), null);
});
test("dialog bridge blocks only timely positive acknowledgements", () => {
  let shown = 0,
    stamp = null;
  const events = [];
  const ctx = {
    window: {
      alert() {
        shown++;
      },
    },
    location: { pathname: "/QEC/p1.aspx" },
    sessionStorage: {
      getItem: () => stamp,
      removeItem() {
        stamp = null;
      },
    },
    document: { dispatchEvent: (e) => events.push(e.type) },
    Event,
  };
  vm.runInNewContext(fs.readFileSync("src/receipt.js", "utf8"), ctx);
  ctx.window.alert("Saved successfully");
  stamp = Date.now();
  ctx.window.alert("Not saved successfully");
  stamp = Date.now();
  ctx.window.alert("Form has been saved successfully");
  assert.equal(shown, 2);
  assert.deepEqual(events, ["orbit:problem", "orbit:receipt"]);
});
test("browser packages have scoped permissions and the same main scripts", () => {
  for (const name of ["chrome", "firefox"]) {
    const dir = "dist/" + name + "/";
    const m = JSON.parse(fs.readFileSync(dir + "manifest.json"));
    assert.deepEqual(m.permissions, ["storage"]);
    assert.deepEqual(m.host_permissions, [model.site + "/*"]);
    assert.equal(m.version, require("../package.json").version);
    for (const entry of m.content_scripts) {
      assert.equal(entry.matches.length, 8);
      for (const pattern of entry.matches)
        assert.equal(pattern.toLowerCase(), model.site + "/qec/*");
      for (const file of entry.js) assert(fs.existsSync(dir + file));
    }
    for (const file of Object.values(m.icons))
      assert(fs.existsSync(dir + file));
  }
});

test("Select is not a fifth rating, even with numeric radio values", () => {
  const rows = ["Select", "A", "B", "C", "D"].map((label, i) => ({
    label,
    value: String(i),
  }));
  assert.deepEqual(
    model.ratingGroup(rows),
    ["A", "B", "C", "D"].map((key, i) => ({ index: i + 1, key })),
  );
  assert.deepEqual(model.mapping(rows.slice(1)), model.choices);
  assert.deepEqual(model.mapping(rows.reverse()), ["D", "C", "B", "A"]);
});
test("checked placeholder does not conflict with a batch, but a real answer does", () => {
  const rows = ["Select", "A", "B", "C", "D"].map((value, i) => ({
    label: "",
    value,
    checked: i === 0,
  }));
  const answers = model.ratingGroup(rows).map((r) => rows[r.index]);
  assert.equal(
    answers.some((r) => r.checked),
    false,
  );
  rows[3].checked = true;
  assert.equal(
    answers.some((r) => r.checked && r !== answers[0]),
    true,
  );
});
test("ambiguous extra choices and duplicated ratings are rejected", () => {
  const rows = ["A", "B", "C", "D"].map((value) => ({ label: "", value }));
  for (const label of ["Neutral", "N/A", "E", "", "Select a rating"])
    assert.equal(model.ratingGroup([{ label, value: "0" }, ...rows]), null);
  assert.equal(
    model.ratingGroup([{ label: "Select" }, ...rows.slice(1)]),
    null,
  );
  assert.equal(model.ratingGroup([rows[0], ...rows.slice(0, 3)]), null);
});
