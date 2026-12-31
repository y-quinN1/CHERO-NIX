import React from 'react';

export interface BrandLogoProps {
  alt?: string;
  className?: string;
}

const BrandLogo = React.memo(function BrandLogo({
  alt = 'Logo CHERO-NIX',
  className = 'w-10 h-10',
}: BrandLogoProps) {
  return (
    <img
      src="/chero-nix-logo.png?v=3"
      alt={alt}
      className={`rounded-sm object-cover shrink-0 [image-rendering:pixelated] ${className}`}
    />
  );
});

export default BrandLogo;
