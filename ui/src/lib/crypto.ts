// ed25519 keys, SPKI encoding and account ids, all in pure JS (@noble) so every browser behaves the same.
import * as ed from "@noble/ed25519";
import { sha256 } from "@noble/hashes/sha2";
import { sha512 } from "@noble/hashes/sha2";
import { bytesToHex, hexToBytes, utf8ToBytes } from "@noble/hashes/utils";

ed.etc.sha512Sync = (...m) => sha512(ed.etc.concatBytes(...m));

export { bytesToHex, hexToBytes, utf8ToBytes };

const SPKI_PREFIX = hexToBytes("302a300506032b6570032100");

export const b64 = (u: Uint8Array) => { let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s); };
export const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export const sha256hex = (data: string | Uint8Array) => bytesToHex(sha256(typeof data === "string" ? utf8ToBytes(data) : data));

export function spkiFromPub(pub: Uint8Array): Uint8Array {
  const out = new Uint8Array(SPKI_PREFIX.length + 32);
  out.set(SPKI_PREFIX); out.set(pub, SPKI_PREFIX.length);
  return out;
}

export function pubFromSpki(spki: Uint8Array): Uint8Array | null {
  if (spki.length !== 44) return null;
  for (let i = 0; i < SPKI_PREFIX.length; i++) if (spki[i] !== SPKI_PREFIX[i]) return null;
  return spki.slice(12);
}

/** Account / node id: first 20 bytes of sha256 over the SPKI DER bytes, as 0x hex. */
export const idFromSpki = (spki: Uint8Array) => "0x" + sha256hex(spki).slice(0, 40);

export type Key = { priv: Uint8Array; pub: Uint8Array; spkiB64: string; id: string };

export function keyFromPriv(priv: Uint8Array): Key {
  const pub = ed.getPublicKey(priv);
  const spki = spkiFromPub(pub);
  return { priv, pub, spkiB64: b64(spki), id: idFromSpki(spki) };
}

export const newKey = (): Key => keyFromPriv(ed.utils.randomPrivateKey());
export const sign = (msg: string, k: Key) => b64(ed.sign(utf8ToBytes(msg), k.priv));
export function verifySig(msg: string, sigB64: string, pub: Uint8Array) {
  try { return ed.verify(unb64(sigB64), utf8ToBytes(msg), pub); } catch { return false; }
}

const STORE = "tickbox.key.v1";
export function loadKey(): Key {
  try {
    const hex = localStorage.getItem(STORE);
    if (hex && /^[0-9a-f]{64}$/.test(hex)) return keyFromPriv(hexToBytes(hex));
  } catch {}
  const k = newKey();
  saveKey(k);
  return k;
}
export function saveKey(k: Key) { try { localStorage.setItem(STORE, bytesToHex(k.priv)); } catch {} }
export function resetKey(): Key { const k = newKey(); saveKey(k); return k; }

export const randomHex = (n: number) => bytesToHex(crypto.getRandomValues(new Uint8Array(n)));

/** PKCS#8 PEM of an ed25519 seed, the format Node's createPrivateKey (and TICKBOX_KEY) reads. */
export function pkcs8Pem(seed: Uint8Array) {
  const der = ed.etc.concatBytes(hexToBytes("302e020100300506032b657004220420"), seed);
  const body = b64(der).match(/.{1,64}/g)!.join("\n");
  return `-----BEGIN PRIVATE KEY-----\n${body}\n-----END PRIVATE KEY-----\n`;
}
