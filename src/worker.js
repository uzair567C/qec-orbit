// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
// The build prepends model.js. Session state belongs to just one tab.
const api = globalThis.browser ?? chrome;
const session = api.storage.session;
const local = api.storage.local;
const fromPanel = (sender) => sender.url === api.runtime.getURL("panel.html");
const idle = async (reason = "") => {
  await session.remove("batch");
  await session.set({ reason });
  return true;
};
function signal(batch, phase) {
  // A navigating page may already be gone. The next one reads session state.
  api.tabs
    .sendMessage?.(batch.tab, { op: "progress", id: batch.id, phase })
    .catch(() => {});
}
async function dispatch(msg, sender) {
  const panel = fromPanel(sender);
  const { batch } = await session.get("batch");
  if (panel && msg.op === "start") {
    if (batch) return false;
    const tab = await api.tabs.get(msg.tab);
    if (Orbit.route(tab.url) < 0) return false;
    const settings = Orbit.validate((await local.get("settings")).settings);
    const job = {
      id: crypto.randomUUID(),
      tab: tab.id,
      step: 0,
      seen: [],
      hold: false,
      profile: settings.profiles[settings.index],
      lang: settings.lang,
      created: Date.now(),
    };
    await session.set({ batch: job, reason: "" });
    try {
      await api.tabs.update(tab.id, {
        url: new URL(Orbit.pages[0], tab.url).href,
      });
    } catch {
      await idle("error");
      return false;
    }
    return true;
  }
  if (
    !batch ||
    (!panel && (sender.tab?.id !== batch.tab || sender.frameId !== 0))
  )
    return null;
  if (Date.now() - batch.created > 45 * 60000) {
    await idle("expired");
    return null;
  }
  if (panel && msg.op === "pause") {
    batch.hold = !batch.hold;
    signal(batch, batch.hold ? "paused" : "running");
  } else if (panel && msg.op === "stop") {
    signal(batch, "stopped");
    return idle("stopped");
  } else if (msg.op === "status") return batch;
  else if (msg.job !== batch.id) return false;
  else if (msg.op === "halt") return idle(msg.reason);
  else if (Orbit.route(sender.url) !== batch.step) return false;
  else if (msg.op === "reserve") {
    if (batch.hold || batch.pending || batch.seen.includes(msg.key))
      return false;
    batch.pending = { key: msg.key, at: Date.now() };
  } else if (msg.op === "receipt") {
    if (!batch.pending || Date.now() - batch.pending.at > 60000) return false;
    batch.seen.push(batch.pending.key);
    delete batch.pending;
    const { history = [] } = await local.get("history");
    await local.set({
      history: [{ date: Date.now(), category: batch.step }, ...history].slice(
        0,
        100,
      ),
    });
  } else if (msg.op === "next") {
    if (batch.hold || batch.pending) return false;
    if (++batch.step === Orbit.pages.length) return idle("complete");
  } else return false;
  await session.set({ batch });
  return true;
}
// Serialize changes, including toolbar clicks during slow portal responses.
let queue = Promise.resolve();
function run(fn) {
  const next = queue.then(fn);
  queue = next.catch(() => {});
  return next;
}
chrome.runtime.onMessage.addListener((message, sender, reply) => {
  run(() => dispatch(message, sender)).then(reply, () => reply(false));
  return true;
});
function left(id) {
  run(async () => {
    if ((await session.get("batch")).batch?.tab === id) await idle("stopped");
  });
}
api.tabs.onRemoved.addListener(left);
api.tabs.onUpdated.addListener((id, change) => {
  if (change.url && Orbit.route(change.url) < 0) left(id);
});
