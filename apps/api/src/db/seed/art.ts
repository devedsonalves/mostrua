import sharp from 'sharp'

/** Ilustrações das lojas de demonstração, para o seed não depender de fotos externas. Tela de 1200x1600. */
const shade = (hex: string, amount: number) =>
  '#' + [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16)
    return Math.round(amount < 0 ? c * (1 + amount) : c + (255 - c) * amount).toString(16).padStart(2, '0')
  }).join('')

type Draw = (c: string) => string
const line = (c: string) => `fill="none" stroke="${shade(c, -0.35)}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`
const body = 'fill="url(#f)"'
const dark = (c: string) => `fill="${shade(c, -0.28)}"`
const legs = (c: string, pts: [number, number, number, number][]) =>
  pts.map(([x1, y1, x2, y2]) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${shade(c, -0.1)}" stroke-width="24" stroke-linecap="round"/>`).join('')

export const ART = {
  blazer: (c) => `<path ${dark(c)} d="M470 380h260l-120 345h-20z"/>
    <path ${body} d="M480 350c-70 20-140 45-175 85-40 130-75 420-85 660l115 15 45-400c10 170 0 400-15 560 80 25 170 32 235 25V720L480 350z"/>
    <path ${body} d="M720 350c70 20 140 45 175 85 40 130 75 420 85 660l-115 15-45-400c-10 170 0 400 15 560-80 25-155 32-235 25V720l120-370z"/>
    <path fill="${shade(c, 0.1)}" d="M480 350l-70 190 70 20-35 45 155 215-100-470zM720 350l70 190-70 20 35 45-155 215 100-470z"/>
    <path ${line(c)} d="M600 820v470M380 710l8 120M820 710l-8 120M410 960h110M790 960H680"/><circle cx="628" cy="880" r="13" ${dark(c)}/><circle cx="628" cy="1000" r="13" ${dark(c)}/>`,
  dress: (c) => `<path ${dark(c)} d="M500 300h200l-10 110q-90 100-180 0z"/>
    <path ${body} d="M500 290l-22 5c5 130-15 190-55 260 35 110 40 170 15 260-40 180-95 380-135 560 190 60 405 60 594 0-40-180-95-380-135-560-25-90-20-150 15-260-40-70-60-130-55-260l-22-5c-10 110-40 170-100 170S510 400 500 290z"/>
    <path ${line(c)} d="M438 815c110 25 214 25 324 0M500 850c-20 170-50 340-85 520M600 860v540M700 850c20 170 50 340 85 520"/>`,
  trousers: (c) => `<path ${body} d="M430 300h340c25 320 70 720 95 1060H640L600 620l-40 740H335c25-340 70-740 95-1060z"/>
    <path ${dark(c)} d="M428 300h344l4 62H424z"/><path ${line(c)} d="M600 362v190M470 390q-5 80-50 110M730 390q5 80 50 110M490 560l-40 780M710 560l40 780"/><circle cx="600" cy="331" r="11" fill="${shade(c, 0.4)}"/>`,
  shirt: (c) => `<path ${dark(c)} d="M500 350h200l-60 110h-80z"/>
    <path ${body} d="M490 350c-70 22-150 50-190 95-45 160-80 360-95 560l110 18 55-290c10 160 5 330-5 480 150 35 320 35 470 0-10-150-15-320-5-480l55 290 110-18c-15-200-50-400-95-560-40-45-120-73-190-95L600 470z"/>
    <path fill="${shade(c, 0.16)}" d="M490 350l-35 70 85 100 60-50zM710 350l35 70-85 100-60-50z"/>
    <path ${line(c)} d="M600 480v755M370 733l10-120M830 733l-10-120"/>${[580, 720, 860, 1000, 1140].map((y) => `<circle cx="600" cy="${y}" r="9" ${dark(c)}/>`).join('')}`,
  coat: (c) => `<path ${dark(c)} d="M480 300h240l-110 390h-20z"/>
    <path ${body} d="M480 280c-70 20-150 50-185 95-45 150-80 420-90 690l120 12 50-380c10 260-5 520-30 740 85 25 175 30 255 25V680L480 280zM720 280c70 20 150 50 185 95 45 150 80 420 90 690l-120 12-50-380c-10 260 5 520 30 740-85 25-160 30-255 25V680l120-400z"/>
    <path fill="${shade(c, 0.1)}" d="M480 280l-90 210 90 20-40 50 160 220-95-480zM720 280l90 210-90 20 40 50-160 220 95-480z"/>
    <path fill="${shade(c, -0.18)}" d="M368 880h464v68H368z"/><path ${line(c)} d="M600 950v500M420 1060l90 20M780 1060l-90 20"/><rect x="560" y="868" width="90" height="92" rx="10" fill="none" stroke="${shade(c, -0.45)}" stroke-width="14"/>`,
  bag: (c) => `<path d="M420 720c0-320 360-320 360 0" fill="none" stroke="${shade(c, -0.25)}" stroke-width="34"/>
    <path ${body} d="M310 700h580c45 0 60 30 65 70l45 370c5 60-25 90-75 90H275c-50 0-80-30-75-90l45-370c5-40 20-70 65-70z"/>
    <path fill="${shade(c, 0.08)}" d="M292 700h616c15 160-40 250-120 280-120 35-260 35-376 0-80-30-135-120-120-280z"/><path ${line(c)} d="M292 705c-15 160 40 245 120 275 120 35 260 35 376 0 80-30 135-115 120-275"/><rect x="565" y="950" width="70" height="80" rx="14" fill="#C9A45C"/>`,
  sofa: (c) => `${legs('#8A623C', [[250, 1130, 230, 1230], [950, 1130, 970, 1230]])}
    <path ${body} d="M230 640q0-90 90-90h560q90 0 90 90v330H230z"/><path ${line(c)} d="M600 560v300"/>
    <path fill="${shade(c, 0.12)}" d="M215 860h375v160H215zM610 860h375v160H610z" stroke="${shade(c, 0.12)}" stroke-width="30" stroke-linejoin="round"/>
    <path ${dark(c)} d="M130 1035h940v85q0 30-30 30H160q-30 0-30-30z"/><path ${body} d="M110 850q0-70 65-70t65 70v290q0 20-20 20h-90q-20 0-20-20zM960 850q0-70 65-70t65 70v290q0 20-20 20h-90q-20 0-20-20z"/>
    <rect x="290" y="690" width="190" height="180" rx="34" transform="rotate(-10 385 780)" fill="${shade(c, 0.55)}"/>`,
  chair: (c) => `${legs('#8A623C', [[410, 960, 350, 1330], [790, 960, 850, 1330], [470, 960, 450, 1270], [730, 960, 750, 1270]])}
    <path ${body} d="M370 520q0-130 130-130h200q130 0 130 130l-30 350H400z"/><path fill="${shade(c, 0.14)}" d="M350 880q0-50 55-50h390q55 0 55 50l5 60q0 50-55 50H400q-55 0-55-50z"/>
    <path d="M340 700q-50 10-45 70l20 110M860 700q50 10 45 70l-20 110" fill="none" stroke="#8A623C" stroke-width="28" stroke-linecap="round"/>`,
  table: (c) => `${legs(c, [[330, 800, 250, 1250], [870, 800, 950, 1250], [440, 800, 410, 1160], [760, 800, 790, 1160]])}
    <ellipse cx="600" cy="790" rx="470" ry="110" ${dark(c)}/><ellipse cx="600" cy="765" rx="470" ry="110" ${body}/><path ${line(c)} opacity=".35" d="M230 740q370-50 740 0M200 790q400-40 800 0"/>
    <path fill="#E9E3D4" d="M545 600q-30 80 0 130q55 25 110 0q30-50 0-130z"/><path d="M600 600q-20-150-110-210M600 600q0-170 60-250M600 600q40-100 120-140" fill="none" stroke="#5C6B3F" stroke-width="8"/>`,
  lamp: (c) => `<path d="M600 560v760" stroke="#8A623C" stroke-width="20"/><ellipse cx="600" cy="1330" rx="150" ry="34" fill="#8A623C"/>
    <ellipse cx="600" cy="690" rx="300" ry="110" fill="#FFE9B8" opacity=".55"/><path ${body} d="M490 330h220l130 340q-240 60-480 0z"/><path ${line(c)} opacity=".4" d="M540 335l-70 350M600 335v365M660 335l70 350"/>`,
  shelf: (c) => `<path d="M330 320v1010M870 320v1010" stroke="${shade(c, -0.2)}" stroke-width="28" stroke-linecap="round"/>${[480, 740, 1000, 1240].map((y) => `<rect x="290" y="${y}" width="620" height="36" rx="8" ${body}/>`).join('')}
    <path fill="#4A5135" d="M380 350h46v130h-46zM432 330h40v150h-40z"/><path fill="#C98B5A" d="M480 360h50v120h-50z"/><circle cx="730" cy="675" r="65" fill="#E9E3D4"/><rect x="390" y="900" width="170" height="100" rx="12" fill="#B8A27E"/><path fill="#7A8660" d="M690 1120q-30 60 0 120h110q30-60 0-120z"/>`,
  dropper: () => `<rect x="548" y="330" width="104" height="190" rx="46" fill="#3A2A20"/><rect x="520" y="500" width="160" height="110" rx="12" fill="#2E1F17"/>
    <path ${body} d="M520 610h160q0 60 70 90 50 25 50 90v430q0 60-60 60H460q-60 0-60-60V790q0-65 50-90 70-30 70-90z"/><rect x="440" y="850" width="320" height="270" fill="#FBF6EF"/><path d="M600 900c50 50 50 100 0 130-50-30-50-80 0-130zM510 1070h180" fill="none" stroke="#2E1F17" stroke-width="7"/><path d="M432 800v380" stroke="#fff" opacity=".35" stroke-width="14" stroke-linecap="round"/>`,
  jar: () => `<rect x="330" y="690" width="540" height="150" rx="26" fill="#2E1F17"/><path ${body} d="M350 850h500q20 0 20 22v280q0 78-78 78H408q-78 0-78-78V872q0-22 20-22z"/>
    <rect x="430" y="920" width="340" height="210" fill="#FBF6EF"/><circle cx="600" cy="1000" r="38" fill="none" stroke="#2E1F17" stroke-width="7"/><path d="M500 1085h200" stroke="#2E1F17" stroke-width="7"/>`,
  tube: (c) => `<path ${body} d="M400 330h400l-55 830H455z"/><path fill="${shade(c, -0.14)}" d="M400 330h400l-3 50H403z"/><rect x="470" y="1160" width="260" height="130" rx="18" fill="#2E1F17"/>
    <path d="M600 520c70 70 70 150 0 190-70-40-70-120 0-190zM600 560v200M510 820h180M540 865h120" fill="none" stroke="#2E1F17" stroke-width="7"/>`,
  soap: (c) => `<ellipse cx="600" cy="1130" rx="400" ry="70" fill="#B98D62"/><path ${dark(c)} d="M300 960l70 130q10 20 40 20h420q25 0 40-22l60-128z"/><path ${body} d="M350 780h500q60 0 75 60l20 80q12 70-60 70H315q-72 0-60-70l20-80q15-60 75-60z"/>
    <path d="M600 830c40 30 40 70 0 100-40-30-40-70 0-100z" fill="none" stroke="${shade(c, -0.35)}" stroke-width="7"/>`,
} satisfies Record<string, Draw>
export type ArtName = keyof typeof ART

interface Scene {
  art: ArtName
  color: string
  backdrop: string
  zoom?: boolean
  width?: number
  height?: number
}
const object = ({ art, color }: Pick<Scene, 'art' | 'color'>) =>
  `<ellipse cx="600" cy="1370" rx="380" ry="34" fill="#000" opacity=".16" filter="url(#b)"/>${ART[art](color)}`
const defs = (s: Scene) => `<defs>
  <linearGradient id="f" x1="0" x2="1" y1="0" y2=".35"><stop offset="0" stop-color="${shade(s.color, 0.13)}"/><stop offset=".55" stop-color="${s.color}"/><stop offset="1" stop-color="${shade(s.color, -0.2)}"/></linearGradient>
  <linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${shade(s.backdrop, 0.12)}"/><stop offset="1" stop-color="${shade(s.backdrop, -0.06)}"/></linearGradient>
  <filter id="b" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="20"/></filter></defs>`

export const renderArt = (s: Scene) => {
  const { width = 1200, height = 1600 } = s
  const scale = (Math.min(width / 1200, height / 1600)) * (s.zoom ? 1.75 : 1)
  const x = width / 2 - 600 * scale
  const y = height / 2 - (s.zoom ? 700 : 820) * scale
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${defs(s)}<rect width="100%" height="100%" fill="url(#g)"/><g transform="translate(${x} ${y}) scale(${scale})">${object(s)}</g></svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}
