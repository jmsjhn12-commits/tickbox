// Finds a receipt from anything the CLI prints or a user might paste: a file path (with ~), a full or shortened
// session id (0x2a9b…03d1), a public receipt URL, raw receipt JSON, a receipts list, or a node reply that wraps the receipt.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { receipts } from "./index.js";

const unwrap = (j) => {
  if (Array.isArray(j)) { if (j.length === 1) j = j[0]; else throw new Error(`that holds ${j.length} receipts; pass one session id instead`); }
  if (j && !j.sig && j.receipt && typeof j.receipt === "object") j = j.receipt;
  if (j && typeof j === "object") delete j.file;
  return j;
};

const byId = (id) => {
  const [a, b] = id.split(/…|\.\.\./);
  const hit = receipts().filter((r) => r.session.startsWith(a) && (!b || r.session.endsWith(b)));
  if (hit.length !== 1) throw new Error(hit.length ? "more than one receipt matches that id" : `no receipt with session ${id} in ~/.tickbox/receipts`);
  const { file, ...r } = hit[0];
  return r;
};

export async function loadReceipt(arg, { cloud } = {}) {
  arg = String(arg ?? "").trim();
  if (!arg) throw new Error("give a receipt file, a session id, a receipt URL or receipt JSON");
  if (arg.startsWith("{") || arg.startsWith("[")) {
    try { return unwrap(JSON.parse(arg)); } catch (e) { throw new Error("that is not valid receipt JSON: " + e.message); }
  }
  if (/^https?:\/\//.test(arg)) {
    const res = await fetch(arg).catch((e) => { throw new Error(`could not fetch ${arg}: ${e.message}`); });
    if (!res.ok) throw new Error(`${arg} answered ${res.status}`);
    return unwrap(await res.json());
  }
  if (/^0x[0-9a-f]{4,}((…|\.\.\.)[0-9a-f]{2,})?$/i.test(arg)) {
    try { return byId(arg); }
    catch (e) {
      // not on this machine: a full session id can still be fetched from the node that closed it
      if (cloud && /^0x[0-9a-f]{64}$/i.test(arg)) return loadReceipt(`${cloud}/v1/receipts/${arg.toLowerCase()}`);
      throw e;
    }
  }
  const path = arg.replace(/^~(?=[\\/]|$)/, homedir());
  let text;
  try { text = readFileSync(path, "utf8"); }
  catch (e) {
    if (e.code === "EISDIR") throw new Error(`${arg} is a folder; pass one receipt file or a session id (see tickbox receipts)`);
    if (e.code !== "ENOENT") throw e;
    const m = arg.match(/0x[0-9a-f]{64}/i);
    if (m) return byId(m[0].toLowerCase());
    throw new Error(`no file at ${arg}`);
  }
  try { return unwrap(JSON.parse(text)); }
  catch {
    const m = text.match(/0x[0-9a-f]{64}/i);
    if (m) return byId(m[0].toLowerCase());
    throw new Error(`${arg} is not a receipt (it is not JSON). Pass the .json file the CLI printed, or the session id`);
  }
}
