import logoSrc from '../assets/corner-cafe-logo.webp?inline';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand${compact ? ' brand-compact' : ''}`} href="#top" aria-label="Corner Cafe home">
      <span className="brand-mark"><img src={logoSrc} alt="" aria-hidden="true" /></span>
      <span className="brand-wordmark"><strong>Corner <span>Cafe</span></strong><small>GOOD FOOD. GOOD MOOD.</small></span>
    </a>
  );
}
