import { strToU8, strFromU8 } from "fflate";
function encode(bytes: Uint8Array) {
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function decode(s: string) {
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
async function derive(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: new Uint8Array(salt),
      iterations: 600000,
    },
    key,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function lock(bytes: Uint8Array, password: string) {
  if (password.length < 8) throw Error("加密密码至少八位");
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await derive(password, salt),
    new Uint8Array(bytes),
  );
  return strToU8(
    JSON.stringify({
      encrypted: 1,
      salt: encode(salt),
      iv: encode(iv),
      body: encode(new Uint8Array(cipher)),
    }),
  );
}
export async function unlock(bytes: Uint8Array, password: string) {
  const x = JSON.parse(strFromU8(bytes));
  if (x.encrypted !== 1) throw Error("未知加密格式");
  try {
    return new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: decode(x.iv) },
        await derive(password, decode(x.salt)),
        decode(x.body),
      ),
    );
  } catch {
    throw Error("密码错误或备份损坏");
  }
}
