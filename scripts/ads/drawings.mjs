// Original paper-cut drawings for the demo ads. They show a kind of product, not any brand's design.

/** Grain and a soft edge shadow, so each shape reads as a piece of cut paper. */
const PAPER = `<defs>
  <filter id="paper" x="-10%" y="-10%" width="120%" height="125%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="4" result="noise"/>
    <feColorMatrix in="noise" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0.5 0 0 0 -0.17" result="grain"/>
    <feComposite in="grain" in2="SourceAlpha" operator="in" result="cut"/>
    <feMerge result="sheet"><feMergeNode in="SourceGraphic"/><feMergeNode in="cut"/></feMerge>
    <feDropShadow in="sheet" dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity="0.32"/>
  </filter>
</defs>`;

const cut = (content) => `<g filter="url(#paper)">${content}</g>`;
const shape = (d, fill) => cut(`<path d="${d}" fill="${fill}"/>`);
const svg = (viewBox, css, content) => `<svg viewBox="${viewBox}" style="position:absolute;overflow:visible;${css}">${PAPER}${content}</svg>`;

const UPPER = "M66 376 C56 326 92 290 164 270 C258 244 340 210 404 152 C432 126 462 108 492 110 C520 128 540 144 562 156 C616 188 684 190 742 162 C800 132 850 106 892 110 C916 114 924 152 928 204 C934 274 942 326 938 376 Z";
const SLIP_ON = "M66 376 C54 322 96 288 176 266 C290 236 380 206 452 164 C476 150 496 146 512 152 C560 196 690 204 790 170 C840 152 880 146 906 154 C926 214 942 316 938 376 Z";
const SOLE = "M36 384 C40 362 62 358 90 362 C310 386 690 386 932 358 C960 356 974 378 968 410 C962 446 934 466 890 466 L150 466 C78 466 30 434 36 384 Z";

const TEXTURES = {
  plain: () => "",
  dots: (ink) => `<pattern id="t" width="22" height="22" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="3.4" fill="${ink}"/><circle cx="17" cy="17" r="3.4" fill="${ink}"/></pattern>`,
  lines: (ink) => `<pattern id="t" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><path d="M0 4H16" stroke="${ink}" stroke-width="3"/></pattern>`,
  weave: (ink) => `<pattern id="t" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M2 8h11M15 21h11" stroke="${ink}" stroke-width="4" stroke-linecap="round"/></pattern>`,
};

export function shoe(css, { upper, panel, lining, lace, sole, tread, ink, texture, hasLaces = true }) {
  const outline = hasLaces ? UPPER : SLIP_ON;
  const laces = [[352, 200, 430, 256], [388, 170, 472, 228], [422, 142, 508, 198], [456, 118, 540, 168]];
  return svg("0 0 1000 500", css, `
    <ellipse cx="500" cy="474" rx="470" ry="16" fill="#000" opacity="0.16"/>
    <defs>${TEXTURES[texture](ink)}</defs>
    ${hasLaces ? shape("M424 168 C432 104 462 58 510 52 C540 56 552 104 566 170 Z", panel) : ""}
    ${shape(hasLaces ? "M486 116 C600 92 780 88 894 112 C880 200 560 230 486 116 Z" : "M500 156 C620 128 800 128 906 156 C880 220 560 226 500 156 Z", lining)}
    ${cut(`<path d="${outline}" fill="${upper}"/>${texture === "plain" ? "" : `<path d="${outline}" fill="url(#t)"/>`}`)}
    ${shape(hasLaces ? "M800 138 C840 116 870 108 892 110 C916 114 924 152 928 204 C934 274 942 326 938 376 L790 376 C826 300 830 214 800 138 Z" : "M556 184 C596 196 636 198 676 196 C660 246 640 282 612 306 C584 276 564 232 556 184 Z", panel)}
    ${shape("M66 376 C58 340 76 310 116 288 C168 304 206 336 218 376 Z", panel)}
    ${hasLaces ? shape("M322 218 C388 180 426 138 462 112 C474 108 484 108 492 110 C520 128 540 144 566 158 C528 218 452 272 384 296 C350 280 330 252 322 218 Z", panel) : ""}
    ${hasLaces ? laces.map(([x1, y1, x2, y2]) => cut(`<path d="M${x1} ${y1} Q${(x1 + x2) / 2 + 14} ${(y1 + y2) / 2 - 16} ${x2} ${y2}" stroke="${lace}" stroke-width="17" stroke-linecap="round" fill="none"/>`)).join("") : ""}
    ${shape(SOLE, sole)}
    <path d="M52 424 C70 452 104 466 150 466 L890 466 C930 466 956 450 965 424 C700 444 300 444 52 424 Z" fill="${tread}"/>`);
}

export const kettle = (css) => svg("0 0 900 800", css, `
  <ellipse cx="470" cy="748" rx="330" ry="20" fill="#000" opacity="0.18"/>
  ${cut('<path d="M300 610 C210 600 196 520 186 420 C178 336 150 272 74 262" stroke="#33312f" stroke-width="40" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')}
  ${cut('<path d="M636 296 C800 262 846 366 804 470 C780 530 730 562 676 566" stroke="#8a5a3a" stroke-width="46" stroke-linecap="round" fill="none"/>')}
  ${shape("M330 250 L618 250 C640 420 690 560 716 690 C718 716 706 726 684 726 L262 726 C240 726 230 714 234 690 C262 560 308 420 330 250 Z", "#3b3936")}
  ${shape("M330 250 L420 250 C404 420 372 580 350 726 L262 726 C240 726 230 714 234 690 C262 560 308 420 330 250 Z", "#4a4743")}
  ${shape("M306 224 H642 C656 224 660 236 656 250 C652 266 644 270 632 270 H316 C304 270 296 264 292 250 C288 236 292 224 306 224 Z", "#2a2826")}
  ${shape("M440 176 C440 150 508 150 508 176 L500 226 H448 Z", "#8a5a3a")}`);

export const coffeeMaker = (css) => svg("0 0 800 900", css, `
  <ellipse cx="400" cy="858" rx="350" ry="20" fill="#000" opacity="0.18"/>
  ${shape("M470 70 H700 C716 70 724 80 724 96 V850 H470 Z", "#3f5a44")}
  ${shape("M110 90 C110 74 120 66 136 66 H724 V270 H136 C120 270 110 260 110 244 Z", "#4c6b51")}
  ${shape("M196 270 H484 L430 372 H250 Z", "#2f4434")}
  ${shape("M84 790 H740 C752 790 758 798 758 810 V852 H66 V810 C66 798 72 790 84 790 Z", "#33493a")}
  ${cut('<path d="M452 500 C560 480 566 690 440 700" stroke="#33493a" stroke-width="34" fill="none" stroke-linecap="round"/>')}
  ${shape("M250 430 H430 C436 470 486 520 486 620 C486 720 440 784 404 786 H276 C240 784 194 720 194 620 C194 520 244 470 250 430 Z", "#e4ebdd")}
  ${shape("M200 590 C280 566 400 616 481 586 C492 700 440 784 404 786 H276 C240 784 188 710 200 590 Z", "#5a3522")}
  ${shape("M236 404 H444 V438 H236 Z", "#33493a")}
  ${shape("M600 150 a44 44 0 1 0 0.1 0 Z", "#e9c46a")}
  <path d="M600 194 V164" stroke="#33493a" stroke-width="9" stroke-linecap="round"/>`);

export const espresso = (css) => svg("0 0 1000 1200", css, `
  ${cut('<rect x="-200" y="960" width="1400" height="420" fill="#8b4a22"/>')}
  ${cut('<path d="M-200 1050 H1200 M-200 1160 H1200" stroke="#7a3f1c" stroke-width="8"/>')}
  ${shape("M80 250 C80 220 98 204 126 204 H900 C928 204 946 220 946 250 V500 H80 Z", "#b3261e")}
  ${shape("M560 500 H946 V966 H560 Z", "#8f1c17")}
  ${shape("M80 900 H946 V980 H80 Z", "#2a1713")}
  ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<rect x="${120 + i * 56}" y="920" width="34" height="14" rx="7" fill="#5d3a30"/>`).join("")}
  ${[700, 800].map((x) => shape(`M${x} 300 a40 40 0 1 0 0.1 0 Z`, "#f1dcc0")).join("")}
  <path d="M700 340 L722 318 M800 340 V310" stroke="#8f1c17" stroke-width="9" stroke-linecap="round"/>
  ${cut('<path d="M880 500 C900 620 870 700 890 800" stroke="#d9cbbb" stroke-width="24" stroke-linecap="round" fill="none"/>')}
  ${shape("M190 500 H470 V566 H190 Z", "#3a221c")}
  ${shape("M214 566 H446 L424 640 H236 Z", "#d9cbbb")}
  ${cut('<path d="M236 604 L-70 650" stroke="#c98b52" stroke-width="60" stroke-linecap="round"/>')}
  <path d="M304 640 V752 M356 640 V752" stroke="#e2a25a" stroke-width="12" stroke-linecap="round"/>
  ${cut('<path d="M424 772 C500 760 500 852 412 850" stroke="#f1dcc0" stroke-width="24" fill="none"/>')}
  ${shape("M222 746 H438 C440 830 408 892 372 900 H288 C252 892 220 830 222 746 Z", "#f7e8d3")}
  ${shape("M240 746 H420 C420 770 400 780 330 780 C260 780 240 770 240 746 Z", "#6b3a1d")}`);

export const grinder = (css) => svg("0 0 700 900", css, `
  <ellipse cx="350" cy="862" rx="250" ry="18" fill="#000" opacity="0.2"/>
  ${shape("M168 60 H532 L462 250 H238 Z", "#f4dcc0")}
  ${shape("M196 132 C260 112 430 150 506 128 L462 250 H238 Z", "#5a321c")}
  ${[[262, 176], [318, 196], [378, 178], [432, 200], [292, 222], [402, 224]].map(([x, y]) => `<g transform="translate(${x} ${y}) rotate(${x})"><ellipse rx="19" ry="12" fill="#7a4828"/><path d="M-15 0 Q0 6 15 0" stroke="#3f2010" stroke-width="3" fill="none"/></g>`).join("")}
  ${shape("M150 40 H550 C562 40 562 74 550 74 H150 C138 74 138 40 150 40 Z", "#2c2320")}
  ${shape("M222 250 H478 C492 250 498 258 498 272 V560 H202 V272 C202 258 208 250 222 250 Z", "#38302c")}
  ${shape("M202 290 H498 V336 H202 Z", "#c65f2e")}
  ${Array.from({ length: 13 }, (_, i) => `<path d="M${222 + i * 21.5} 298 V${i % 3 === 0 ? 326 : 316}" stroke="#fbe6cf" stroke-width="5" stroke-linecap="round"/>`).join("")}
  ${shape("M498 410 H548 C566 410 566 490 548 490 H498 Z", "#c65f2e")}
  ${shape("M270 560 H430 L414 612 H286 Z", "#241c19")}
  ${shape("M236 640 H464 L446 810 H254 Z", "#f4dcc0")}
  ${shape("M242 700 C310 684 390 716 458 698 L446 810 H254 Z", "#6e4024")}
  ${shape("M160 806 H540 C552 806 558 814 558 826 V862 H142 V826 C142 814 148 806 160 806 Z", "#2c2320")}`);

const tree = (x, y, s) => `<path d="M${x} ${y} l${26 * s} ${54 * s} h${-52 * s} Z M${x} ${y + 30 * s} l${34 * s} ${62 * s} h${-68 * s} Z" fill="#2f5d50"/>`;
export const travelMug = (css) => svg("0 0 500 900", css, `
  <ellipse cx="250" cy="864" rx="150" ry="16" fill="#22364a" opacity="0.22"/>
  ${shape("M118 190 H382 C394 190 398 200 398 214 L386 830 C384 852 372 862 350 862 H150 C128 862 116 852 114 830 L102 214 C102 200 106 190 118 190 Z", "#c8452f")}
  <clipPath id="mug"><path d="M102 214 H398 L386 830 C384 852 372 862 350 862 H150 C128 862 116 852 114 830 Z"/></clipPath>
  <g clip-path="url(#mug)">
    ${shape("M60 640 C150 570 260 610 330 640 C380 660 420 640 460 620 V900 H60 Z", "#f7f3ea")}
    ${tree(168, 520, 1.15)}${tree(330, 560, 0.95)}
    ${[[150, 290], [230, 350], [330, 280], [290, 440], [170, 440], [360, 400], [240, 260]].map(([x, y]) => `<path d="M${x - 13} ${y} H${x + 13} M${x} ${y - 13} V${y + 13} M${x - 9} ${y - 9} L${x + 9} ${y + 9} M${x + 9} ${y - 9} L${x - 9} ${y + 9}" stroke="#f7f3ea" stroke-width="5" stroke-linecap="round"/>`).join("")}
    ${shape("M212 700 h84 v76 h-84 Z", "#e9b44c")}${shape("M198 706 l56 -52 l56 52 Z", "#22364a")}
    <path d="M242 776 v-40 h24 v40 Z" fill="#22364a"/>
  </g>
  ${shape("M104 120 H396 C408 120 412 130 410 142 L404 200 H96 L90 142 C88 130 92 120 104 120 Z", "#22364a")}
  ${shape("M168 86 H292 C302 86 304 94 304 104 V122 H158 V104 C158 94 160 86 168 86 Z", "#31506b")}`);
