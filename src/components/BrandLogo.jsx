import React from 'react';

const BrandLogo = React.memo(function BrandLogo({
  alt = 'Logo CHERO-NIX',
  className = 'w-10 h-10',
}) {
  return (
    <img
      src="/chero-nix-logo.png?v=3"
      alt={alt}
      className={`rounded-sm object-cover shrink-0 [image-rendering:pixelated] ${className}`}
    />
  );
});

export default BrandLogo;
