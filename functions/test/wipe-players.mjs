// One-off closed-beta fresh start (2026-12-01).
//   MODE=backup : dump all Firestore, Realtime Database and Auth users, encrypted with wipe-backup-pub.pem (repo is public,
//                 so the artifact is only readable with the private key that never leaves Claude's session / CheChe's PC).
//   MODE=wipe   : delete every Firestore collection except KEEP, the whole Realtime Database, and every Auth user.
// Logs print only paths and counts.
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, GeoPoint, DocumentReference } from "firebase-admin/firestore";
import { getDatabase } from "firebase-admin/database";
import { getAuth } from "firebase-admin/auth";
import { readFileSync, writeFileSync, appendFileSync } from "node:fs";
import crypto from "node:crypto";
import zlib from "node:zlib";
const PROJECT = "che-daily-improvement-pro";
initializeApp({ projectId: PROJECT, databaseURL: "https://che-daily-improvement-pro-default-rtdb.europe-west1.firebasedatabase.app" });
const fs = getFirestore(), rtdb = getDatabase(), auth = getAuth();
const MODE = process.env.MODE;
const KEEP = new Set((process.env.KEEP || "config,adminPush").split(",").filter(Boolean));
const out = []; const log = s => { console.log(s); out.push(s); };

const ser = v => v instanceof Timestamp ? { __ts: v.toMillis() } : v instanceof GeoPoint ? { __geo: [v.latitude, v.longitude] }
  : v instanceof DocumentReference ? { __ref: v.path } : Buffer.isBuffer(v) ? { __b64: v.toString("base64") }
  : Array.isArray(v) ? v.map(ser) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ser(x)])) : v;

async function dumpCol(col, acc, tally, pattern) {
  const refs = await col.listDocuments();
  tally[pattern] = (tally[pattern] || 0) + refs.length;
  for (const d of refs) {
    const sn = await d.get();
    if (sn.exists) acc[d.path] = ser(sn.data());
    for (const sub of await d.listCollections()) await dumpCol(sub, acc, tally, pattern + "/*/" + sub.id);
  }
}

if (MODE === "backup") {
  const docs = {}, tally = {};
  for (const c of await fs.listCollections()) await dumpCol(c, docs, tally, c.id);
  const rt = (await rtdb.ref("/").once("value")).val();
  const users = []; let tok;
  do { const r = await auth.listUsers(1000, tok); users.push(...r.users.map(u => u.toJSON())); tok = r.pageToken; } while (tok);
  const data = { at: new Date().toISOString(), project: PROJECT, firestore: docs, rtdb: rt, auth: users };
  const plain = zlib.gzipSync(Buffer.from(JSON.stringify(data)));
  const key = crypto.randomBytes(32), iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([c.update(plain), c.final()]), tag = c.getAuthTag();
  const ek = crypto.publicEncrypt({ key: readFileSync(new URL("./wipe-backup-pub.pem", import.meta.url)), oaepHash: "sha256" }, key);
  writeFileSync("backup.enc", JSON.stringify({ ek: ek.toString("base64"), iv: iv.toString("base64"), tag: tag.toString("base64"), body: body.toString("base64") }));
  log("## Backup (encrypted)");
  for (const k of Object.keys(tally).sort()) log(`- ${k}: ${tally[k]}`);
  log(`- rtdb top keys: ${Object.keys(rt || {}).join(", ")}`);
  log(`- auth users: ${users.length}`);
  log(`- firestore docs total: ${Object.keys(docs).length}, gzip ${Math.round(plain.length / 1024)} KB`);
} else if (MODE === "wipe") {
  log("## Wipe  (keeping: " + [...KEEP].join(", ") + ")");
  for (const c of await fs.listCollections()) {
    if (KEEP.has(c.id)) { log(`- kept ${c.id}`); continue; }
    const n = (await c.listDocuments()).length;
    await fs.recursiveDelete(c);
    log(`- deleted ${c.id} (${n} docs + subcollections)`);
  }
  const rt = (await rtdb.ref("/").once("value")).val() || {};
  for (const k of Object.keys(rt)) { await rtdb.ref(k).remove(); log(`- deleted rtdb ${k}`); }
  let n = 0, tok; const uids = [];
  do { const r = await auth.listUsers(1000, tok); uids.push(...r.users.map(u => u.uid)); tok = r.pageToken; } while (tok);
  for (let i = 0; i < uids.length; i += 1000) { const r = await auth.deleteUsers(uids.slice(i, i + 1000)); n += r.successCount; if (r.failureCount) log(`- auth delete failures: ${r.failureCount}`); }
  log(`- deleted auth users: ${n}`);
  log("## After");
  for (const c of await fs.listCollections()) log(`- left ${c.id}: ${(await c.listDocuments()).length}`);
  log(`- rtdb top keys left: ${Object.keys((await rtdb.ref("/").once("value")).val() || {}).join(", ") || "(none)"}`);
  log(`- auth users left: ${(await auth.listUsers(10)).users.length}`);
} else { console.error("MODE must be backup or wipe"); process.exit(1); }
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join("\n") + "\n");
process.exit(0);
