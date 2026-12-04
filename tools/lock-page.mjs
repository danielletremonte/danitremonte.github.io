// Password-protect a case study page (encrypted, works on GitHub Pages).
//
// The readable page lives in private/ (gitignored, never pushed).
// This script encrypts it and writes the public page: a password screen
// that holds the page as scrambled text. The right password unscrambles it
// in the visitor's browser. Without the password the text can't be read,
// not even in the page source.
//
// Usage (from the portfolio folder):
//   LOCK_PASSWORD='the-password' node tools/lock-page.mjs work-linkedin-learning-agent.html "LinkedIn Learning Agent inside ChatGPT and Copilot."
//
// After editing private/<page>.html, run this again, then commit the public page.
// One password for every protected project: once unlocked, all of them open for 30 days.
import { readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as crypto } from 'node:crypto';

const [page, title] = process.argv.slice(2);
const password = process.env.LOCK_PASSWORD;
if (!page || !title || !password) {
  console.error('Usage: LOCK_PASSWORD=... node tools/lock-page.mjs <page.html> "<Page title>"');
  process.exit(1);
}

// Shared salt (public on purpose): the same password gives the same key on every
// protected page, so unlocking one project unlocks the others in that browser.
const SALT = 'danitremonte.com/case-studies/v1';
const ITERATIONS = 200000;

const enc = new TextEncoder();
const baseKey = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
const key = await crypto.subtle.deriveKey(
  { name: 'PBKDF2', salt: enc.encode(SALT), iterations: ITERATIONS, hash: 'SHA-256' },
  baseKey, { name: 'AES-GCM', length: 256 }, true, ['encrypt']);
const iv = crypto.getRandomValues(new Uint8Array(12));
const source = readFileSync(`private/${page}`, 'utf8');
const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, enc.encode(source)));
const b64 = u => Buffer.from(u).toString('base64');
const payload = JSON.stringify({ iv: b64(iv), data: b64(data) });

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex" />
  <title>${esc(title.replace(/\.$/, ''))} — Dani Tremonte</title>
  <link rel="icon" type="image/svg+xml" href="assets/favicon.svg" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700&family=Geist+Mono:wght@400;500;600&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="styles.css?v=18" />
  <link rel="stylesheet" href="page-motion.css?v=2" />
  <link rel="stylesheet" href="lock.css?v=2" />
  <!-- Returning visitor with a saved key: hide the lock screen until we try it (no flash) -->
  <script>try{var s=JSON.parse(localStorage.getItem('dt-unlock')||'null');if(s&&s.exp>Date.now())document.documentElement.classList.add('lock-trying');}catch(e){}</script>
</head>
<body>
  <div class="wrap">
    <div class="topbar"><a class="back" href="index.html">← Back to work</a></div>
    <main class="lock">
      <h1 class="sr-only">${esc(title)}</h1>
      <!-- Just the password field (arrow submits; Enter works too) and the help line -->
      <form class="lock-form" id="lock-form" novalidate>
        <label class="sr-only" for="lock-pw">Password</label>
        <input id="lock-pw" type="password" placeholder="Enter password" autocomplete="current-password" enterkeyhint="go" required />
        <button type="submit" id="lock-btn" aria-label="Unlock">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </button>
      </form>
      <p class="lock-error" id="lock-error" role="alert" hidden>That password didn't work. Try again.</p>
      <p class="body-small lock-help">Need the password? <a href="https://www.linkedin.com/in/danielletremonte/" target="_blank" rel="noopener">Message me on LinkedIn</a></p>
    </main>
  </div>

  <!-- The case study, encrypted -->
  <script type="application/json" id="lock-payload">${payload}</script>
  <script>
  (function () {
    var SALT = ${JSON.stringify(SALT)}, ITER = ${ITERATIONS}, DAYS = 30;
    var P = JSON.parse(document.getElementById('lock-payload').textContent);
    var form = document.getElementById('lock-form'), input = document.getElementById('lock-pw');
    var btn = document.getElementById('lock-btn'), err = document.getElementById('lock-error');
    function bytes(b64) { return Uint8Array.from(atob(b64), function (c) { return c.charCodeAt(0); }); }
    function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }

    // Password -> key (same recipe as tools/lock-page.mjs)
    function keyFromPassword(pw) {
      var te = new TextEncoder();
      return crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: te.encode(SALT), iterations: ITER, hash: 'SHA-256' },
          base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
      });
    }
    // Key -> readable page. Fails if the key is wrong.
    var opened = false;
    function open(key) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(P.iv) }, key, bytes(P.data)).then(function (buf) {
        if (opened) return; opened = true;            // never write the page twice
        var page = new TextDecoder().decode(buf);
        // Swap in the full case study, but only once the lock screen has finished loading
        // (writing while it still loads would add the page below the lock screen)
        function swap() { document.open(); document.write(page); document.close(); }
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(swap, 0); });
        else setTimeout(swap, 0);
      });
    }
    function remember(key) {
      return crypto.subtle.exportKey('raw', key).then(function (raw) {
        try { localStorage.setItem('dt-unlock', JSON.stringify({ k: hex(raw), exp: Date.now() + DAYS * 864e5 })); } catch (e) {}
      });
    }

    // 1. Came back within 30 days? Open straight away with the saved key.
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem('dt-unlock') || 'null'); } catch (e) {}
    if (saved && saved.exp > Date.now()) {
      var raw = new Uint8Array(saved.k.match(/../g).map(function (h) { return parseInt(h, 16); }));
      crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']).then(open).catch(function () {
        document.documentElement.classList.remove('lock-trying');   // key no longer works: show the lock screen
      });
    } else if (matchMedia('(hover: hover)').matches) {
      input.focus();   // desktop: ready to type (phones: no surprise keyboard)
    }

    // 2. Password entered
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!input.value) { input.focus(); return; }
      btn.disabled = true; form.classList.add('busy'); err.hidden = true;
      keyFromPassword(input.value).then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(P.iv) }, key, bytes(P.data)).then(function () {
          return remember(key).then(function () { return open(key); });
        });
      }).catch(function () {
        btn.disabled = false; form.classList.remove('busy');
        err.hidden = false; form.classList.remove('shake'); void form.offsetWidth; form.classList.add('shake');
        input.select();
      });
    });
    input.addEventListener('input', function () { err.hidden = true; });
  })();
  </script>
</body>
</html>
`;
writeFileSync(page, html);
console.log(`Locked ${page} (${Math.round(html.length / 1024)} KB)`);
