// Composes the demo ads from the brands' public product photos and saves them to public/ads.
// Needs Google Chrome. Run once: node scripts/ads/render.mjs
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";

const CHROME = process.env.CHROME_PATH ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const AB = "https://cdn.shopify.com/s/files/1/1104/4168/files/";
const FE = "https://cdn.shopify.com/s/files/1/0057/6235/1219/files/";
const FEED = [1080, 1350];
const STORY = [1080, 1920];

const photo = (src, css, blend = "multiply") => `<img src="${src}&width=1600" style="position:absolute;mix-blend-mode:${blend};${css}">`;
const words = (text, css) => `<h1 style="position:absolute;margin:0;${css}">${text}</h1>`;

const ADS = [
  ["allbirds", "AB-01", FEED, "Allbirds", "#c9d3dc", `
    ${words("The original,<br>rethought.", "left:72px;top:84px;font:500 132px/0.98 'Newsreader';letter-spacing:-4px;color:#1d2b45")}
    ${photo(AB + "A12799W-SHADOWBLUE_SIDE_TRANSPARENT.png?v=1793835066", "width:1180px;left:-40px;top:330px")}`],
  ["allbirds", "AB-02", FEED, "Allbirds", "#6f8790", `
    <div style="position:absolute;inset:0;background:repeating-linear-gradient(102deg,transparent 0 34px,#ffffff2e 34px 37px,transparent 37px 90px)"></div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:560px;background:#dfe5e4"></div>
    ${photo(AB + "AB006VM_SHOE_LEFT_GLOBAL_MENS_WOOL_RUNNER_MIZZLE2_LIGHT_GREY_NATURAL_WHITE_532196c4-7c69-4dba-a4ba-c1056eed1c9e.png?v=1797872416", "width:1060px;left:10px;top:420px")}
    ${words("Rain?<br>Walk anyway.", "left:72px;top:90px;font:700 136px/0.95 'Archivo';letter-spacing:-5px;color:#fff")}`],
  ["allbirds", "AB-03", FEED, "Allbirds", "#d5dcc6", `
    <div style="position:absolute;left:90px;right:90px;top:330px;height:760px;border-radius:70px;background:#eef1e4;border:10px solid #7d8a63"></div>
    <div style="position:absolute;left:430px;top:262px;width:220px;height:74px;border:10px solid #7d8a63;border-bottom:0;border-radius:34px 34px 0 0"></div>
    ${photo(AB + "A12766W-BLIZZARD_SOFTEUCALYPTUS_SIDE_TRANSPARENT.png?v=1793826164", "width:860px;left:110px;top:290px")}
    ${words("Pack one pair.", "left:0;right:0;text-align:center;top:92px;font:600 118px/1 'Archivo';letter-spacing:-4px;color:#3d4a2a")}`],
  ["allbirds", "AB-04", STORY, "Allbirds", "#b98f6b", `
    <div style="position:absolute;left:0;right:0;top:980px;height:14px;background:#f3e6d6"></div>
    <div style="position:absolute;left:540px;top:980px;width:14px;bottom:0;background:#f3e6d6"></div>
    ${photo(AB + "A11838_25Q3_Cruiser_Rugged_Beige_Rugged_Beige_PDP_LEFT-2000x2000.png?v=1751901318", "width:1180px;left:-50px;top:480px", "normal")}
    ${words("Court style,<br>commute<br>pace.", "left:76px;top:210px;font:700 146px/0.94 'Archivo';letter-spacing:-6px;color:#fff6ea")}`],
  ["allbirds", "AB-05", FEED, "Allbirds", "#f3cf57", `
    <div style="position:absolute;width:820px;height:820px;border-radius:50%;background:#fbeaa9;left:130px;top:330px"></div>
    ${photo(AB + "All-birds_0005_43458c4f-246f-41b5-8016-db9cca7dae6d.png?v=1793829121", "width:1080px;left:0;top:230px", "normal")}
    ${words("No laces.", "left:72px;top:80px;font:700 158px/1 'Archivo';letter-spacing:-7px;color:#1f5673")}
    ${words("No plans.", "right:72px;bottom:120px;font:700 158px/1 'Archivo';letter-spacing:-7px;color:#1f5673")}`],
  ["allbirds", "AB-06", STORY, "Allbirds", "#dfe0d3", `
    <div style="position:absolute;left:0;right:0;top:0;height:720px;background:#59614a"></div>
    ${photo(AB + "A12519_26Q1_Dasher-NZ-Light-Burnt-Olive-Natural-White-Sole_PDP_LEFT.png?v=1768948277", "width:1120px;left:-20px;top:500px")}
    ${words("For days<br>that change<br>their mind", "left:76px;top:190px;font:500 146px/0.96 'Newsreader';letter-spacing:-5px;color:#eef0e2")}`],
  ["fellow", "FE-01", FEED, "Fellow", "#d8d2ca", `
    <div style="position:absolute;left:0;right:0;bottom:0;height:330px;background:#bcb2a6"></div>
    ${photo(FE + "Web_PDP_ReBrew_Stagg_v1_MB.png?v=1773427094", "width:960px;left:60px;top:270px")}
    ${words("A slower pour,<br>on purpose.", "left:72px;top:90px;font:400 124px/1 'Newsreader';letter-spacing:-4px;color:#2c2722")}`],
  ["fellow", "FE-02", FEED, "Fellow", "#c3cbb4", `
    ${photo(FE + "Fellow_Aiden_PDP_Images_Woodland.png?v=1773421041", "width:1000px;left:200px;top:300px")}
    ${words("Good coffee,<br>minus the<br>homework.", "left:72px;top:84px;font:700 118px/0.98 'Archivo';letter-spacing:-5px;color:#23331f")}`],
  ["fellow", "FE-03", STORY, "Fellow", "#1c0f0b", `
    ${photo(FE + "PDP-EspressoSeries1-CherryRed-05.png?v=1773352064", "height:1920px;width:1920px;left:-330px;top:0;object-fit:cover", "normal")}
    <div style="position:absolute;inset:0;background:linear-gradient(#160a06e6 0,#160a0600 48%)"></div>
    ${words("Espresso<br>without<br>the nerves", "left:76px;top:210px;font:500 170px/0.94 'Newsreader';letter-spacing:-6px;color:#ffeedd")}`],
  ["fellow", "FE-04", FEED, "Fellow", "#e6b48a", `
    <div style="position:absolute;left:540px;right:0;top:0;bottom:0;background:#dd9b69"></div>
    ${photo(FE + "PDP_Opus2_Black_Black.png?v=1771549610", "width:980px;left:50px;top:350px")}
    ${words("One grinder,", "left:72px;top:90px;font:700 122px/1 'Archivo';letter-spacing:-5px;color:#2a1a10")}
    ${words("everyone’s coffee.", "left:72px;top:216px;font:700 108px/1 'Archivo';letter-spacing:-5px;color:#2a1a10")}`],
  ["fellow", "FE-05", FEED, "Fellow", "#aebfd0", `
    <div style="position:absolute;left:-200px;right:-200px;bottom:-420px;height:900px;border-radius:50%;background:#eef3f7"></div>
    ${photo(FE + "110325_Holiday_Custom_Carters_PDP_Lifestyle_White.png?v=1762213609", "width:1000px;left:40px;top:300px")}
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
