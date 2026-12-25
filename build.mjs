// SPDX-FileCopyrightText: 2026 M.UZAIR (github.com/uzair567C)
// SPDX-License-Identifier: MIT
// Reproducible offline build. Only ship extension files in the allowlist.
import fs from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const { version } = JSON.parse(fs.readFileSync("package.json"));
const origin = "https://portals.au.edu.pk";
const matches = [..."01234567"].map(
  (n) =>
    origin +
    "/" +
    [..."qec"].map((c, i) => (n & (1 << i) ? c.toUpperCase() : c)).join("") +
    "/*",
);
const icons = Object.fromEntries(
  [16, 32, 48, 128].map((s) => [s, "orbit" + s + ".png"]),
);
const common = {
  manifest_version: 3,
  name: "QEC Orbit",
  version,
  author: "M.UZAIR",
  description:
    "Prepare and review Air University course evaluations with local profiles, exceptions and optional batch submission.",
  homepage_url: "https://github.com/uzair567c/qec-orbit",
  permissions: ["storage"],
  host_permissions: [origin + "/*"],
  action: {
    default_popup: "panel.html",
    default_title: "QEC Orbit",
    default_icon: icons,
  },
  icons,
  content_scripts: [
    { matches, js: ["receipt.js"], world: "MAIN", run_at: "document_start" },
    { matches, js: ["model.js", "portal.js"], run_at: "document_start" },
  ],
};
const browsers = {
  chrome: {
    minimum_chrome_version: "120",
    background: { service_worker: "worker.js" },
  },
  firefox: {
    background: { scripts: ["worker.js"] },
    browser_specific_settings: {
      gecko: {
        id: "qec-orbit@uzair567c.github.io",
        strict_min_version: "140.0",
        data_collection_permissions: { required: ["none"] },
      },
      gecko_android: { strict_min_version: "142.0" },
    },
  },
};
const bin = Buffer.concat;
function be(x) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(x);
  return b;
}
function chunk(tag, data) {
  const bytes = bin([Buffer.from(tag), data]);
  return bin([be(data.length), bytes, be(crc32(bytes))]);
}
// Original orbital Q mark, supersampled at each toolbar size.
function icon(size) {
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      let sum = [0, 0, 0],
        count = 0;
      for (let a = 0; a < 4; a++)
        for (let b = 0; b < 4; b++) {
          const x = ((i + (a + 0.5) / 4) / size) * 100 - 50,
            y = ((j + (b + 0.5) / 4) / size) * 100 - 50;
          if (
            Math.hypot(
              Math.max(0, Math.abs(x) - 26),
              Math.max(0, Math.abs(y) - 26),
            ) > 24
          )
            continue;
          const ring = Math.abs(Math.hypot(x + 3, y + 2) - 26) < 5.5;
          const tail = Math.abs(x - y) < 7 && x + y > 22 && x + y < 64;
          const color =
            Math.hypot(x - 24, y + 24) < 9
              ? [255, 198, 144]
              : ring || tail
                ? [128, 233, 210]
                : [19, 28, 46];
          color.forEach((v, k) => (sum[k] += v));
          count++;
        }
      const p = j * (4 * size + 1) + 1 + i * 4;
      if (count)
        rows.set(
          [
            ...sum.map((v) => Math.round(v / count)),
            Math.round((255 * count) / 16),
          ],
          p,
        );
    }
  return bin([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", bin([be(size), be(size), Buffer.from([8, 6, 0, 0, 0])])),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
// Stored ZIP entries, fixed timestamps. All names are ASCII.
function fields(...values) {
  return bin(
    values.map((v) => {
      const b = Buffer.alloc(Array.isArray(v) ? 4 : 2);
      b.writeUIntLE(Number(v), 0, b.length);
      return b;
    }),
  );
}
function zip(files) {
  const body = [],
    directory = [];
  let offset = 0;
  for (const [name, bytes] of Object.entries(files)) {
    const common = fields(
      20,
      0,
      0,
      0,
      33,
      [crc32(bytes)],
      [bytes.length],
      [bytes.length],
      name.length,
      0,
    );
    const entry = bin([fields([0x04034b50]), common, Buffer.from(name), bytes]);
    body.push(entry);
    directory.push(
      bin([
        fields([0x02014b50], 20),
        common,
        fields(0, 0, 0, [0], [offset]),
        Buffer.from(name),
      ]),
    );
    offset += entry.length;
  }
  const index = bin(directory),
    n = body.length;
  return bin([
    ...body,
    index,
    fields([0x06054b50], 0, 0, n, n, [index.length], [offset], 0),
  ]);
}
for (const [target, specific] of Object.entries(browsers)) {
  const dir = "dist/" + target;
  fs.mkdirSync(dir, { recursive: true });
  const files = {
    "LICENSE.txt": fs.readFileSync("LICENSE"),
    "AUTHORS.md": fs.readFileSync("AUTHORS.md"),
    "manifest.json": Buffer.from(
      JSON.stringify({ ...common, ...specific }, null, 2),
    ),
  };
  for (const name of [
    "model.js",
    "worker.js",
    "portal.js",
    "receipt.js",
    "panel.html",
    "panel.js",
    "panel.css",
    "language.js",
    "sky.svg",
  ]) {
    files[name] = fs.readFileSync("src/" + name);
  }
  files["worker.js"] = bin([
    files["model.js"],
    Buffer.from("\n"),
    files["worker.js"],
  ]);
  for (const [size, name] of Object.entries(icons))
    files[name] = icon(Number(size));
  for (const [name, data] of Object.entries(files))
    fs.writeFileSync(dir + "/" + name, data);
  const archive = zip(files);
  fs.writeFileSync(
    "dist/qec-orbit-" + target + "-" + version + ".zip",
    archive,
  );
  if (target === "firefox")
    fs.writeFileSync("dist/qec-orbit-" + version + "-unsigned.xpi", archive);
  console.log(target, version, archive.length, "bytes");
}
