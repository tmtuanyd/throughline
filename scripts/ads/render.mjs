// Composes the demo ads from the drawings in drawings.mjs and saves them to public/ads.
// Needs Google Chrome. Run once: node scripts/ads/render.mjs
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import { coffeeMaker, espresso, grinder, kettle, shoe, travelMug } from "./drawings.mjs";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const FEED = [1080, 1350];
const STORY = [1080, 1920];

const words = (text, css) => `<h1 style="position:absolute;margin:0;${css}">${text}</h1>`;

const ADS = [
  ["allbirds", "AB-01", FEED, "Allbirds", "#c9d3dc", `
    ${words("The original,<br>rethought.", "left:72px;top:84px;font:500 132px/0.98 'Newsreader';letter-spacing:-4px;color:#1d2b45")}
    ${shoe("width:1010px;left:35px;top:640px", { upper: "#34476f", panel: "#26365a", lining: "#8d93a0", lace: "#5b6e98", sole: "#f6f2e8", tread: "#ddd6c6", ink: "#2a3b60", texture: "weave" })}`],
  ["allbirds", "AB-02", FEED, "Allbirds", "#6f8790", `
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(102deg,transparent 0 34px,#ffffff2e 34px 37px,transparent 37px 90px)"></div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:560px;background:#dfe5e4"></div>
    ${shoe("width:940px;left:70px;top:610px", { upper: "#8b9294", panel: "#6d7577", lining: "#c3c9ca", lace: "#dfe4e4", sole: "#f7f9f8", tread: "#b9c3c3", ink: "#747c7e", texture: "dots" })}
    ${words("Rain?<br>Walk anyway.", "left:72px;top:90px;font:700 136px/0.95 'Archivo';letter-spacing:-5px;color:#fff")}`],
  ["allbirds", "AB-03", FEED, "Allbirds", "#d5dcc6", `
    <div style="position:absolute;left:90px;right:90px;top:330px;height:760px;border-radius:70px;background:#eef1e4;border:10px solid #7d8a63"></div>
    <div style="position:absolute;left:430px;top:262px;width:220px;height:74px;border:10px solid #7d8a63;border-bottom:0;border-radius:34px 34px 0 0"></div>
    ${shoe("width:740px;left:170px;top:560px", { upper: "#b9c1a6", panel: "#8f9a78", lining: "#4d583a", lace: "#f3f4ea", sole: "#fbfbf4", tread: "#d5d9c6", ink: "#a4ad8f", texture: "lines" })}
    ${words("Pack one pair.", "left:0;right:0;text-align:center;top:92px;font:600 118px/1 'Archivo';letter-spacing:-4px;color:#3d4a2a")}`],
  ["allbirds", "AB-04", STORY, "Allbirds", "#b98f6b", `
    <div style="position:absolute;left:0;right:0;top:980px;height:14px;background:#f3e6d6"></div>
    <div style="position:absolute;left:540px;top:980px;width:14px;bottom:0;background:#f3e6d6"></div>
    ${shoe("width:980px;left:50px;top:760px", { upper: "#ecd9c0", panel: "#d6b992", lining: "#8a5f3c", lace: "#fffaf2", sole: "#fff8ec", tread: "#dcc3a2", ink: "#dcc4a4", texture: "plain" })}
    ${words("Court style,<br>commute<br>pace.", "left:76px;top:210px;font:700 146px/0.94 'Archivo';letter-spacing:-6px;color:#fff6ea")}`],
  ["allbirds", "AB-05", FEED, "Allbirds", "#f3cf57", `
    <div style="position:absolute;width:820px;height:820px;border-radius:50%;background:#fbeaa9;left:130px;top:330px"></div>
    ${shoe("width:900px;left:90px;top:540px", { upper: "#4d93c0", panel: "#2f6f9b", lining: "#1f5673", sole: "#fffdf4", tread: "#e6dcb8", ink: "#4385b0", texture: "lines", hasLaces: false })}
    ${words("No laces.", "left:72px;top:80px;font:700 158px/1 'Archivo';letter-spacing:-7px;color:#1f5673")}
    ${words("No plans.", "right:72px;bottom:120px;font:700 158px/1 'Archivo';letter-spacing:-7px;color:#1f5673")}`],
  ["allbirds", "AB-06", STORY, "Allbirds", "#dfe0d3", `
    <div style="position:absolute;left:0;right:0;top:0;height:720px;background:#59614a"></div>
    ${shoe("width:960px;left:60px;top:860px", { upper: "#eceadf", panel: "#6b7552", lining: "#434b33", lace: "#59614a", sole: "#fffef8", tread: "#59614a", ink: "#cfcdbd", texture: "dots" })}
    ${words("For days<br>that change<br>their mind", "left:76px;top:190px;font:500 146px/0.96 'Newsreader';letter-spacing:-5px;color:#eef0e2")}`],
  ["fellow", "FE-01", FEED, "Fellow", "#d8d2ca", `
    <div style="position:absolute;left:0;right:0;bottom:0;height:330px;background:#bcb2a6"></div>
    ${kettle("width:860px;left:110px;top:460px")}
    ${words("A slower pour,<br>on purpose.", "left:72px;top:90px;font:400 124px/1 'Newsreader';letter-spacing:-4px;color:#2c2722")}`],
  ["fellow", "FE-02", FEED, "Fellow", "#c3cbb4", `
    ${coffeeMaker("width:700px;left:320px;top:470px")}
    ${words("Good coffee,<br>minus the<br>homework.", "left:72px;top:84px;font:700 118px/0.98 'Archivo';letter-spacing:-5px;color:#23331f")}`],
  ["fellow", "FE-03", STORY, "Fellow", "#1c0f0b", `
    ${espresso("width:1000px;left:60px;top:680px")}
    ${words("Espresso<br>without<br>the nerves", "left:76px;top:210px;font:500 170px/0.94 'Newsreader';letter-spacing:-6px;color:#ffeedd")}`],
  ["fellow", "FE-04", FEED, "Fellow", "#e6b48a", `
    <div style="position:absolute;left:540px;right:0;top:0;bottom:0;background:#dd9b69"></div>
    ${grinder("width:640px;left:220px;top:420px")}
    ${words("One grinder,", "left:72px;top:90px;font:700 122px/1 'Archivo';letter-spacing:-5px;color:#2a1a10")}
    ${words("everyone’s coffee.", "left:72px;top:216px;font:700 108px/1 'Archivo';letter-spacing:-5px;color:#2a1a10")}`],
  ["fellow", "FE-05", FEED, "Fellow", "#aebfd0", `
    <div style="position:absolute;left:-200px;right:-200px;bottom:-420px;height:900px;border-radius:50%;background:#eef3f7"></div>
    ${travelMug("width:500px;left:290px;top:350px")}
    ${words("A small holiday,<br>16 oz at a time.", "left:0;right:0;text-align:center;top:96px;font:500 112px/1.02 'Newsreader';letter-spacing:-3px;color:#22364a")}`],
];

const page = ([width, height], brand, background, body) => `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=block" rel="stylesheet">
<body style="margin:0;width:${width}px;height:${height}px;position:relative;overflow:hidden;background:${background};isolation:isolate">${body}
<div style="position:absolute;left:0;right:0;bottom:0;padding:16px 0;text-align:center;font:500 22px 'Archivo';background:#000000b3;color:#fff">Concept made for a software demo. Not an ad by ${brand}.</div>`;

const run = promisify(execFile);
const temp = await mkdtemp(path.join(tmpdir(), "ads-"));
const only = process.argv[2];
await Promise.all(
  [0, 1, 2].map(async (lane) => {
    for (const [slug, code, size, brand, background, body] of ADS.filter((ad, i) => i % 3 === lane && (!only || ad[1] === only))) {
      const html = path.join(temp, `${code}.html`);
      const png = path.join(temp, `${code}.png`);
      await writeFile(html, page(size, brand, background, body));
      await run(CHROME, ["--headless=new", `--user-data-dir=${path.join(temp, `profile-${lane}`)}`, "--hide-scrollbars", `--window-size=${size.join(",")}`, "--virtual-time-budget=9000", `--screenshot=${png}`, `file://${html}`], { timeout: 40_000 });
      await mkdir(`public/ads/${slug}`, { recursive: true });
      await sharp(png).resize(864).jpeg({ quality: 86 }).toFile(`public/ads/${slug}/${code}.jpg`);
      console.log(code);
    }
  }),
);
await rm(temp, { recursive: true, force: true });
