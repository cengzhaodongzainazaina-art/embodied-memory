import type { SymbolId } from '../game/types';

/** Bespoke inline SVG Title Crest Lockup for 「心印」 */
export function TitleCrest({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-4 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        className="h-14 w-14 shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="crestGold" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#E6CE97" />
            <stop offset="100%" stopColor="#A98643" />
          </linearGradient>
        </defs>
        {/* Outer seal frame */}
        <rect
          x="5"
          y="5"
          width="54"
          height="54"
          rx="12"
          fill="#132A22"
          stroke="url(#crestGold)"
          strokeWidth="2"
        />
        <rect
          x="10"
          y="10"
          width="44"
          height="44"
          rx="8"
          fill="none"
          stroke="#C8A96B"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        {/* Layered memory cards motif + inner spark diamond */}
        <rect
          x="18"
          y="17"
          width="20"
          height="26"
          rx="3"
          fill="#1B3C31"
          stroke="#C8A96B"
          strokeWidth="1.5"
          transform="rotate(-8 28 30)"
        />
        <rect
          x="25"
          y="20"
          width="21"
          height="27"
          rx="3"
          fill="#FBF7EE"
          stroke="#C8A96B"
          strokeWidth="1.5"
          transform="rotate(6 35 33)"
        />
        <path
          d="M35.5 26.5 L38.5 33 L35.5 39.5 L32.5 33 Z"
          fill="#B83B2A"
        />
      </svg>

      <div>
        <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-[0.08em] text-[#FBF7EE] leading-none">
          心印
        </h1>
        <p className="mt-1.5 text-sm text-[#C8BFA8] tracking-wide">
          具身数据工程师 · 主动回忆牌桌
        </p>
      </div>
    </div>
  );
}

/** 3-state code-authored SVG Vitality Socket (Full / Cracked / Empty) */
export function VitalitySocket({
  state,
}: {
  state: 'full' | 'cracked' | 'empty';
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      aria-hidden="true"
    >
      {/* Dark outer silhouette */}
      <path
        d="M12 2.5 L20.5 12 L12 21.5 L3.5 12 Z"
        fill="#0B1914"
        stroke={
          state === 'full'
            ? '#E2C585'
            : state === 'cracked'
              ? '#B85A4A'
              : '#4A6359'
        }
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {state === 'full' && (
        <>
          <path
            d="M12 5.4 L17.6 12 L12 18.6 L6.4 12 Z"
            fill="#C8A96B"
          />
          <path
            d="M12 5.4 L15.5 12 L12 10.6 L8.5 12 Z"
            fill="#F6E6BE"
            opacity="0.85"
          />
        </>
      )}
      {state === 'cracked' && (
        <>
          <path
            d="M12 5.8 L16.8 12 L12 18.2 L7.2 12 Z"
            fill="#7A3229"
            opacity="0.7"
          />
          <path
            d="M12 5.5 L10.5 11 L13.4 13.2 L11.5 18.5"
            fill="none"
            stroke="#0B1914"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      )}
      {state === 'empty' && (
        <path
          d="M12 7.2 L15.8 12 L12 16.8 L8.2 12 Z"
          fill="none"
          stroke="#354C43"
          strokeWidth="1.1"
        />
      )}
    </svg>
  );
}

/** Crisp custom geometric/botanical inline SVG glyphs for visual memory cards */
export function SymbolGlyph({
  symbolId,
  color = '#1C2421',
  className = 'h-16 w-16',
}: {
  symbolId: SymbolId;
  color?: string;
  className?: string;
}) {
  switch (symbolId) {
    case 'moon':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M41 13 A21 21 0 1 0 51 43 A16.5 16.5 0 1 1 41 13 Z"
            fill={color}
          />
          <circle cx="44" cy="22" r="2.5" fill={color} opacity="0.7" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="none" stroke={color} strokeWidth="3" />
          <path d="M32 10 L37.5 32 L32 54 L26.5 32 Z" fill={color} opacity="0.22" />
          <path d="M32 12 L37 32 L32 35 L27 32 Z" fill={color} />
          <path d="M12 32 L32 27 L52 32 L32 37 Z" fill={color} opacity="0.55" />
          <circle cx="32" cy="32" r="3.5" fill="#FBF7EE" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'crane':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M10 38 L28 24 L46 28 L55 18 L50 34 L34 46 L22 40 Z" fill={color} opacity="0.88" />
          <path d="M28 24 L20 12 L36 22 Z" fill={color} opacity="0.55" />
          <path d="M24 39 L14 51 L31 44 Z" fill={color} />
        </svg>
      );
    case 'pine':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 9 L46 27 L38 27 L49 42 L39 42 L51 52 L13 52 L25 42 L15 42 L26 27 L18 27 Z" fill={color} />
          <rect x="29" y="51" width="6" height="7" rx="1" fill={color} />
        </svg>
      );
    case 'hourglass':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M18 11 H46 M18 53 H46" stroke={color} strokeWidth="4" strokeLinecap="round" />
          <path d="M21 13 C21 25 30 29 32 32 C34 29 43 25 43 13 Z" fill={color} opacity="0.85" />
          <path d="M21 51 C21 39 30 35 32 32 C34 35 43 39 43 51 Z" fill="none" stroke={color} strokeWidth="3" />
          <path d="M25 50 L32 41 L39 50 Z" fill={color} />
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 12 C39 22 39 36 32 46 C25 36 25 22 32 12 Z" fill={color} />
          <path d="M32 46 C20 42 13 32 14 21 C23 24 29 33 32 46 Z" fill={color} opacity="0.72" />
          <path d="M32 46 C44 42 51 32 50 21 C41 24 35 33 32 46 Z" fill={color} opacity="0.72" />
          <path d="M16 49 Q32 55 48 49" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'sun':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="13" fill={color} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <line
              key={deg}
              x1="32"
              y1="9"
              x2="32"
              y2="15"
              stroke={color}
              strokeWidth="3.2"
              strokeLinecap="round"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
        </svg>
      );
    case 'wave':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M10 38 C16 24 28 18 39 22 C45 24 46 31 40 33 C34 34 32 28 36 26 C28 24 22 30 22 38 C28 34 38 35 46 39 C50 41 53 39 55 37 L55 47 H10 Z"
            fill={color}
          />
          <path d="M10 52 Q21 47 32 52 T54 52" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <line x1="32" y1="8" x2="32" y2="15" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <rect x="24" y="14" width="16" height="4" rx="2" fill={color} />
          <ellipse cx="32" cy="33" rx="16" ry="15" fill={color} opacity="0.88" />
          <ellipse cx="32" cy="33" rx="7" ry="15" fill="none" stroke="#FBF7EE" strokeWidth="1.8" opacity="0.65" />
          <rect x="25" y="47" width="14" height="4" rx="2" fill={color} />
          <line x1="32" y1="51" x2="32" y2="57" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'mountain':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M8 49 L25 21 L37 40 L45 28 L56 49 Z" fill={color} />
          <path d="M25 21 L29.5 28.5 L25 26.5 L21 29 Z" fill="#FBF7EE" opacity="0.85" />
        </svg>
      );
    case 'key':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="23" cy="24" r="10" fill="none" stroke={color} strokeWidth="4" />
          <circle cx="23" cy="24" r="3" fill={color} />
          <path d="M30 31 L50 51 M43 44 L48 39 M48 49 L53 44" stroke={color} strokeWidth="4" strokeLinecap="round" />
        </svg>
      );
    case 'feather':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M49 13 C35 14 23 23 18 39 L13 51 L25 46 C41 41 50 29 49 13 Z"
            fill={color}
            opacity="0.88"
          />
          <path d="M13 51 L45 19" stroke="#FBF7EE" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case 'shell':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 14 C46 14 54 24 52 38 C50 47 41 52 32 52 C21 52 13 44 13 33 C13 24 20 18 29 18 C36 18 41 23 41 30 C41 36 36 40 31 40 C27 40 24 37 24 33 C24 30 26 28 29 28"
            fill="none"
            stroke={color}
            strokeWidth="3.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'star':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path
            d="M32 9 L37.5 26.5 L55 32 L37.5 37.5 L32 55 L26.5 37.5 L9 32 L26.5 26.5 Z"
            fill={color}
          />
          <circle cx="32" cy="32" r="4.5" fill="#FBF7EE" />
        </svg>
      );
    case 'bamboo':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M30 11 V53 M34 11 V53" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M27 24 H37 M27 39 H37" stroke={color} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M34 22 C42 18 48 16 52 12 C49 20 43 24 34 25 Z" fill={color} />
          <path d="M30 37 C22 33 16 31 12 27 C15 35 21 39 30 40 Z" fill={color} />
        </svg>
      );
    case 'bell':
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <path d="M32 10 V16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
          <path
            d="M19 44 C19 30 22 17 32 17 C42 17 45 30 45 44 L49 48 H15 Z"
            fill={color}
          />
          <circle cx="32" cy="52" r="4" fill={color} />
        </svg>
      );
  }
}
