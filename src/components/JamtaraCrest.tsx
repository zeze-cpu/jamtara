import React from 'react';

interface JamtaraCrestProps {
  className?: string;
}

/**
 * Lambang resmi Kantor Hukum Jamtara:
 * Lingkaran biru ("KANTOR HUKUM JAMTARA"), pita merah ("FIAT JUSTITIA ET PEREAT MUNDUS"),
 * serta neraca keadilan dan keris emas di bagian tengah.
 */
export const JamtaraCrest: React.FC<JamtaraCrestProps> = ({ className = 'w-12 h-12' }) => {
  const uid = React.useId().replace(/:/g, '');
  const topArcId = `jamtara-top-arc-${uid}`;
  const botArcId = `jamtara-bot-arc-${uid}`;

  return (
    <svg
      viewBox="0 0 200 200"
      className={className}
      role="img"
      aria-label="Lambang Resmi Kantor Hukum Jamtara"
    >
      <defs>
        {/* Exact concentric centerline radius r=72 between r=54 (inner) and r=90 (outer) */}
        <path id={topArcId} d="M 28,100 A 72,72 0 1,1 172,100" />
        <path id={botArcId} d="M 28,100 A 72,72 0 0,0 172,100" />
      </defs>

      {/* Outer crisp ring */}
      <circle cx="100" cy="100" r="96" fill="#FFFFFF" stroke="#0B182B" strokeWidth="3" />

      {/* Top Cerulean Blue Ring (r_outer=90, r_inner=54) */}
      <path
        d="M 10,100 A 90,90 0 1,1 190,100 L 154,100 A 54,54 0 1,0 46,100 Z"
        fill="#1D9BF0"
        stroke="#0F172A"
        strokeWidth="2"
      />

      {/* Bottom Crimson Motto Ribbon (r_outer=90, r_inner=54) */}
      <path
        d="M 10,104 A 90,90 0 0,0 190,104 L 154,104 A 54,54 0 0,1 46,104 Z"
        fill="#B91C1C"
        stroke="#0F172A"
        strokeWidth="2"
      />

      {/* Inner White Seal */}
      <circle cx="100" cy="100" r="54" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />

      {/* Curved Top Text centered inside blue arc */}
      <text
        fill="#0B182B"
        fontSize="13.5"
        fontWeight="800"
        letterSpacing="1.1"
        dominantBaseline="central"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href={`#${topArcId}`} startOffset="50%" textAnchor="middle">
          KANTOR HUKUM JAMTARA
        </textPath>
      </text>

      {/* Curved Bottom Latin Motto centered inside crimson ribbon */}
      <text
        fill="#FDE68A"
        fontSize="8.8"
        fontWeight="700"
        letterSpacing="0.85"
        dominantBaseline="central"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        <textPath href={`#${botArcId}`} startOffset="50%" textAnchor="middle">
          FIAT JUSTITIA ET PEREAT MUNDUS
        </textPath>
      </text>

      {/* Center Scales Beam */}
      <path d="M 62,84 L 138,84" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />

      {/* Left Scale */}
      <path d="M 68,84 L 58,108 M 68,84 L 78,108" stroke="#1E293B" strokeWidth="1.6" />
      <path d="M 55,108 Q 68,117 81,108 Z" fill="#1E293B" />

      {/* Right Scale */}
      <path d="M 132,84 L 122,108 M 132,84 L 142,108" stroke="#1E293B" strokeWidth="1.6" />
      <path d="M 119,108 Q 132,117 145,108 Z" fill="#1E293B" />

      {/* Center Golden Keris / Sword of Justice */}
      <path
        d="M 100,56 C 103,68 97,76 102,86 C 105,94 96,102 101,112 L 100,136 L 97,112 C 94,102 101,94 98,86 C 95,76 101,68 100,56 Z"
        fill="#D4A039"
        stroke="#85580A"
        strokeWidth="1.2"
      />
      <rect x="92" y="135" width="16" height="4" rx="2" fill="#B48A3E" />
      <rect x="97" y="139" width="6" height="9" rx="2" fill="#85580A" />
    </svg>
  );
};
