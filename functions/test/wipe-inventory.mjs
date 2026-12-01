// One-off, READ-ONLY inventory before the closed-beta wipe. Prints only paths and counts (repo is public: no names, emails or ids).
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getDatabase } from "firebase-admin/database";
import { getAuth } from "firebase-admin/auth";
import { getStorage } from "firebase-admin/storage";
import { appendFileSync } from "node:fs";
const PROJECT = "che-daily-improvement-pro";
initializeApp({ projectId: PROJECT, databaseURL: "https://che-daily-improvement-pro-default-rtdb.europe-west1.firebasedatabase.app", storageBucket: PROJECT + ".firebasestorage.app" });
const fs = getFirestore();
const out = [];
const log = s => { console.log(s); out.push(s); };

const tally = {};
async function walk(col, pattern) {
  const refs = await col.listDocuments();
  tally[pattern] = (tally[pattern] || 0) + refs.length;
  for (const d of refs) for (const sub of await d.listCollections()) await walk(sub, pattern + "/*/" + sub.id);
}
for (const c of await fs.listCollections()) await walk(c, c.id);
log("## Firestore (collection pattern: docs)");
for (const k of Object.keys(tally).sort()) log(`- ${k}: ${tally[k]}`);
for (const c of ["config", "stats", "beta", "plaza", "well", "wellSum", "wellDraw", "wellCarry", "wellWin", "readMonths", "ieltsMonths", "toeicMonths", "ieltsWeeks", "likeWeeks", "newsReact", "pianoTop", "leaderboard"]) {
  try { const ids = (await fs.collection(c).listDocuments()).map(d => d.id); if (ids.length) log(`  ${c} ids: ${ids.slice(0, 40).map(i => i.length > 20 ? "(long id)" : i).join(", ")}${ids.length > 40 ? " …" : ""}`); } catch (e) {}
}

log("## Realtime Database");
try {
  const v = (await getDatabase().ref("/").once("value")).val() || {};
  for (const k of Object.keys(v).sort()) {
    const x = v[k];
    if (x && typeof x === "object") {
      const kids = Object.keys(x);
      log(`- ${k}: ${kids.length} children, ~${Math.round(JSON.stringify(x).length / 1024)} KB` + (kids.length <= 30 && kids.every(s => s.length < 24) && k !== "banned" ? ` [${kids.join(", ")}]` : ""));
    } else log(`- ${k}: (value)`);
  }
} catch (e) { log("RTDB error: " + e.message); }

log("## Auth");
try {
  let n = 0, anon = 0, prov = {}, tok;
  do { const r = await getAuth().listUsers(1000, tok); for (const u of r.users) { n++; if (!u.providerData.length) anon++; for (const p of u.providerData) prov[p.providerId] = (prov[p.providerId] || 0) + 1; } tok = r.pageToken; } while (tok);
  log(`- users: ${n} (anonymous ${anon}) providers ${JSON.stringify(prov)}`);
} catch (e) { log("Auth error: " + e.message); }

log("## Storage");
try {
  const b = getStorage().bucket(); const [ex] = await b.exists();
  if (!ex) log("- default bucket does not exist");
  else { const [files] = await b.getFiles({ maxResults: 2000 }); const g = {}; for (const f of files) { const top = f.name.split("/")[0]; g[top] = (g[top] || 0) + 1; } log(`- default bucket: ${files.length} files ${JSON.stringify(g)}`); }
} catch (e) { log("Storage error: " + e.message); }
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, out.join("\n") + "\n");
