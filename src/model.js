// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
// Shared pure functions. No browser permissions or DOM required.
globalThis.Orbit = (() => {
  const pages = ["p1.aspx", "p10.aspx", "p10a_learning_online_form.aspx"];
  const site = "https://portals.au.edu.pk";
  function route(link) {
    try {
      const url = new URL(link);
      const match = /^\/qec\/([^/]+)$/i.exec(url.pathname);
      if (url.origin !== site || !match) return -1;
      return pages.indexOf(match[1].toLowerCase());
    } catch {
      return -1;
    }
  }
  const choices = ["A", "B", "C", "D"];
  const blank = (name) => ({
    name,
    answer: "B",
    note: "",
    preset: false,
    rules: [],
  });
  const initial = () => ({
    schema: 2,
    theme: "tide",
    lang: "en",
    index: 0,
    profiles: [blank("Default")],
  });
  function validate(data) {
    const fail = () => {
      throw Error("Invalid Orbit profile file");
    };
    const check = (v, allowed) => (allowed.includes(v) ? v : fail());
    const text = (s, n) =>
      typeof s === "string" && s.length <= n ? s : fail();
    const names = new Set();
    if (
      data?.schema !== 2 ||
      !Array.isArray(data.profiles) ||
      !data.profiles.length ||
      data.profiles.length > 20 ||
      !Number.isInteger(data.index) ||
      !data.profiles[data.index]
    )
      fail();
    return {
      schema: 2,
      theme: check(data.theme, ["tide", "iris", "grove"]),
      lang: check(data.lang, ["en", "ur"]),
      index: data.index,
      profiles: data.profiles.map((p) => {
        const name = text(p.name, 40).trim();
        if (
          !name ||
          names.has(name.toLowerCase()) ||
          !Array.isArray(p.rules) ||
          p.rules.length > 80
        )
          fail();
        names.add(name.toLowerCase());
        return {
          name,
          answer: check(p.answer, choices),
          note: text(p.note, 1000),
          preset: check(p.preset, [true, false]),
          rules: p.rules.map((r) => {
            const key = text(r.key, 100).trim();
            if (
              !key ||
              !Number.isInteger(r.number) ||
              r.number < 0 ||
              r.number > 200
            )
              fail();
            return {
              kind: check(r.kind, ["teacher", "course", "question"]),
              key,
              number: r.number,
              answer: check(r.answer, choices),
              note: text(r.note, 500),
            };
          }),
        };
      }),
    };
  }
  function decide(profile, context) {
    const hits = profile.rules.filter(
      (r) =>
        (context[r.kind] || "").toLowerCase().includes(r.key.toLowerCase()) &&
        (!r.number || r.number === context.number),
    );
    return {
      answer: hits.at(-1)?.answer || profile.answer,
      note: hits.filter((r) => r.note).at(-1)?.note || profile.note,
    };
  }
  // Keep the original indexes. QEC can preselect a non-answer labeled Select.
  function ratingGroup(options) {
    if (![4, 5].includes(options.length)) return null;
    const labels = ["strongly agree", "agree", "disagree", "strongly disagree"];
    const ratings = [];
    for (const [index, option] of options.entries()) {
      const label = String(option.label || "")
        .trim()
        .toLowerCase()
        .replace(/\s+/g, " ");
      const value = String(option.value ?? "")
        .trim()
        .toUpperCase();
      if (/^(?:-+\s*)?select(?:\s*-+)?$/i.test(label || value)) continue;
      const words = label.replace(/^[a-d][.) -]+/, "");
      const key =
        choices[labels.indexOf(words)] ||
        (/^[a-d]$/i.test(label) ? label.toUpperCase() : value);
      if (!choices.includes(key) || ratings.some((r) => r.key === key))
        return null;
      ratings.push({ index, key });
    }
    return ratings.length === 4 ? ratings : null;
  }
  function mapping(options) {
    return ratingGroup(options)?.map((r) => r.key) ?? null;
  }
  return {
    pages,
    site,
    route,
    choices,
    blank,
    initial,
    validate,
    decide,
    mapping,
    ratingGroup,
  };
})();
if (typeof module === "object") module.exports = globalThis.Orbit;
