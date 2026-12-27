import { migrate } from "./extras";
import { lock, unlock } from "./lock";
import { openDB } from "idb";
import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import {
  blank,
  valid,
  today,
  activities,
  states,
  observed,
  domains,
  type Data,
} from "./model";
import milestones from "./data/milestones.json";
import books from "./data/books.json";
import songs from "./data/songs.json";
const db = () =>
  openDB("paradise", 2, {
    upgrade(d, old) {
      if (old < 1) d.createObjectStore("family");
      if (old < 2) d.createObjectStore("metadata");
    },
  });
let revision = 0;
export async function read() {
  const d = await db();
  try {
    const tx = d.transaction(["family", "metadata"]);
    const [result, v] = await Promise.all([
      tx.objectStore("family").get("current"),
      tx.objectStore("metadata").get("revision"),
    ]);
    revision = v || 0;
    if (!result) return blank();
    // The initial layout used Blob. Rewrite it as binary on the next successful transaction.
    for (const [id, image] of Object.entries<any>(result.images)) {
      if (id !== result.avatar && !result.entries.some((e) => e.image === id)) {
        delete result.images[id];
        continue;
      }
      if (image instanceof Blob) continue;
      assert(image.bytes instanceof ArrayBuffer);
      result.images[id] = new Blob([image.bytes], { type: image.type });
    }
    return check(result);
  } finally {
    d.close();
  }
}
export async function save(s: Data) {
  const refs = new Set([s.avatar, ...s.entries.map((e) => e.image)]);
  s.images = Object.fromEntries(
    Object.entries(s.images).filter(([id]) => refs.has(id)),
  );
  check(s);
  const images = Object.fromEntries(
    await Promise.all(
      Object.entries(s.images).map(async ([id, blob]) => [
        id,
        { type: blob.type, bytes: await blob.arrayBuffer() },
      ]),
    ),
  );
  const dbh = await db();
  try {
    const tx = dbh.transaction(["family", "metadata"], "readwrite");
    const meta = tx.objectStore("metadata");
    if (((await meta.get("revision")) || 0) !== revision)
      throw Error("conflict");
    await Promise.all([
      tx.objectStore("family").put({ ...s, images }, "current"),
      meta.put(revision + 1, "revision"),
      tx.done,
    ]);
    revision++;
  } finally {
    dbh.close();
  }
}
function assert(ok: unknown) {
  if (!ok) throw Error("数据不完整或格式错误");
}
function check(s: Data) {
  migrate(s);
  const str = (...v: unknown[]) => v.every((x) => typeof x === "string");
  const obj = (x: unknown) =>
    x && Object.getPrototypeOf(x) === Object.prototype;
  const ids = [...activities, ...books, ...songs].map((a) => a.id);
  assert(
    str(s.name, s.birth, s.sex, s.avatar) &&
      ["", "男", "女"].includes(s.sex) &&
      (!s.birth || (valid(s.birth) && s.birth <= today())) &&
      obj(s.images) &&
      obj(s.plans) &&
      obj(s.plays),
  );
  assert(
    Array.isArray(s.pref) &&
      s.pref.every((x) => domains.includes(x)) &&
      Array.isArray(s.fav) &&
      s.fav.every((x) => ids.includes(x)),
  );
  assert(
    Array.isArray(s.entries) &&
      new Set(s.entries.map((e) => e.id)).size === s.entries.length,
  );
  for (const e of s.entries) {
    assert(
      str(
        e.id,
        e.kind,
        e.title,
        e.body,
        e.tags,
        e.image,
        e.mid,
        e.status,
        e.time,
      ) &&
        valid(e.date) &&
        ["日记", "第一次", "测量", "观察"].includes(e.kind),
    );
    assert(
      [e.h, e.w].every(Number.isFinite) &&
        (e.kind !== "测量" || (e.h > 0 && e.w > 0)),
    );
    if (e.kind === "观察")
      assert(
        observed.includes(e.status) && milestones.some((m) => m.id === e.mid),
      );
  }
  for (const [d, list] of Object.entries(s.plans))
    assert(
      valid(d) &&
        Array.isArray(list) &&
        list.every((id) => activities.some((a) => a.id === id)),
    );
  for (const [k, p] of Object.entries(s.plays))
    assert(
      valid(k.slice(0, 10)) &&
        activities.some((a) => a.id === k.slice(10)) &&
        states.includes(p.status) &&
        Number.isInteger(p.step) &&
        p.step >= 0 &&
        p.step < 3 &&
        str(p.note, p.reaction),
    );
  const refs = new Set(
    [s.avatar, ...s.entries.map((e) => e.image)].filter(Boolean),
  );
  assert(refs.size === Object.keys(s.images).length);
  for (const id of refs)
    assert(
      /^[a-f0-9-]{36}$/.test(id) &&
        s.images[id] instanceof Blob &&
        /^image\/(png|jpeg|webp)$/.test(s.images[id].type),
    );
  return s;
}
async function digest(b: Uint8Array) {
  return Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(b))),
  ).join("-");
}
export async function photo(file: Blob) {
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type))
    throw Error("请选用 PNG、JPEG 或 WebP 图片");
  const url = URL.createObjectURL(file);
  try {
    const im = new Image();
    im.src = url;
    await im.decode();
  } catch {
    throw Error("图片无法读取");
  } finally {
    URL.revokeObjectURL(url);
  }
  return file;
}
// Device-only metadata, independent of the family snapshot and backup format.
const exportKey = "paradise.lastExport",
  hideKey = "paradise.reminderDismissed";
export function resetReminder() {
  try {
    localStorage.removeItem(exportKey);
    localStorage.removeItem(hideKey);
  } catch {}
  window.dispatchEvent(new Event("backup-change"));
}
export function dismissReminder(date: string) {
  try {
    localStorage.setItem(hideKey, date);
  } catch {}
}
export function backupDue(s: Data, date: string) {
  const records = s.entries.filter((e) => e.kind !== "观察");
  if (!records.length) return false;
  let last = "",
    hidden = "";
  try {
    last = localStorage.getItem(exportKey) || "";
    hidden = localStorage.getItem(hideKey) || "";
  } catch {}
  const first = records.reduce((min, e) => (e.date < min ? e.date : min), date);
  return (
    hidden !== date &&
    Date.parse(date) - Date.parse(last || first) >= 30 * 86400000
  );
}
export async function exportFile(s: Data, zip: boolean, password = "") {
  const files: Record<string, Uint8Array> = {
    "images/": new Uint8Array(),
    "media/": new Uint8Array(),
  };
  const images = {};
  for (const [id, b] of Object.entries(s.images)) {
    const bytes = new Uint8Array(await b.arrayBuffer());
    images[id] = {
      type: b.type,
      hash: await digest(bytes),
      data: zip
        ? ""
        : await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(String(r.result).split(",")[1]);
            r.onerror = reject;
            r.readAsDataURL(b);
          }),
    };
    files["images/" + id] = bytes;
  }
  const data = { ...s, images };
  files["backup.json"] = strToU8(JSON.stringify(data));
  const manifest = {
    version: 2,
    hash: await digest(files["backup.json"]),
    count: s.entries.length,
  };
  files["manifest.json"] = strToU8(JSON.stringify(manifest));
  if (
    zip &&
    Object.values(files).reduce((n, v) => n + v.byteLength, 0) >= 1024 ** 3
  )
    throw Error("ZIP 超出容量");
  let payload = zip
    ? zipSync(files, { level: 0 })
    : strToU8(JSON.stringify({ manifest, data }));
  if (password) {
    const encrypted = await lock(payload, password);
    payload = zip
      ? zipSync({ "encrypted.json": encrypted }, { level: 0 })
      : encrypted;
  }
  const url = URL.createObjectURL(new Blob([new Uint8Array(payload)]));
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "baby-growth-backup-" +
    today().replaceAll("-", "") +
    (zip ? ".zip" : ".json");
  a.click();
  try {
    localStorage.setItem(exportKey, today());
    localStorage.removeItem(hideKey);
  } catch {}
  window.dispatchEvent(new Event("backup-change"));
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export async function restore(f: File, password = "") {
  const zip = /\.zip$/i.test(f.name);
  if (!zip && !/\.json$/i.test(f.name)) throw Error("仅支持 ZIP / JSON");
  let total = 0;
  const unpack = (b: Uint8Array) =>
    unzipSync(b, {
      filter: (x) => {
        total += x.originalSize;
        assert(total < 1024 ** 3);
        return true;
      },
    });
  let bytes: Uint8Array = new Uint8Array(await f.arrayBuffer());
  let files = zip ? unpack(bytes) : {};
  if (zip && files["encrypted.json"]) {
    total = 0;
    files = unpack(await unlock(files["encrypted.json"], password));
  } else if (!zip && JSON.parse(strFromU8(bytes)).encrypted)
    bytes = await unlock(bytes, password);
  const { manifest, data } = zip
    ? {
        manifest: JSON.parse(strFromU8(files["manifest.json"])),
        data: JSON.parse(strFromU8(files["backup.json"])),
      }
    : JSON.parse(strFromU8(bytes));
  if (![1, 2].includes(manifest.version) || data.version !== manifest.version)
    throw Error("不兼容的数据版本");
  assert(
    (await digest(strToU8(JSON.stringify(data)))) === manifest.hash &&
      data.entries.length === manifest.count,
  );
  for (const id of Object.keys(data.images)) {
    const m = data.images[id],
      b = zip
        ? files["images/" + id]
        : Uint8Array.from(atob(m.data), (c) => c.charCodeAt(0));
    assert(b && (await digest(b)) === m.hash);
    data.images[id] = await photo(
      new Blob([new Uint8Array(b)], { type: m.type }),
    );
  }
  return check(data);
}
