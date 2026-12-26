import type { CSSProperties } from 'react';
import Image from 'next/image';
import type { Certificate } from '../data/portfolio';

// Most certificates are US Letter on its side. A4 on its side is shown whole on the white
// sheet, and a tall one shows its top half, where the name and the result are.
const cropTo = (width: number, height: number): CSSProperties => ({
  aspectRatio: '22 / 17',
  objectFit: height > width ? 'cover' : 'contain',
  objectPosition: height > width ? 'top' : 'center',
});

// The certificate on a white sheet with a thin border, so the white ones don't float on the page
export function CertificateImage({
  certificate,
  sizes,
  priority = false,
  cropped = false,
}: {
  certificate: Certificate;
  sizes: string;
  priority?: boolean;
  // Same shape for every certificate, for lists of them
  cropped?: boolean;
}) {
  const { src, alt, width, height } = certificate.image;
  return (
    <div style={{ background: '#ffffff', border: '1px solid var(--ide-border)', lineHeight: 0 }}>
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes={sizes}
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : 'auto'}
        style={{ width: '100%', height: 'auto', ...(cropped && cropTo(width, height)) }}
      />
    </div>
  );
}
