/**
 * Xuất áp phích và ảnh bìa sự kiện, mỗi ngôn ngữ một bộ, vào public/su-kien/. Chữ nằm ở noi-dung.mjs.
 *   node scripts/ap-phich/tao.mjs        (chạy trong thư mục web; cần mạng để tải phông chữ)
 * Dùng Chrome hoặc Edge có sẵn trên máy; máy khác thì đặt biến CHROME_PATH.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import * as Icons from "lucide-react";
import QRCode from "qrcode";
import sharp from "sharp";
import { CONTENT, FILE, REGISTER_URL } from "./noi-dung.mjs";

const here = import.meta.dirname;
const out = path.join(here, "../../public/su-kien");
const chrome = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find((p) => p && fs.existsSync(p));
if (!chrome) throw new Error("Không thấy Chrome hoặc Edge, hãy đặt CHROME_PATH");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
const lines = (a) => a.map(esc).join("<br>");
const icon = (name, size = 24) => renderToStaticMarkup(createElement(Icons[name], { size, strokeWidth: 2.2 }));
const image = (file) => `data:image/png;base64,${fs.readFileSync(file).toString("base64")}`;
const RIVA = image(path.join(here, "riva.png"));
const CLUB = image(path.join(here, "../../src/app/icon.png"));
const qr = await QRCode.toString(REGISTER_URL, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#0b1f45" } });

const CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{position:relative;overflow:hidden;font-family:"Be Vietnam Pro",sans-serif;color:#14213d;background:#f3f7fc}
.abs{position:absolute}
.brand{display:flex;align-items:center;gap:12px;font-weight:700;color:#12284f;text-transform:uppercase;line-height:1.32}
.gold{background:linear-gradient(180deg,#ffe9a6 0%,#f3c653 45%,#cf952a 100%);-webkit-background-clip:text;color:transparent}
.head{font-family:Montserrat,sans-serif;font-weight:800;text-transform:uppercase;text-align:center;white-space:nowrap}
.badge{position:absolute;left:50%;transform:translateX(-50%);white-space:nowrap;background:linear-gradient(180deg,#e8bb4d,#b98321);padding:2px;clip-path:polygon(16px 0,calc(100% - 16px) 0,100% 50%,calc(100% - 16px) 100%,16px 100%,0 50%)}
.badge span{display:block;background:#0f2a56;color:#fff;font-weight:700;text-transform:uppercase;clip-path:inherit}
.tab{position:absolute;left:27px;height:38px;display:flex;align-items:center;gap:12px;padding:0 22px 0 28px;border-radius:0 19px 19px 0;background:linear-gradient(90deg,#0b1f45,#1b4a8c);color:#fff;font-size:17.5px;font-weight:700;text-transform:uppercase;white-space:nowrap;box-shadow:0 3px 8px #0b1f4533}
.tab svg{color:#f3c653}
.tab:after{content:"";position:absolute;left:0;top:38px;border:solid transparent;border-width:0 9px 9px 0;border-right-color:#081633}
.panel{position:absolute;left:36px;width:791px;border-radius:14px;background:#fff;border:1.5px solid #dbe5f2;box-shadow:0 6px 18px #17395714}
.card{position:absolute;top:558px;width:368px;height:142px;border-radius:12px;background:#fff;box-shadow:0 4px 14px #1739571f;padding:14px 14px 0 80px}
.card h3{font-size:16px;line-height:1.36;font-weight:700;text-transform:uppercase;white-space:nowrap;letter-spacing:-.2px}
.card p{margin-top:5px;margin-left:-62px;font-size:14.5px;line-height:1.45;padding-left:14px;position:relative}
.card p:before,li:before{content:"";position:absolute;left:2px;top:.62em;width:5px;height:5px;border-radius:9px;background:#14213d}
ul{position:absolute;left:62px;width:372px;list-style:none;font-size:14.2px;line-height:22px}
li{position:relative;padding-left:14px;white-space:nowrap}
.medal{position:absolute;left:16px;top:14px;width:52px;height:66px}`;

const medal = (inner) => `<svg class="medal" viewBox="0 0 52 66"><path d="M14 42 7 64l8-4 5 6 6-20zM38 42l7 22-8-4-5 6-6-20z" fill="#b3202c"/><g fill="#d9a032">${Array.from({ length: 12 }, (_, i) => `<circle cx="${26 + 21 * Math.cos((i * Math.PI) / 6)}" cy="${26 + 21 * Math.sin((i * Math.PI) / 6)}" r="5"/>`).join("")}</g><circle cx="26" cy="26" r="22" fill="#e9b94b"/><circle cx="26" cy="26" r="17.5" fill="#fbe3a0" stroke="#c48a22" stroke-width="1.5"/><g transform="translate(14 14)" color="#8a5a0c">${inner}</g></svg>`;
const sparkle = (x, y, r, o = 0.6) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}" fill="#9cc3f5" opacity="${o}"/>`;
const defs = `<defs><linearGradient id="navy" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#0b2147"/><stop offset=".55" stop-color="#17417e"/><stop offset="1" stop-color="#0c2550"/></linearGradient><linearGradient id="au"><stop stop-color="#c98f27"/><stop offset=".5" stop-color="#f8d878"/><stop offset="1" stop-color="#d9a032"/></linearGradient></defs>`;
const award = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22-62h15L4-24h-14zM22-62H7L-4-24h14z" fill="#6f9bd3" opacity=".75"/><circle r="28" fill="url(#au)"/><circle r="22" fill="#23508f" stroke="#f8d878" stroke-width="1.5"/><path d="m0-14 4.1 8.4 9.2 1.3-6.7 6.5 1.6 9.2L0 7.1l-8.2 4.3 1.6-9.2-6.7-6.5 9.2-1.3z" fill="#f3c653"/></g>`;
const shapes = (w, top, bottom) => `<g fill="#5b93dd" opacity=".16"><path d="M0 ${top}h150L0 ${top + 150}z"/><path d="M0 ${top + 90}l90 90L0 ${bottom}z"/><path d="M${w} ${bottom}h-190L${w} ${bottom - 170}z"/></g><g fill="none" stroke="#8fb8ee" opacity=".3"><circle cx="${w - 10}" cy="${bottom - 67}" r="58" stroke-width="16"/><circle cx="34" cy="${bottom - 100}" r="8" stroke-width="2"/></g>`;

function poster(c) {
  return `<style>body{width:862px;height:1188px}</style>
<svg class="abs" width="862" height="1188">${defs}
  <path d="M0 0h862v230H0z" fill="#fff"/>
  <g fill="none" stroke="#e9bb55" opacity=".5">${[0, 6, 12, 18, 24].map((d) => `<path d="M0 ${118 + d}C60 ${100 + d} 90 ${165 - d} 170 ${140 + d / 2}"/>`).join("")}</g>
  <path d="M188 126h138l-14 15H174z" fill="url(#au)"/><path d="M572 134h10l-9 13h-10zM588 134h10l-9 13h-10zM604 134h10l-9 13h-10z" fill="#e9bb55"/>
  <path d="M0 200h270l22-24 h330l40-42h200v341H0z" fill="url(#navy)"/>
  <path d="M0 200h270l22-24h330l40-42h200" fill="none" stroke="url(#au)" stroke-width="3"/>
  ${shapes(862, 200, 475)}${award(800, 268)}${sparkle(726, 236, 12)}${sparkle(742, 288, 7)}${sparkle(832, 372, 9)}${sparkle(66, 262, 8)}
  <path d="M0 475h862v9H0z" fill="url(#au)"/><path d="M614 475h248v9H606z" fill="#b3202c"/>
  <path d="M0 880C30 1010 60 1080 150 1140H0z" fill="#123468"/><path d="M0 905c26 110 60 180 128 235h-34C40 1090 14 1020 0 960z" fill="url(#au)"/>
  <path d="M862 880c-30 130-60 200-150 260h150z" fill="#123468"/><path d="M862 905c-26 110-60 180-128 235h34c54-50 80-120 94-180z" fill="url(#au)"/>
  <path d="M0 1138h862v50H0z" fill="#0b1f45"/><path d="M0 1137h862v3H0z" fill="url(#au)"/>
</svg>
<div class="abs brand" style="left:52px;top:34px;font-size:15.5px"><img src="${RIVA}" style="height:62px">${`<span>${lines(c.riva)}</span>`}</div>
<div class="abs brand" style="left:520px;top:32px;font-size:15.5px"><img src="${CLUB}" style="height:66px"><span>${lines(c.club)}</span></div>
<div class="badge" style="top:178px"><span style="padding:7px 28px;font-size:19px">${esc(c.organiser)}</span></div>
<div class="abs head" style="left:0;width:862px;top:240px">
  <div class="gold fit" data-max="780" style="font-size:42px;line-height:58px">${esc(c.title[0])}</div>
  <div class="gold fit" data-max="780" style="font-size:37px;line-height:57px">${esc(c.title[1])}</div>
  <div class="gold fit" data-max="780" style="font-size:37px;line-height:57px">${esc(c.title[2])}</div>
</div>
<p class="abs" style="left:0;width:862px;top:424px;text-align:center;color:#fff;font-size:17px">${esc(c.subtitle)}</p>

<div class="panel" style="top:527px;height:191px"></div>
<div class="tab" style="top:508px">${icon("CalendarDays")}${esc(c.eventsHeading)}</div>
${c.events.map((e, i) => `<div class="card" style="left:${i ? 440 : 55}px">${medal(icon(i ? "Atom" : "Trophy"))}<h3 class="fit" data-max="278">${lines(e.name)}</h3><p><b>${esc(c.timeLabel)}</b> ${lines(e.time)}</p></div>`).join("")}

<div class="panel" style="top:757px;height:356px"></div>
<div class="tab" style="top:738px">${icon("Users")}${esc(c.whoHeading)}</div>
<p class="abs fit" data-max="745" style="left:62px;top:785px;font-size:14.6px;white-space:nowrap">${esc(c.who)}</p>
<div class="tab" style="top:824px">${icon("ClipboardCheck")}${esc(c.workHeading)}</div>
<ul style="top:871px">${c.work.map((x) => `<li class="fit" data-max="372">${esc(x)}</li>`).join("")}</ul>
<div class="tab" style="top:977px">${icon("Gift")}${esc(c.gainHeading)}</div>
<ul style="top:1024px">${c.gain.map((x) => `<li class="fit" data-max="372">${esc(x)}</li>`).join("")}</ul>

<div class="abs" style="left:446px;top:842px;width:364px;height:254px;border-radius:12px;border:3px solid #d9a032;background:linear-gradient(135deg,#0b2147,#1a4788 60%,#0c2550);color:#fff;text-align:center">
  <p class="fit" data-max="336" style="position:absolute;left:0;right:0;top:27px;font-size:13.4px;white-space:nowrap">${esc(c.register)}</p>
  <div style="position:absolute;left:119px;top:54px;width:120px;height:120px;border-radius:8px;overflow:hidden;background:#fff;outline:2px solid #e9bb55;outline-offset:4px">${qr}</div>
  <p style="position:absolute;left:18px;right:18px;top:188px;padding-top:8px;border-top:1px solid #e9bb5580;font-size:13.4px;line-height:1.5;text-align:left"><b style="color:#f3c653">${esc(c.noteLabel)}</b> ${esc(c.note)}</p>
</div>
<div class="abs" style="left:498px;top:824px;width:260px;height:36px;background:linear-gradient(90deg,#d9a032,#fbe08c,#d9a032);clip-path:polygon(0 0,100% 0,calc(100% - 12px) 100%,12px 100%);display:grid;place-items:center;font-weight:700;font-size:16.5px;text-transform:uppercase;color:#0b1f45">${esc(c.registerHeading)}</div>
<div class="abs" style="left:0;top:1141px;width:862px;height:47px;display:flex;align-items:center;justify-content:center;gap:10px;color:#fff;font-size:17px"><span style="display:grid;place-items:center;width:29px;height:29px;border-radius:50%;background:#e9bb55;color:#0b1f45">${icon("Phone", 17)}</span><b style="color:#f3c653;text-transform:uppercase">${esc(c.contactLabel)}</b>${esc(c.contact)}</div>`;
}

function banner(c) {
  return `<style>body{width:800px;height:450px}</style>
<svg class="abs" width="800" height="450">${defs}<path d="M0 0h800v120H0z" fill="#fff"/><path d="M0 92h800v358H0z" fill="url(#navy)"/>${shapes(800, 92, 442)}
<path d="M0 90h800v3H0z" fill="url(#au)"/><path d="M0 441h800v9H0z" fill="url(#au)"/><path d="M560 441h240v9H552z" fill="#b3202c"/>${award(746, 160, 0.72)}${sparkle(70, 150, 11)}${sparkle(100, 192, 6)}</svg>
<div class="abs brand" style="left:36px;top:15px;font-size:14.5px"><img src="${RIVA}" style="height:58px"><span>${lines(c.riva)}</span></div>
<div class="abs brand" style="left:500px;top:14px;font-size:14.5px"><img src="${CLUB}" style="height:62px"><span>${lines(c.club)}</span></div>
<div class="abs head" style="left:0;width:800px;top:120px">
  <div class="fit" data-max="560" style="color:#fff;font-size:38px;line-height:62px">${esc(c.banner.title[0])}</div>
  <div class="gold fit" data-max="720" style="font-size:52px;line-height:70px">${esc(c.banner.title[1])}</div>
  <div class="gold fit" data-max="720" style="font-size:52px;line-height:70px">${esc(c.banner.title[2])}</div>
</div>
<div class="abs" style="left:0;width:800px;top:352px;display:flex;justify-content:center;gap:18px;font-size:23px;color:#fff">${c.banner.dates.map(([n, d]) => `<span style="border:2px solid #e9bb55;border-radius:12px;padding:9px 20px;background:#0b1f45b0;white-space:nowrap"><b style="color:#f3c653">${esc(n)}</b>&nbsp; ${esc(d)}</span>`).join("")}</div>`;
}

// dòng nào dài hơn khung thì tự thu nhỏ chữ cho vừa
const FIT = `<script>document.fonts.ready.then(()=>{for(const e of document.querySelectorAll(".fit")){const max=+e.dataset.max,r=document.createRange();r.selectNodeContents(e);let s=parseFloat(getComputedStyle(e).fontSize);while(r.getBoundingClientRect().width>max&&s>9)e.style.fontSize=(s-=.25)+"px"}})</script>`;
const page = (locale, body) => `<!doctype html><html lang="${locale}"><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;700&family=Montserrat:wght@800&subset=vietnamese&display=block"><style>${CSS}</style><body>${body}${FIT}</body></html>`;

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ap-phich-"));
fs.mkdirSync(out, { recursive: true });
for (const [locale, c] of Object.entries(CONTENT)) {
  for (const [suffix, html, w, h] of [["", poster(c), 862, 1188], ["-banner", banner(c), 800, 450]]) {
    const name = `${FILE}${suffix}-${locale}`;
    const src = path.join(tmp, `${name}.html`);
    const png = path.join(tmp, `${name}.png`);
    fs.writeFileSync(src, page(locale, html));
    execFileSync(chrome, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=2", `--user-data-dir=${path.join(tmp, "profile")}`, `--window-size=${w},${h}`, "--virtual-time-budget=10000", `--screenshot=${png}`, pathToFileURL(src).href], { stdio: "ignore", timeout: 60000 });
    await sharp(png).webp({ quality: 86 }).toFile(path.join(out, `${name}.webp`));
    console.log(`✔ ${name}.webp`);
  }
}
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
