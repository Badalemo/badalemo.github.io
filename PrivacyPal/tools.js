// PrivacyPal tools: generator, strength checker, ciphers + SHA-256.
(function () {
  "use strict";
  var randomInt = window.PrivacyPal.randomInt;
  var $ = function (id) { return document.getElementById(id); };

  /* ================= generator ================= */
  var SETS = {
    upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    lower: "abcdefghijklmnopqrstuvwxyz",
    digits: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?/~|"
  };
  var AMBIGUOUS = /[O0oIl1|]/g;

  function generate(length, opts) {
    var pools = [];
    Object.keys(SETS).forEach(function (k) {
      if (!opts[k]) return;
      var p = opts.noAmbiguous ? SETS[k].replace(AMBIGUOUS, "") : SETS[k];
      if (p) pools.push(p);
    });
    if (!pools.length) return null;
    var all = pools.join("");
    var out = [];
    // one from each chosen set, so the policy is always met
    pools.forEach(function (p) { out.push(p[randomInt(p.length)]); });
    while (out.length < length) out.push(all[randomInt(all.length)]);
    // Fisher-Yates with a crypto source so the guaranteed characters aren't always first
    for (var i = out.length - 1; i > 0; i--) {
      var j = randomInt(i + 1);
      var t = out[i]; out[i] = out[j]; out[j] = t;
    }
    return { password: out.slice(0, length).join(""), pool: all.length };
  }

  // Home page demo
  var demo = $("demo-pw");
  if (demo) {
    var fill = function () { demo.textContent = generate(20, { upper: 1, lower: 1, digits: 1, symbols: 1 }).password; };
    fill();
    $("demo-new").addEventListener("click", fill);
  }

  var genOut = $("gen-out");
  if (genOut) {
    var len = $("gen-len"), lenOut = $("gen-len-out"), ent = $("gen-entropy");
    var opts = function () {
      return {
        upper: $("gen-upper").checked, lower: $("gen-lower").checked,
        digits: $("gen-digits").checked, symbols: $("gen-symbols").checked,
        noAmbiguous: $("gen-ambig").checked
      };
    };
    var run = function () {
      lenOut.textContent = len.value;
      var r = generate(Number(len.value), opts());
      if (!r) {
        genOut.textContent = "";
        ent.textContent = "Pick at least one character set.";
        return;
      }
      genOut.textContent = r.password;
      var bits = Math.round(Number(len.value) * Math.log2(r.pool));
      ent.textContent = "About " + bits + " bits of entropy (" + r.pool + " possible characters).";
    };
    $("gen-go").addEventListener("click", run);
    len.addEventListener("input", run);
    ["gen-upper", "gen-lower", "gen-digits", "gen-symbols", "gen-ambig"].forEach(function (id) { $(id).addEventListener("change", run); });
    run();
  }

  /* ================= strength checker ================= */
  var COMMON = ["password", "123456", "12345678", "123456789", "qwerty", "abc123", "111111", "letmein", "welcome", "monkey",
    "dragon", "football", "iloveyou", "admin", "login", "princess", "sunshine", "master", "shadow", "baseball",
    "superman", "trustno1", "passw0rd", "starwars", "whatever", "hello", "freedom", "charlie", "qwertyuiop", "1q2w3e4r",
    "summer", "winter", "spring", "autumn", "halifax", "canada", "secret", "changeme", "computer", "michael"];
  var KEYBOARD = ["qwertyuiop", "asdfghjkl", "zxcvbnm", "1234567890", "1qaz2wsx", "qazwsx"];

  function hasSequence(pw) {
    var s = pw.toLowerCase();
    for (var i = 0; i + 3 < s.length; i++) {
      var a = s.charCodeAt(i), up = true, down = true;
      for (var k = 1; k < 4; k++) {
        var c = s.charCodeAt(i + k);
        if (c !== a + k) up = false;
        if (c !== a - k) down = false;
      }
      if (up || down) return true;
    }
    return false;
  }

  function analyse(pw) {
    var pool = 0;
    if (/[a-z]/.test(pw)) pool += 26;
    if (/[A-Z]/.test(pw)) pool += 26;
    if (/\d/.test(pw)) pool += 10;
    if (/[^A-Za-z0-9]/.test(pw)) pool += 33;
    var bits = pw.length * Math.log2(pool || 1);
    var findings = [];
    var lower = pw.toLowerCase();
    var deleet = lower.replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!]/g, "i").replace(/0/g, "o").replace(/[$5]/g, "s").replace(/7/g, "t");

    var common = COMMON.filter(function (w) { return deleet.indexOf(w) !== -1; });
    if (common.length) {
      bits = Math.min(bits, 10 + (pw.length - common[0].length) * 4);
      findings.push({ bad: true, text: "Contains “" + common[0] + "”, which is in every attacker’s wordlist (symbol swaps don’t help)." });
    }
    if (/(.)\1{2,}/.test(pw)) { bits *= 0.75; findings.push({ bad: true, text: "Repeats the same character three or more times." }); }
    if (hasSequence(pw)) { bits *= 0.8; findings.push({ bad: true, text: "Includes a sequence like abcd or 4321." }); }
    if (KEYBOARD.some(function (k) { for (var i = 0; i + 4 <= k.length; i++) if (lower.indexOf(k.substr(i, 4)) !== -1) return true; return false; })) {
      bits *= 0.8; findings.push({ bad: true, text: "Follows a keyboard pattern." });
    }
    if (/(19|20)\d\d/.test(pw)) { bits -= 6; findings.push({ bad: true, text: "Looks like it contains a year, which is easy to guess." }); }

    findings.push(pw.length >= 15 ? { text: "Length of " + pw.length + " characters is solid." } : { bad: true, text: "Only " + pw.length + " characters. Aim for 15 or more." });
    var kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(function (r) { return r.test(pw); }).length;
    findings.push(kinds >= 3 ? { text: "Mixes " + kinds + " kinds of characters." } : { bad: true, text: "Uses only " + kinds + " kind" + (kinds === 1 ? "" : "s") + " of character." });

    bits = Math.max(0, bits);
    var level = bits < 28 ? 0 : bits < 40 ? 1 : bits < 60 ? 2 : bits < 80 ? 3 : 4;
    return { bits: bits, level: level, findings: findings };
  }

  function crackTime(bits) {
    var seconds = Math.pow(2, bits) / 2 / 1e10;
    var units = [["years", 31557600], ["days", 86400], ["hours", 3600], ["minutes", 60], ["seconds", 1]];
    if (seconds < 1) return "instantly";
    if (seconds > 31557600 * 1e9) return "in more than a billion years";
    for (var i = 0; i < units.length; i++) {
      if (seconds >= units[i][1]) {
        var v = seconds / units[i][1];
        var n = v >= 1e6 ? Math.round(v / 1e6) + " million" : v >= 1e3 ? Math.round(v).toLocaleString("en-CA") : String(Math.round(v));
        return "in about " + n + " " + units[i][0];
      }
    }
    return "instantly";
  }

  var chk = $("chk-pw");
  if (chk) {
    var meter = $("chk-meter"), summary = $("chk-summary"), list = $("chk-findings");
    var LABELS = ["Very weak", "Weak", "Fair", "Strong", "Very strong"];
    var update = function () {
      var pw = chk.value;
      list.replaceChildren();
      if (!pw) {
        meter.setAttribute("data-level", "");
        summary.replaceChildren(document.createTextNode("Start typing to see a score."));
        return;
      }
      var r = analyse(pw);
      meter.setAttribute("data-level", String(r.level));
      var small = document.createElement("small");
      small.textContent = "~" + Math.round(r.bits) + " bits, cracked " + crackTime(r.bits);
      summary.replaceChildren(document.createTextNode(LABELS[r.level]), small);
      r.findings.forEach(function (f) {
        var li = document.createElement("li");
        if (f.bad) li.className = "bad";
        li.textContent = f.text;
        list.appendChild(li);
      });
    };
    chk.addEventListener("input", update);
    $("chk-toggle").addEventListener("click", function () {
      var show = chk.type === "password";
      chk.type = show ? "text" : "password";
      this.textContent = show ? "Hide" : "Show";
      this.setAttribute("aria-pressed", String(show));
    });
  }

  /* ================= ciphers + hash ================= */
  function shiftText(text, shift) {
    shift = ((shift % 26) + 26) % 26;
    return text.replace(/[a-z]/gi, function (ch) {
      var base = ch <= "Z" ? 65 : 97;
      return String.fromCharCode((ch.charCodeAt(0) - base + shift) % 26 + base);
    });
  }
  async function sha256(text) {
    var data = new TextEncoder().encode(text);
    var hash = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(hash)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }

  var cin = $("ciph-in");
  if (cin) {
    var cout = $("ciph-out"), shiftEl = $("ciph-shift"), shiftWrap = $("shift-wrap");
    var enc = $("ciph-enc"), dec = $("ciph-dec"), note = $("ciph-note");
    var NOTES = {
      caesar: "Caesar shifts each letter by a fixed amount. With only 25 possible keys, it can be broken by trying them all.",
      rot13: "ROT13 is Caesar with a shift of 13, so running it twice gives back the original. It hides spoilers, not secrets.",
      sha256: "A hash is a one-way fingerprint: the same input always gives the same output, and any change alters it completely. It can’t be decrypted, which is why systems store password hashes instead of passwords."
    };
    var mode = function () { return document.querySelector('input[name="ciph-mode"]:checked').value; };
    var getShift = function () {
      var n = parseInt(shiftEl.value, 10);
      if (isNaN(n)) n = 3;
      return n;
    };
    var setMode = function () {
      var m = mode();
      shiftWrap.hidden = m !== "caesar";
      dec.hidden = m === "sha256";
      enc.textContent = m === "sha256" ? "Hash" : "Encrypt";
      note.textContent = NOTES[m];
      cout.textContent = "";
    };
    document.querySelectorAll('input[name="ciph-mode"]').forEach(function (r) { r.addEventListener("change", setMode); });
    enc.addEventListener("click", async function () {
      var m = mode();
      if (m === "sha256") cout.textContent = await sha256(cin.value);
      else cout.textContent = shiftText(cin.value, m === "rot13" ? 13 : getShift());
    });
    dec.addEventListener("click", function () {
      var m = mode();
      cout.textContent = shiftText(cin.value, m === "rot13" ? 13 : -getShift());
    });
    setMode();
  }
})();
