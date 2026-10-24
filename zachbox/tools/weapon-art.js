// Weapon drawings for Murder Dinner Party, as SVG. Each one is drawn in a
// 256 x 256 box with a dark outline, then rendered by tools/build-weapons.js.
// To use your own art for a weapon instead, put content/weapons/src/<id>.png
// (or .jpg or .svg) next to the others; it takes the place of the drawing here.

const C = {
  steel: '#cfd5dd', steelDark: '#8e97a3', iron: '#3c3f47', wood: '#8a5630', woodDark: '#5a3418',
  gold: '#d9b23e', goldDark: '#9c7a1c', red: '#a3242a', white: '#f4efe4', glass: '#9fd0c8',
  leather: '#4a2a1a', purple: '#6a3d8f', blue: '#2f5fa8', bread: '#d9a35a', marble: '#e8e4dc',
  black: '#26262b', rope: '#c8a46a', bottle: '#1f5a3a', orange: '#e0782a',
};

// Rotate a group around the center.
const rot = (deg, body) => `<g transform="rotate(${deg} 128 128)">${body}</g>`;

const ART = {
  knife: rot(45, `
    <path d="M128 14 C152 52 156 104 150 150 L110 150 L110 58 C112 40 118 26 128 14 Z" fill="${C.steel}"/>
    <path d="M118 40 L118 146" stroke="${C.steelDark}" stroke-width="4" fill="none"/>
    <rect x="104" y="150" width="52" height="16" rx="5" fill="${C.iron}"/>
    <rect x="110" y="166" width="40" height="76" rx="12" fill="${C.woodDark}"/>
    <circle cx="130" cy="186" r="5" fill="${C.steel}"/><circle cx="130" cy="220" r="5" fill="${C.steel}"/>`),

  cleaver: rot(30, `
    <path d="M70 26 L186 26 L186 150 L90 150 C78 150 70 140 70 128 Z" fill="${C.steel}"/>
    <path d="M70 128 C70 140 78 150 90 150 L186 150" fill="none" stroke="${C.steelDark}" stroke-width="10"/>
    <circle cx="164" cy="50" r="10" fill="#e9dfc7"/>
    <rect x="148" y="150" width="34" height="92" rx="10" fill="${C.woodDark}"/>`),

  axe: rot(28, `
    <rect x="118" y="20" width="20" height="224" rx="9" fill="${C.wood}"/>
    <path d="M138 34 L200 18 C222 56 222 104 200 140 L138 108 Z" fill="${C.steel}"/>
    <path d="M200 18 C222 56 222 104 200 140" fill="none" stroke="${C.steelDark}" stroke-width="8"/>
    <path d="M118 44 L94 52 L94 88 L118 96 Z" fill="${C.iron}"/>`),

  candlestick: `
    <path d="M118 30 C110 44 112 56 128 62 C144 56 146 44 138 30 C134 20 130 14 128 8 C126 14 122 20 118 30 Z" fill="${C.orange}"/>
    <rect x="114" y="60" width="28" height="64" rx="4" fill="${C.white}"/>
    <path d="M90 124 L166 124 L150 144 L106 144 Z" fill="${C.gold}"/>
    <rect x="120" y="144" width="16" height="22" fill="${C.goldDark}"/>
    <ellipse cx="128" cy="172" rx="20" ry="10" fill="${C.gold}"/>
    <path d="M118 180 L138 180 L144 212 L112 212 Z" fill="${C.gold}"/>
    <path d="M80 236 C80 216 104 210 128 210 C152 210 176 216 176 236 Z" fill="${C.gold}"/>
    <rect x="72" y="234" width="112" height="12" rx="6" fill="${C.goldDark}"/>`,

  poker: rot(40, `
    <circle cx="128" cy="226" r="18" fill="none" stroke="${C.iron}" stroke-width="10"/>
    <rect x="122" y="40" width="12" height="172" rx="5" fill="${C.iron}"/>
    <path d="M128 10 L140 42 L116 42 Z" fill="${C.iron}"/>
    <path d="M134 56 C162 54 170 74 160 92 L150 86 C156 74 150 68 134 70 Z" fill="${C.iron}"/>`),

  sword: rot(45, `
    <path d="M128 8 L142 34 L142 168 L114 168 L114 34 Z" fill="${C.steel}"/>
    <path d="M128 24 L128 164" stroke="${C.steelDark}" stroke-width="4"/>
    <rect x="76" y="166" width="104" height="16" rx="8" fill="${C.gold}"/>
    <rect x="118" y="182" width="20" height="50" rx="6" fill="${C.leather}"/>
    <circle cx="128" cy="238" r="12" fill="${C.gold}"/>`),

  foil: rot(-45, `
    <path d="M126 6 L130 6 L132 172 L124 172 Z" fill="${C.steel}"/>
    <path d="M96 176 C96 156 160 156 160 176 Z" fill="${C.steel}"/>
    <rect x="94" y="172" width="68" height="10" rx="5" fill="${C.steelDark}"/>
    <rect x="120" y="182" width="16" height="50" rx="6" fill="${C.black}"/>
    <circle cx="128" cy="238" r="10" fill="${C.steelDark}"/>`),

  revolver: `
    <rect x="22" y="92" width="130" height="22" rx="6" fill="${C.steelDark}"/>
    <rect x="22" y="112" width="96" height="14" rx="5" fill="${C.iron}"/>
    <rect x="118" y="86" width="58" height="48" rx="12" fill="${C.steel}"/>
    <path d="M150 84 L168 62 L180 70 L170 90 Z" fill="${C.iron}"/>
    <path d="M168 104 L208 104 C222 132 224 176 214 210 L178 214 C176 180 168 150 156 134 Z" fill="${C.wood}"/>
    <path d="M128 134 C126 160 150 166 160 150" fill="none" stroke="${C.iron}" stroke-width="8"/>
    <path d="M140 134 L146 152" stroke="${C.iron}" stroke-width="7"/>
    <circle cx="190" cy="160" r="5" fill="${C.gold}"/>`,

  shotgun: rot(-28, `
    <rect x="6" y="104" width="160" height="14" rx="5" fill="${C.iron}"/>
    <rect x="6" y="118" width="160" height="14" rx="5" fill="${C.steelDark}"/>
    <rect x="120" y="102" width="54" height="34" rx="6" fill="${C.steel}"/>
    <path d="M172 104 L196 108 C214 112 236 118 250 116 L250 156 C226 160 204 152 186 146 L172 138 Z" fill="${C.wood}"/>
    <path d="M150 136 C150 154 168 156 172 142" fill="none" stroke="${C.iron}" stroke-width="7"/>
    <rect x="60" y="132" width="64" height="12" rx="6" fill="${C.wood}"/>`),

  crossbow: `
    <rect x="116" y="70" width="24" height="170" rx="8" fill="${C.wood}"/>
    <path d="M24 108 C60 64 196 64 232 108 L222 118 C190 84 66 84 34 118 Z" fill="${C.woodDark}"/>
    <path d="M30 112 L128 150 L226 112" fill="none" stroke="${C.white}" stroke-width="4"/>
    <rect x="125" y="26" width="6" height="128" fill="${C.steelDark}"/>
    <path d="M128 10 L138 32 L118 32 Z" fill="${C.steel}"/>
    <path d="M140 196 L152 214" stroke="${C.iron}" stroke-width="8"/>`,

  rope: `
    <circle cx="128" cy="124" r="88" fill="${C.rope}"/>
    <circle cx="128" cy="124" r="64" fill="none" stroke="#a6823f" stroke-width="10"/>
    <circle cx="128" cy="124" r="40" fill="#e9dfc7"/>
    <circle cx="128" cy="124" r="40" fill="none" stroke="#a6823f" stroke-width="10"/>
    <path d="M196 180 C214 204 196 230 222 246" fill="none" stroke="${C.rope}" stroke-width="16"/>`,

  pipe: rot(45, `
    <rect x="112" y="26" width="32" height="204" rx="4" fill="${C.steelDark}"/>
    <rect x="104" y="18" width="48" height="24" rx="4" fill="${C.iron}"/>
    <rect x="104" y="214" width="48" height="24" rx="4" fill="${C.iron}"/>
    <path d="M122 50 L122 206" stroke="${C.steel}" stroke-width="6"/>`),

  wrench: rot(40, `
    <rect x="114" y="80" width="28" height="160" rx="12" fill="${C.steel}"/>
    <path d="M128 16 C156 16 176 38 176 62 C176 86 156 98 128 98 C100 98 80 86 80 62 C80 38 100 16 128 16 Z" fill="${C.steel}"/>
    <path d="M112 8 L144 8 L144 58 L112 58 Z" fill="#e9dfc7"/>
    <rect x="121" y="110" width="14" height="110" rx="6" fill="${C.steelDark}"/>`),

  hammer: rot(28, `
    <rect x="116" y="64" width="24" height="180" rx="10" fill="${C.wood}"/>
    <path d="M70 34 L170 34 L170 76 L70 76 Z" fill="${C.iron}"/>
    <path d="M170 38 C196 34 214 50 222 78 C204 62 186 62 170 70 Z" fill="${C.iron}"/>
    <rect x="58" y="38" width="16" height="34" rx="4" fill="${C.steelDark}"/>`),

  poison: `
    <rect x="108" y="12" width="40" height="30" rx="6" fill="${C.wood}"/>
    <path d="M114 40 L142 40 L142 76 C186 92 204 132 204 170 C204 216 172 244 128 244 C84 244 52 216 52 170 C52 132 70 92 114 76 Z" fill="${C.purple}"/>
    <path d="M70 180 C80 214 104 228 128 228" fill="none" stroke="#9a6bc2" stroke-width="8"/>
    <rect x="80" y="134" width="96" height="70" rx="8" fill="${C.white}"/>
    <circle cx="128" cy="160" r="18" fill="${C.black}"/>
    <rect x="118" y="172" width="20" height="14" fill="${C.black}"/>
    <circle cx="121" cy="158" r="5" fill="${C.white}"/><circle cx="135" cy="158" r="5" fill="${C.white}"/>`,

  rollingpin: rot(-35, `
    <rect x="12" y="122" width="44" height="14" rx="7" fill="${C.woodDark}"/>
    <rect x="200" y="122" width="44" height="14" rx="7" fill="${C.woodDark}"/>
    <rect x="52" y="100" width="152" height="58" rx="26" fill="${C.bread}"/>
    <path d="M70 116 L186 116" stroke="#f0c98a" stroke-width="7"/>`),

  pan: rot(-30, `
    <rect x="118" y="132" width="20" height="112" rx="8" fill="${C.black}"/>
    <circle cx="128" cy="82" r="72" fill="${C.black}"/>
    <circle cx="128" cy="82" r="56" fill="#45474f"/>
    <circle cx="128" cy="236" r="5" fill="#e9dfc7"/>`),

  golf: rot(30, `
    <rect x="124" y="20" width="8" height="190" rx="4" fill="${C.steel}"/>
    <rect x="120" y="14" width="16" height="56" rx="6" fill="${C.black}"/>
    <path d="M124 206 L132 206 L168 228 C176 234 172 246 160 246 L118 246 C112 246 110 238 116 232 Z" fill="${C.steelDark}"/>`),

  croquet: rot(-25, `
    <rect x="122" y="40" width="12" height="206" rx="6" fill="${C.wood}"/>
    <rect x="66" y="10" width="124" height="44" rx="12" fill="${C.woodDark}"/>
    <rect x="86" y="10" width="14" height="44" fill="${C.red}"/>
    <rect x="156" y="10" width="14" height="44" fill="${C.blue}"/>`),

  cricket: rot(35, `
    <rect x="118" y="6" width="20" height="78" rx="9" fill="${C.leather}"/>
    <path d="M100 80 L156 80 L158 230 C158 244 150 250 128 250 C106 250 98 244 98 230 Z" fill="#e0c48a"/>
    <path d="M128 92 L128 236" stroke="#c9a96a" stroke-width="6"/>`),

  cue: rot(45, `
    <path d="M124 6 L132 6 L142 250 L114 250 Z" fill="#e0c48a"/>
    <path d="M118 150 L138 150 L142 250 L114 250 Z" fill="${C.woodDark}"/>
    <rect x="123" y="4" width="10" height="10" fill="${C.blue}"/>
    <path d="M118 150 L138 150" stroke="${C.gold}" stroke-width="6"/>`),

  letteropener: rot(-40, `
    <path d="M128 30 L140 52 L138 160 L118 160 L116 52 Z" fill="${C.gold}"/>
    <rect x="98" y="156" width="60" height="14" rx="7" fill="${C.goldDark}"/>
    <rect x="118" y="170" width="20" height="50" rx="8" fill="${C.gold}"/>
    <circle cx="128" cy="228" r="13" fill="${C.red}"/>`),

  shears: `
    <path d="M128 112 L72 14 C82 8 92 10 98 18 L140 106 Z" fill="${C.steel}"/>
    <path d="M128 112 L184 14 C174 8 164 10 158 18 L116 106 Z" fill="${C.steel}"/>
    <path d="M116 112 L60 236 L84 244 L132 124 Z" fill="${C.red}"/>
    <path d="M140 112 L196 236 L172 244 L124 124 Z" fill="${C.red}"/>
    <circle cx="128" cy="114" r="10" fill="${C.iron}"/>`,

  shovel: rot(25, `
    <rect x="120" y="18" width="16" height="140" rx="6" fill="${C.wood}"/>
    <path d="M104 6 L152 6 L152 30 L104 30 Z" fill="${C.woodDark}"/>
    <path d="M88 150 L168 150 L168 206 C168 230 150 248 128 250 C106 248 88 230 88 206 Z" fill="${C.steelDark}"/>
    <rect x="118" y="146" width="20" height="20" fill="${C.iron}"/>`),

  pitchfork: rot(-20, `
    <rect x="121" y="100" width="14" height="150" rx="6" fill="${C.wood}"/>
    <path d="M84 100 C84 80 172 80 172 100 L172 104 L84 104 Z" fill="${C.iron}"/>
    <path d="M88 100 L88 22 L80 30" fill="none" stroke="${C.iron}" stroke-width="9"/>
    <path d="M128 100 L128 14" fill="none" stroke="${C.iron}" stroke-width="9"/>
    <path d="M168 100 L168 22 L176 30" fill="none" stroke="${C.iron}" stroke-width="9"/>`),

  scythe: `
    <path d="M150 16 C140 80 132 160 120 244" fill="none" stroke="${C.wood}" stroke-width="16"/>
    <path d="M150 20 C110 8 52 18 14 60 C60 40 104 40 146 50 Z" fill="${C.steel}"/>
    <rect x="124" y="140" width="34" height="12" rx="6" fill="${C.woodDark}"/>`,

  trophy: `
    <path d="M70 26 L186 26 C186 92 160 124 128 128 C96 124 70 92 70 26 Z" fill="${C.gold}"/>
    <path d="M72 40 C30 40 36 96 84 98" fill="none" stroke="${C.gold}" stroke-width="12"/>
    <path d="M184 40 C226 40 220 96 172 98" fill="none" stroke="${C.gold}" stroke-width="12"/>
    <rect x="116" y="126" width="24" height="44" fill="${C.goldDark}"/>
    <path d="M88 170 L168 170 L178 208 L78 208 Z" fill="${C.gold}"/>
    <rect x="64" y="206" width="128" height="34" rx="4" fill="${C.woodDark}"/>
    <rect x="104" y="216" width="48" height="12" fill="${C.gold}"/>`,

  bust: `
    <ellipse cx="128" cy="80" rx="46" ry="54" fill="${C.marble}"/>
    <path d="M86 70 C80 30 116 18 140 24 C170 30 180 56 172 80 C160 58 120 50 86 70 Z" fill="#cfc8bb"/>
    <path d="M60 196 C60 150 92 132 128 132 C164 132 196 150 196 196 Z" fill="${C.marble}"/>
    <rect x="96" y="194" width="64" height="18" fill="#cfc8bb"/>
    <rect x="80" y="210" width="96" height="34" rx="4" fill="${C.marble}"/>
    <path d="M112 88 C120 96 136 96 144 88" fill="none" stroke="#b8b0a2" stroke-width="5"/>`,

  champagne: rot(-25, `
    <rect x="112" y="6" width="32" height="40" rx="6" fill="${C.gold}"/>
    <path d="M114 44 L142 44 L144 90 C176 108 180 140 180 170 L180 236 C180 246 172 250 162 250 L94 250 C84 250 76 246 76 236 L76 170 C76 140 80 108 112 90 Z" fill="${C.bottle}"/>
    <rect x="80" y="160" width="96" height="50" rx="4" fill="${C.white}"/>
    <rect x="80" y="172" width="96" height="10" fill="${C.gold}"/>
    <path d="M96 116 L92 230" stroke="#3f8a5f" stroke-width="7"/>`),

  umbrella: rot(30, `
    <path d="M128 6 L128 24" stroke="${C.iron}" stroke-width="6"/>
    <path d="M128 22 C150 40 158 120 140 196 L116 196 C98 120 106 40 128 22 Z" fill="${C.black}"/>
    <path d="M128 30 C134 80 134 140 128 194" fill="none" stroke="#4a4a52" stroke-width="5"/>
    <path d="M128 196 L128 222 C128 246 160 246 160 222" fill="none" stroke="${C.wood}" stroke-width="12"/>`),

  cane: rot(20, `
    <path d="M128 70 L128 248" stroke="${C.black}" stroke-width="16"/>
    <path d="M128 76 C128 30 176 20 186 56 C190 70 182 82 172 82" fill="none" stroke="${C.woodDark}" stroke-width="18"/>
    <rect x="118" y="76" width="20" height="14" rx="3" fill="${C.gold}"/>
    <rect x="121" y="238" width="14" height="12" fill="${C.steel}"/>`),

  dumbbell: rot(-20, `
    <rect x="50" y="118" width="156" height="20" rx="8" fill="${C.steelDark}"/>
    <rect x="20" y="78" width="30" height="100" rx="8" fill="${C.black}"/>
    <rect x="50" y="90" width="22" height="76" rx="6" fill="${C.black}"/>
    <rect x="206" y="78" width="30" height="100" rx="8" fill="${C.black}"/>
    <rect x="184" y="90" width="22" height="76" rx="6" fill="${C.black}"/>`),

  vase: `
    <path d="M104 14 L152 14 L148 44 C196 72 206 128 188 182 C176 220 156 242 128 244 C100 242 80 220 68 182 C50 128 60 72 108 44 Z" fill="${C.white}"/>
    <path d="M78 110 C112 96 144 96 178 110" fill="none" stroke="${C.blue}" stroke-width="10"/>
    <path d="M74 170 C110 184 146 184 182 170" fill="none" stroke="${C.blue}" stroke-width="10"/>
    <circle cx="128" cy="140" r="16" fill="${C.blue}"/>
    <circle cx="100" cy="140" r="7" fill="${C.blue}"/><circle cx="156" cy="140" r="7" fill="${C.blue}"/>`,

  teapot: `
    <ellipse cx="128" cy="156" rx="76" ry="66" fill="${C.steel}"/>
    <path d="M66 140 C30 120 24 92 18 70 C34 82 48 104 74 120" fill="${C.steel}"/>
    <path d="M190 120 C236 112 236 196 186 186" fill="none" stroke="${C.steel}" stroke-width="16"/>
    <path d="M86 98 C100 76 156 76 170 98 Z" fill="${C.steelDark}"/>
    <circle cx="128" cy="74" r="12" fill="${C.gold}"/>
    <rect x="76" y="214" width="104" height="16" rx="8" fill="${C.steelDark}"/>
    <path d="M90 150 C110 166 146 166 166 150" fill="none" stroke="#e8edf3" stroke-width="7"/>`,

  spear: rot(35, `
    <rect x="122" y="70" width="12" height="182" rx="5" fill="${C.wood}"/>
    <path d="M128 4 C146 30 148 58 136 80 L120 80 C108 58 110 30 128 4 Z" fill="${C.steel}"/>
    <rect x="116" y="80" width="24" height="12" rx="4" fill="${C.leather}"/>`),

  mace: rot(25, `
    <rect x="120" y="100" width="16" height="146" rx="6" fill="${C.woodDark}"/>
    <path d="M128 4 L140 32 L168 22 L160 50 L190 62 L162 76 L170 104 L142 96 L128 120 L114 96 L86 104 L94 76 L66 62 L96 50 L88 22 L116 32 Z" fill="${C.steelDark}"/>
    <circle cx="128" cy="64" r="34" fill="${C.iron}"/>
    <rect x="114" y="232" width="28" height="16" rx="5" fill="${C.iron}"/>`),

  bowling: `
    <circle cx="128" cy="132" r="104" fill="${C.black}"/>
    <path d="M60 80 C80 50 110 40 136 42" fill="none" stroke="#4d4d58" stroke-width="12"/>
    <circle cx="128" cy="98" r="12" fill="#0d0d10"/><circle cx="160" cy="112" r="12" fill="#0d0d10"/><circle cx="140" cy="140" r="14" fill="#0d0d10"/>`,

  baguette: rot(-40, `
    <path d="M60 128 C60 104 82 96 128 96 C174 96 200 104 200 128 C200 152 174 160 128 160 C82 160 60 152 60 128 Z" transform="scale(1.25 1) translate(-26 0)" fill="${C.bread}"/>
    <path d="M70 116 L90 140 M110 112 L130 142 M150 112 L170 142 M190 116 L208 138" stroke="#a8702e" stroke-width="8" fill="none"/>
    <path d="M64 108 C80 102 96 102 110 106" stroke="${C.white}" stroke-width="5" fill="none"/>`),

  icepick: rot(-35, `
    <path d="M128 6 L134 30 L134 150 L122 150 L122 30 Z" fill="${C.steel}"/>
    <rect x="114" y="148" width="28" height="12" rx="4" fill="${C.steelDark}"/>
    <path d="M110 160 L146 160 C152 190 152 224 140 246 L116 246 C104 224 104 190 110 160 Z" fill="${C.red}"/>`),

  tennis: rot(-30, `
    <rect x="120" y="150" width="16" height="96" rx="7" fill="${C.white}"/>
    <rect x="118" y="196" width="20" height="50" rx="8" fill="${C.leather}"/>
    <ellipse cx="128" cy="84" rx="62" ry="78" fill="${C.wood}"/>
    <ellipse cx="128" cy="84" rx="48" ry="64" fill="#e9dfc7"/>
    <path d="M96 40 L96 128 M112 26 L112 146 M128 22 L128 148 M144 26 L144 146 M160 40 L160 128 M82 60 L174 60 M80 84 L176 84 M82 108 L174 108 M92 130 L164 130" stroke="${C.white}" stroke-width="3" fill="none"/>`),

  hourglass: `
    <rect x="58" y="14" width="140" height="22" rx="6" fill="${C.woodDark}"/>
    <rect x="58" y="220" width="140" height="22" rx="6" fill="${C.woodDark}"/>
    <rect x="66" y="36" width="12" height="184" fill="${C.wood}"/><rect x="178" y="36" width="12" height="184" fill="${C.wood}"/>
    <path d="M88 36 L168 36 C168 86 140 112 132 128 C140 144 168 170 168 220 L88 220 C88 170 116 144 124 128 C116 112 88 86 88 36 Z" fill="${C.glass}"/>
    <path d="M100 60 L156 60 C150 86 136 100 128 116 C120 100 106 86 100 60 Z" fill="${C.bread}"/>
    <path d="M96 218 C100 190 156 190 160 218 Z" fill="${C.bread}"/>`,

  globe: `
    <circle cx="128" cy="100" r="78" fill="${C.blue}"/>
    <path d="M86 50 C110 54 108 80 94 96 C82 110 96 128 84 146 C70 130 62 108 64 90 C66 72 74 58 86 50 Z" fill="#6aa65a"/>
    <path d="M150 40 C176 52 196 80 190 112 C172 112 160 96 162 80 C148 76 140 60 150 40 Z" fill="#6aa65a"/>
    <path d="M44 100 C44 154 84 182 128 182 C172 182 212 154 212 100" fill="none" stroke="${C.gold}" stroke-width="10"/>
    <rect x="120" y="182" width="16" height="40" fill="${C.goldDark}"/>
    <path d="M78 246 C78 224 100 218 128 218 C156 218 178 224 178 246 Z" fill="${C.gold}"/>`,
};

module.exports = { ART };
