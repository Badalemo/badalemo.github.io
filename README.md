# badalemo.github.io

Portfolio of **Oluwaseun (Bolu) Adalemo**, an IT specialist in Halifax, NS (systems and network administration, cloud and security support).

Live site: <https://badalemo.github.io>

## What's here

| Path | What it is |
| --- | --- |
| `/` | Portfolio home: experience, projects, skills, education, contact. The hero rack diagram maps each rack unit to real work. |
| `/resume/` | Web version of my one-page resume, print-ready, plus the PDF download. |
| `/projects/enterprise-network/` | Case study: segmenting a flat network with VLANs, VLSM, OSPF and extended ACLs in Cisco IOS, with an in-browser ACL packet tester. |
| `/PrivacyPal/` | Security-awareness web app: Web Crypto password generator, strength checker, cipher and SHA-256 tools, guides, a phishing teardown and a quiz. |
| `/interactive resume/` | Redirect to `/resume/` so old links keep working. |

## How it's built

- Plain HTML, CSS and JavaScript. No framework, no build step, no third-party scripts.
- One shared design system in `assets/css/site.css`, with light and dark themes and a print stylesheet.
- **Security headers via meta tags.** GitHub Pages can't set response headers, so every page ships a Content Security Policy (`script-src 'self'`, no inline scripts or styles, `connect-src 'none'`, `object-src 'none'`) and a strict referrer policy. PrivacyPal's CSP means nothing typed into it can leave the browser.
- Accessible: semantic landmarks, skip link, visible focus, keyboard support for the rack and the tabs, `prefers-reduced-motion` respected.
- No analytics, cookies or trackers.

## Run locally

Paths are root-relative, so serve the folder rather than opening files directly:

```sh
python -m http.server 8765
```

Then open <http://127.0.0.1:8765>.
