import logoSrc from '../assets/corner-cafe-logo.webp?inline';
import { MapPin } from 'lucide-react';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <a className={`brand${compact ? ' brand-compact' : ''}`} href="#top" aria-label="Corner Cafe home">
      <span className="brand-mark"><img src={logoSrc} alt="" aria-hidden="true" /></span>
      <span className="brand-wordmark">
        <strong>CORNER CAFE</strong>
        <small><MapPin size={13} aria-hidden="true" /><span>Nenmunda, Vadakara</span></small>
      </span>
    </a>
  );
}
