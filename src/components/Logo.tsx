type SvgProps = {
  className?: string;
};

const ACCENT = '#C58BF2';
const INK = '#130B12';

export function BrandIsotype({ className, label }: SvgProps & { label?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 248 248"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <rect width="248" height="248" rx="76" fill={ACCENT} />
      <g transform="translate(-69.5 -71) scale(0.75)">
        <g fill="none" stroke={INK} strokeWidth="44" strokeLinecap="round" strokeLinejoin="round">
          <path d="M176 148L256 228L336 148" />
          <path d="M256 228V372" />
          <path d="M256 228L340 312" />
        </g>
      </g>
    </svg>
  );
}

export function BrandWordmark({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="0 0 400 96" aria-hidden="true" focusable="false">
      <g fill={ACCENT}>
        <path d="M0 0L14 0L14 96L0 96Z" />
        <path d="M14 30L44 0L62 0L14 48Z" />
        <path d="M14 48L62 96L44 96L14 66Z" />
      </g>
      <g transform="translate(82.5 0)" fill="currentColor">
        <path d="M0 0L18 0L32 14L46 0L64 0L39 25L39 96L25 96L25 25Z" />
      </g>
      <g transform="translate(165 0)" fill="currentColor">
        <path d="M0 0L14.76 0L32 63.63L49.24 0L64 0L38 96L26 96Z" />
      </g>
      <g transform="translate(247.5 0)" fill="currentColor">
        <path d="M0 0L14 0L14 96L0 96Z" />
        <path d="M0 0L52 0L52 14L0 14Z" />
        <path d="M0 41L44 41L44 55L0 55Z" />
        <path d="M0 82L52 82L52 96L0 96Z" />
      </g>
      <g transform="translate(318 0)" fill="currentColor">
        <path d="M0 0L14 0L14 96L0 96Z" />
        <path d="M68 0L82 0L82 96L68 96Z" />
        <path d="M0 0L16 0L48 96L34 96Z" />
        <path d="M82 0L66 0L34 96L48 96Z" />
      </g>
    </svg>
  );
}

export function BrandMark({ className }: SvgProps) {
  return (
    <svg className={className} viewBox="146 118 224 284" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round">
        <path d="M176 148L256 228L336 148" />
        <path d="M256 228V372" />
        <path d="M256 228L340 312" />
      </g>
    </svg>
  );
}
