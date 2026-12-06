import logoSrc from '../assets/corner-cafe-logo.webp?inline';
import referenceLogoSrc from '../assets/corner-cafe-logo-reference.webp?inline';
import { MapPin } from 'lucide-react';

type BrandProps = { variant?: 'customer' | 'admin' };

export function Brand({ variant = 'customer' }: BrandProps) {
  return (
    <a className={`brand brand-${variant}`} href="#top" aria-label="Corner Cafe home">
      <span className="brand-mark"><img src={variant === 'customer' ? referenceLogoSrc : logoSrc} alt="" aria-hidden="true" /></span>
      <span className="brand-wordmark">
        <strong>CORNER CAFE</strong>
        <small><MapPin size={13} aria-hidden="true" /><span>Memunda, Vadakara</span></small>
      </span>
    </a>
  );
}
