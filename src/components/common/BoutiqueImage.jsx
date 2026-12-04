import React, { useState } from 'react';

function toAvifUrl(url) {
  if (!url || typeof url !== 'string') return '';
  if (!url.startsWith('/assets/images/') || !url.endsWith('.webp')) return '';
  return url.replace(/\.webp$/i, '.avif');
}

function toAvifSrcSet(srcSet) {
  if (!srcSet || typeof srcSet !== 'string') return '';
  return srcSet
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      const [url, descriptor] = trimmed.split(/\s+/);
      const avif = toAvifUrl(url);
      if (!avif) return null;
      return descriptor ? `${avif} ${descriptor}` : avif;
    })
    .filter(Boolean)
    .join(', ');
}

export default function BoutiqueImage({
  src,
  srcSet,
  sizes,
  alt,
  className = '',
  wrapperClassName = '',
  loading = 'lazy',
  decoding = 'async',
  ...rest
}) {
  const [loaded, setLoaded] = useState(false);

  const avifSrcSet = toAvifSrcSet(srcSet) || toAvifUrl(src);
  const webpSrcSet = srcSet || (src?.startsWith('/assets/images/') && src?.endsWith('.webp') ? src : '');

  return (
    <div className={`relative w-full h-full bg-surface-container overflow-hidden ${wrapperClassName}`}>
      <picture className="block w-full h-full">
        {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />}
        {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />}
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={loading}
          decoding={decoding}
          onLoad={() => setLoaded(true)}
          className={`${className} transition-opacity duration-300 ease-out ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      </picture>
    </div>
  );
}
