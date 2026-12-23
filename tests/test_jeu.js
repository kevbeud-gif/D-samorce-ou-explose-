// Tests automatiques de « Désamorce ou explose !!! »
// Lancer : node tests/test_jeu.js   (Playwright + Chromium requis)
// À la fin, le verdict dit si le jeu est terminé (tout est jouable) ou non.
const path = require("path"), fs = require("fs");
const { chromium } = require("playwright");
const FILE = path.resolve(__dirname, "..", process.env.FICHIER || "index.html"); // ex. FICHIER=desamorce_v2.html
const N = +process.env.N || 60; // instances testées par module

(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const ctx = await browser.newContext({ offline: true }); // le jeu doit marcher sans internet
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("JS : " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console : " + m.text()); });
  await page.goto("file://" + FILE);
  await page.waitForTimeout(1500);

  const R = await page.evaluate(async (N) => {
    const out = []; const T = (nom, ok, info) => out.push({ nom, ok: !!ok, info: info || "" });
    // Résout un module avec son solveur M.sol. Renvoie {ok, bad, steps}.
    const run = (M, cnt, tick) => {
      let steps = 0;
      while (!cnt.ok && steps++ < 400) {
        const a = M.sol(); if (!a) return "pas d’action";
        if (a.tick) { tick(); continue; }
        if (a.pre) { let w = 0; while (!a.pre() && w++ < 30) S.time -= 1; }
        const b = M.btns[a.b]; if (!b) return "bouton " + a.b + " introuvable";
        b.f();
        if (a.hold) { let w = 0; while (!a.rel() && w++ < 400) { S.time -= 1; tick(); } b.u && b.u(); }
        if (cnt.bad) return "erreur pendant la résolution";
      }
      return cnt.ok ? "" : "pas résolu en 400 actions";
    };
    const mk = () => ({ btns: [], H: 256, x: document.createElement("canvas").getContext("2d") });
    // modules à choix unique : appuyer sur un autre bouton doit compter une erreur
    const CHOICE = ["fils","mots","morse","echecs","morpion","ondes","dominos","romains","maths","premier2","binaire",
      "couleur","compter","animal","calcul","de","formes","alphabet","fleches","melange","suite","suitenb","habitats","pattes","intrus","lourd","ombre","meme","paires","meteo"];
    const testMod = (id, kid) => {
      K = kid; let fails = [];
      for (let n = 0; n < N; n++) {
        INFO = genInfo(); S = { state: "run", time: 300 + Math.random() * 200, strikes: Math.floor(Math.random() * 2), max: 3, log: [] };
        const M = mk(), c = { ok: 0, bad: 0 };
        try {
          MODS[id](M, () => c.ok++, () => c.bad++);
          if (typeof M.sol !== "function") { fails.push("pas de solveur"); break; }
          if (M.draw) M.draw(M.x);
          if (typeof M.hint === "function") M.hint();
          const r = run(M, c, () => {}); if (r) fails.push(r);
          if (CHOICE.includes(id) && n < 15) {
            const M2 = mk(), c2 = { ok: 0, bad: 0 }; MODS[id](M2, () => c2.ok++, () => c2.bad++);
            const good = M2.sol().b, wrong = M2.btns.findIndex((b, i) => i !== good);
            if (wrong >= 0) { M2.btns[wrong].f(); if (!c2.bad || c2.ok) fails.push("mauvais bouton accepté"); }
          }
        } catch (e) { fails.push("plantage : " + e.message); }
        if (fails.length) break;
      }
      K = false; return fails[0] || "";
    };
    for (const id of ADULTM) { const r = testMod(id, false); T("Module " + id, !r, r); }
    for (const id of KIDM) { const r = testMod(id, true); T("Module enfant " + id, !r, r); }
    for (const id of NIDS) {
      let r = "";
      for (let n = 0; n < N && !r; n++) {
        INFO = genInfo(); S = { state: "run", time: 300, strikes: 0, max: 3, log: [] };
        const M = mk(), c = { ok: 0, bad: 0 }; M.ok = () => c.ok++; M.bad = () => c.bad++;
        try { NEEDY[id](M); M.begin(); M.draw && M.draw(M.x); r = run(M, c, () => M.tick && M.tick(.25)); } catch (e) { r = "plantage : " + e.message }
      }
      T("Urgence " + id, !r, r);
    }
    // Composition des bombes selon la difficulté
    const EXP = ADULTM.filter(id => TIER[id] === 4);
    T("4 modules Expert ou plus", EXP.length >= 4, EXP.join(", "));
    for (let d = 0; d < 3; d++) {
      DIF = d; let bad = "";
      for (let l = 1; l <= 8 && !bad; l++) for (let k = 0; k < 30 && !bad; k++) {
        const ids = pickMods(l), D = DIFS[d], ex = ids.filter(i => EXP.includes(i)).length;
        if (ids.length !== Math.min(D.cap, D.base + l - 1)) bad = "niveau " + l + " : " + ids.length + " modules";
        else if (new Set(ids).size !== ids.length) bad = "module en double";
        else if (d < 2 && ex) bad = "module Expert en " + D.n;
        else if (d === 2 && !ex) bad = "aucun module Expert au niveau " + l;
      }
      T("Tirage " + DIFS[d].n, !bad, bad);
    }
    // Parties complètes : on désamorce toute la bombe, niveau par niveau
    const game = (d, kid, levels) => {
      K = kid; DIF = d; let bad = "";
      for (let l = 1; l <= levels && !bad; l++) {
        newBomb(l); act(); if (S.state !== "run") { bad = "le minuteur ne démarre pas"; break; }
        revRing(); revHit(kid ? "G" : revSide());
        for (const M of MS) {
          const s0 = S.strikes, c = { get ok() { return M.done }, get bad() { return S.strikes > s0 } };
          const r = run(M, c, () => {}); if (r) { bad = "niveau " + l + ", " + M.name + " : " + r; break; }
        }
        if (!bad && S.state !== "won") bad = "niveau " + l + " : bombe pas désamorcée (" + S.state + ")";
        if (!bad && S.strikes) bad = "niveau " + l + " : " + S.strikes + " erreur(s) inattendue(s)";
      }
      K = false; return bad;
    };
    for (let d = 0; d < 3; d++) for (let g = 0; g < 4; g++) { const r = game(d, false, 6); if (r || g === 3) { T("Partie complète " + DIFS[d].n + " (6 niveaux × 4)", !r, r); break } }
    { const r = game(0, true, 3); T("Partie complète pack enfant", !r, r); }
    // Perdre : trop d’erreurs, minuteur à zéro
    DIF = 2; newBomb(1); act(); for (let i = 0; i < S.max; i++) strike(MS[0], "test"); T("Trop d’erreurs → explosion", S.state === "lost");
    DIF = 1; newBomb(1); act(); S.time = .05; for (let w = 0; w < 50 && S.state === "run"; w++) await new Promise(r => setTimeout(r, 100)); T("Minuteur à zéro → explosion", S.state === "lost", S.state);
    // Réveil : mauvaise cloche = erreur
    DIF = 1; newBomb(1); act(); revRing(); const s0 = S.strikes; revHit(revSide() === "G" ? "D" : "G"); T("Réveil : mauvaise cloche = erreur", S.strikes === s0 + 1);
    // Manuel : chaque module a sa page, aucun ancien nom
    const KMAP = { couleur: "fruits", animal: "animaux", suitenb: "chiffres" }, html = document.documentElement.innerHTML;
    
    T("Manuel : une section par module", !ADULTM.filter(id => !SEC.some(s => s[0] === id)).length, ADULTM.filter(id => !SEC.some(s => s[0] === id)).join(", "));
    const kmiss = KIDM.filter(id => !html.includes('id="k-' + (KMAP[id] || id) + '"'));
    T("Manuel enfant : une section par module", !kmiss.length, kmiss.join(", "));
    T("Manuel : « le joueur VR » partout", !/défuseur|Papa/.test(html));
    return out;
  }, N).catch(e => [{ nom: "Exécution des tests", ok: false, info: e.message }]);

  R.push({ nom: "Aucune erreur JavaScript", ok: !errors.length, info: errors.slice(0, 5).join(" | ") });
  await browser.close();
  let ko = 0;
  for (const t of R) { if (!t.ok) ko++; console.log((t.ok ? "  ✅ " : "  ❌ ") + t.nom + (t.info && !t.ok ? "  → " + t.info : "")); }
  console.log("\n" + R.length + " tests, " + (R.length - ko) + " réussis, " + ko + " échoués");
  console.log(ko ? "\n🔴 JEU TERMINÉ : NON (" + ko + " problème(s) à corriger)" : "\n🟢 JEU TERMINÉ : OUI, tout est jouable");
  process.exit(ko ? 1 : 0);
})();
