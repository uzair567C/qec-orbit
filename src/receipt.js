// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
// Bridge only the portal's save confirmation. Preserve every other dialog.
(() => {
  if (
    !/^\/qec\/(?:p1|p10|p10a_learning_online_form)\.aspx$/i.test(
      location.pathname,
    )
  )
    return;
  const native = window.alert;
  window.alert = function (value) {
    let stamp;
    try {
      stamp = Number(sessionStorage.getItem("orbit:awaiting"));
    } catch {}
    const age = Date.now() - stamp;
    if (
      age >= 0 &&
      age < 60000 &&
      /\bsaved successfully\b/i.test(String(value)) &&
      !/\b(?:not|never|error|failed|unsuccessful)\b/i.test(String(value))
    ) {
      sessionStorage.removeItem("orbit:awaiting");
      document.dispatchEvent(new Event("orbit:receipt"));
      return;
    }
    if (age >= 0 && age < 60000)
      document.dispatchEvent(new Event("orbit:problem"));
    return native.call(window, value);
  };
})();
