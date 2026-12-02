import React, { useState } from 'react';

export default function BoutiqueImage({
  src,
  alt,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className={`relative w-full h-full bg-surface-container overflow-hidden ${wrapperClassName}`}>
      <img
        src={src}
        alt={alt}
        loading={loading}
        decoding={decoding}
        onLoad={() => setLoaded(true)}
        className={`${className} transition-opacity duration-300 ease-out ${
          loaded ? 'opacity-100' : 'opacity-0'
        }`}
        {...rest}
      />
    </div>
  );
}
