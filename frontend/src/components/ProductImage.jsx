import { useId } from 'react';

// Illustration SVG des produits (t-shirt, hoodie, sweat, casquette) : remplace les photos
// des maquettes et réagit à la couleur choisie. Remplaçable plus tard par de vraies images.

const lum = (hex) => {
  const h = hex.replace('#', '');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
};

const TEE = 'M95 74 L128 60 Q150 84 172 60 L205 74 L258 108 L234 152 L210 138 L210 306 L90 306 L90 138 L66 152 L42 108 Z';
const HOODIE_BODY = 'M92 92 Q150 78 208 92 L262 132 L272 296 L238 298 L222 180 L218 312 L82 312 L78 180 L62 298 L28 296 L38 132 Z';
const SWEAT_BODY = 'M95 80 Q150 70 205 80 L262 124 L270 292 L236 294 L222 176 L218 310 L82 310 L78 176 L64 294 L30 292 L38 124 Z';

function Design({ design, ink }) {
  if (design === 'graphic') {
    return (
      <g stroke={ink} fill="none" strokeWidth="2" opacity=".9" strokeLinecap="round">
        <circle cx="150" cy="170" r="42" />
        <circle cx="150" cy="170" r="26" strokeDasharray="4 5" />
        <path d="M108 170 H192 M150 128 V212 M120 140 L180 200 M180 140 L120 200" />
        <path d="M112 236 Q150 262 188 236" />
        <text x="150" y="268" textAnchor="middle" fontSize="13" fontWeight="600" fill={ink} stroke="none" letterSpacing="3">FARKOUCHA</text>
      </g>
    );
  }
  if (design === 'graffiti') {
    return (
      <g stroke={ink} fill="none" strokeWidth="2.4" opacity=".92" strokeLinecap="round" strokeLinejoin="round">
        <path d="M110 150 q20 -30 40 0 t40 0" />
        <path d="M112 190 c20 -24 36 24 56 0 s24 -18 24 8" />
        <path d="M120 232 l20 -30 l16 24 l22 -36" />
        <circle cx="132" cy="168" r="6" /><circle cx="176" cy="214" r="5" />
        <path d="M104 262 q46 -22 92 0" />
        <path d="M140 128 l8 14 l14 -6" />
      </g>
    );
  }
  return null;
}

export default function ProductImage({ type = 'tshirt', color = '#111113', design = 'logo', bg = 'gray', image = '', className = '', alt = '' }) {
  const uid = useId().replace(/:/g, '');
  if (image) return <img src={image} className={`${className} object-cover`} alt={alt} loading="lazy" />;
  const dark = lum(color) < 0.5;
  const ink = dark ? '#d9dadd' : '#1b1c1f';
  const stroke = dark ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.18)';
  const bgFill = bg === 'light' ? ['#d9d9db', '#bdbec1'] : bg === 'dark' ? ['#17181b', '#0e0f11'] : ['#8d8f93', '#6f7176'];

  const logo = (x, y, size = 22) => (
    <text x={x} y={y} fontSize={size} fontFamily="Inter, sans-serif" fontWeight="300" fill={ink} fontStyle="italic" opacity=".95">F</text>
  );

  return (
    <svg viewBox="0 0 300 360" className={className} role="img" aria-label={alt} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={bgFill[0]} /><stop offset="1" stopColor={bgFill[1]} />
        </linearGradient>
        <linearGradient id={`sh${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".1" />
          <stop offset=".55" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </linearGradient>
        <radialGradient id={`gl${uid}`} cx=".5" cy=".92" r=".5">
          <stop offset="0" stopColor="#000" stopOpacity=".3" /><stop offset="1" stopColor="#000" stopOpacity="0" />
        </radialGradient>
      </defs>
      {bg !== 'none' && <rect width="300" height="360" fill={`url(#bg${uid})`} />}
      {bg !== 'none' && <ellipse cx="150" cy="332" rx="95" ry="10" fill={`url(#gl${uid})`} />}

      {type === 'tshirt' && (
        <g>
          <path d={TEE} fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d={TEE} fill={`url(#sh${uid})`} />
          <path d="M128 60 Q150 84 172 60" fill="none" stroke={stroke} strokeWidth="5" />
          <path d="M90 138 V306 M210 138 V306" stroke="rgba(0,0,0,.12)" />
          {design === 'logo' && logo(167, 132, 22)}
          {design === 'graphic' || design === 'graffiti' ? <Design design={design} ink={ink} /> : null}
        </g>
      )}

      {type === 'hoodie' && (
        <g>
          <path d={HOODIE_BODY} fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d={HOODIE_BODY} fill={`url(#sh${uid})`} />
          <path d="M104 78 Q150 14 196 78 Q150 116 104 78 Z" fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d="M118 80 Q150 40 182 80 Q150 100 118 80 Z" fill="rgba(0,0,0,.35)" />
          <path d="M134 98 V150 M166 98 V150" stroke={dark ? '#9a9ca1' : '#55575c'} strokeWidth="2.5" strokeLinecap="round" />
          <path d="M96 232 H204 L214 296 H86 Z" fill="rgba(0,0,0,.14)" stroke={stroke} />
          <path d="M28 296 L38 300 M272 296 L262 300" stroke={stroke} />
          {design === 'logo' && logo(172, 162, 20)}
          {design === 'graffiti' && <g transform="translate(0 -10)"><Design design="graffiti" ink={ink} /></g>}
          {design === 'graphic' && <g transform="translate(0 -10)"><Design design="graphic" ink={ink} /></g>}
        </g>
      )}

      {type === 'sweat' && (
        <g>
          <path d={SWEAT_BODY} fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d={SWEAT_BODY} fill={`url(#sh${uid})`} />
          <path d="M120 76 Q150 100 180 76" fill="none" stroke="rgba(0,0,0,.28)" strokeWidth="9" strokeLinecap="round" />
          <path d="M82 296 H218" stroke="rgba(0,0,0,.2)" strokeWidth="9" />
          <path d="M30 284 L64 286 M270 284 L236 286" stroke="rgba(0,0,0,.2)" strokeWidth="9" />
          {design === 'logo' && logo(170, 140, 20)}
        </g>
      )}

      {type === 'cap' && (
        <g>
          <path d="M66 196 Q64 86 150 80 Q236 86 234 196 Z" fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d="M66 196 Q64 86 150 80 Q236 86 234 196 Z" fill={`url(#sh${uid})`} />
          <path d="M150 82 V196" stroke="rgba(0,0,0,.18)" />
          <path d="M104 92 Q100 150 108 196 M196 92 Q200 150 192 196" stroke="rgba(0,0,0,.14)" fill="none" />
          <circle cx="150" cy="82" r="5" fill={color} stroke={stroke} />
          <path d="M54 194 Q150 280 246 194 Q150 222 54 194 Z" fill={color} stroke={stroke} strokeWidth="1.5" />
          <path d="M54 194 Q150 280 246 194 Q150 222 54 194 Z" fill="rgba(0,0,0,.2)" />
          {logo(139, 160, 34)}
        </g>
      )}
    </svg>
  );
}
