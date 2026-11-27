// PrivacyPal learn page: guide tabs, phishing teardown, quiz.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  /* ================= guide tabs (WAI-ARIA tabs pattern) ================= */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('[role="tab"]'));
  function activate(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { activate(t, false); });
    t.addEventListener("keydown", function (e) {
      var n = null;
      if (e.key === "ArrowRight") n = tabs[(i + 1) % tabs.length];
      if (e.key === "ArrowLeft") n = tabs[(i - 1 + tabs.length) % tabs.length];
      if (e.key === "Home") n = tabs[0];
      if (e.key === "End") n = tabs[tabs.length - 1];
      if (n) { e.preventDefault(); activate(n, true); }
    });
  });

  /* ================= phishing teardown ================= */
  var FLAGS = {
    sender: "The sender’s domain is yourbank-secure.co.ru, not your bank’s real domain. The display name can say anything; always check the address.",
    subject: "The subject creates panic. Pressure to act right now is the oldest trick in phishing.",
    greeting: "“Dear Valued Customer” means they don’t know your name. Your real bank does.",
    link: "The button is the trap. It leads to a fake sign-in page. Type your bank’s address yourself or use its app instead."
  };
  var found = {};
  var log = $("flag-log"), count = $("flag-count");
  document.querySelectorAll("[data-flag]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-flag");
      if (found[key]) return;
      found[key] = true;
      btn.classList.add("found");
      btn.setAttribute("aria-pressed", "true");
      var li = document.createElement("li");
      li.textContent = FLAGS[key];
      log.appendChild(li);
      var n = Object.keys(found).length;
      count.textContent = String(n);
      if (n === 4) window.PrivacyPal.toast("All four red flags found");
    });
  });

  /* ================= quiz ================= */
  var QUESTIONS = [
    { q: "What does multi-factor authentication (MFA) do?", a: ["Makes passwords easier to remember", "Adds a second proof of identity on top of your password", "Speeds up signing in", "Blocks all suspicious emails"], c: 1,
      why: "MFA asks for something extra, like a code from an app, so a stolen password alone isn’t enough." },
    { q: "Which of these passwords is strongest?", a: ["Password123!", "mycatmittens", "correct-violet-tractor-lantern-58", "P@ssw0rd"], c: 2,
      why: "Length wins. A long passphrase of random words beats short passwords with symbol swaps, which attackers try automatically." },
    { q: "An email that looks like it’s from your bank says to click a link and verify your account immediately. What’s the safest move?", a: ["Click the link and verify quickly", "Reply and ask if it’s real", "Forward it to a friend to check", "Ignore the link and go to your bank’s site or app yourself"], c: 3,
      why: "Never use the link in a suspicious message. Reach the organization through a route you already trust." },
    { q: "What is malware?", a: ["Software that speeds up your computer", "Software designed to damage a system or get unauthorized access", "A type of antivirus", "A backup tool"], c: 1,
      why: "Malware covers viruses, worms, trojans, ransomware and spyware: anything built to harm or exploit a system." },
    { q: "On public Wi-Fi without a VPN, which activity carries the most risk?", a: ["Checking the weather", "Reading the news", "Signing in to online banking", "Watching a public video"], c: 2,
      why: "Anything involving credentials or money is the riskiest on a network you don’t control." },
    { q: "What’s the best way to back up important files?", a: ["Keep them only on your laptop", "Copy everything to one USB drive", "The 3-2-1 rule: 3 copies, 2 kinds of storage, 1 off-site", "Rely only on one cloud provider"], c: 2,
      why: "3-2-1 survives a dead drive, a stolen laptop and a ransomware infection." },
    { q: "Someone calls saying they’re from IT and asks for the code you just received by text. What should you do?", a: ["Read them the code; IT needs it", "Hang up and contact IT through a number you already know", "Give it only if they know your name", "Email them the code instead"], c: 1,
      why: "That’s social engineering. Real IT staff never ask for your MFA codes or password." }
  ];

  var form = $("quiz-form"), scoreBox = $("quiz-score"), scoreText = $("quiz-score-text");
  var answered = 0, correct = 0;

  function build() {
    form.replaceChildren();
    answered = 0; correct = 0;
    scoreBox.hidden = true;
    QUESTIONS.forEach(function (item, qi) {
      var fs = document.createElement("fieldset");
      fs.className = "q";
      var lg = document.createElement("legend");
      lg.textContent = (qi + 1) + ". " + item.q;
      fs.appendChild(lg);
      item.a.forEach(function (text, ai) {
        var label = document.createElement("label");
        label.className = "opt";
        var input = document.createElement("input");
        input.type = "radio"; input.name = "q" + qi; input.value = String(ai);
        var span = document.createElement("span");
        span.textContent = text;
        label.append(input, span);
        fs.appendChild(label);
        input.addEventListener("change", function () { grade(fs, item, ai); });
      });
      form.appendChild(fs);
    });
  }

  function grade(fs, item, picked) {
    var opts = fs.querySelectorAll(".opt");
    opts[item.c].classList.add("correct");
    var right = picked === item.c;
    if (!right) opts[picked].classList.add("wrong");
    var p = document.createElement("p");
    p.className = "explain";
    var s = document.createElement("strong");
    s.className = right ? "ok" : "no";
    s.textContent = right ? "Correct. " : "Not quite. ";
    p.append(s, document.createTextNode(item.why));
    fs.appendChild(p);
    fs.disabled = true;
    answered++;
    if (right) correct++;
    if (answered === QUESTIONS.length) {
      scoreText.textContent = "You scored " + correct + " out of " + QUESTIONS.length + "." + (correct === QUESTIONS.length ? " Perfect." : " Review the guides above and try again.");
      scoreBox.hidden = false;
    }
  }

  $("quiz-reset").addEventListener("click", function () { build(); form.querySelector("input").focus(); });
  build();
})();
