import React, { useEffect, useRef, useState } from 'react';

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
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(loading === 'eager');

  useEffect(() => {
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    }
  }, [src]);

  const avifSrcSet = toAvifSrcSet(srcSet) || toAvifUrl(src);
  const webpSrcSet = srcSet || (src?.startsWith('/assets/images/') && src?.endsWith('.webp') ? src : '');

  return (
    <div className={`relative w-full h-full bg-surface-container overflow-hidden ${wrapperClassName}`}>
      <picture className="block w-full h-full">
        {avifSrcSet && <source type="image/avif" srcSet={avifSrcSet} sizes={sizes} />}
        {webpSrcSet && <source type="image/webp" srcSet={webpSrcSet} sizes={sizes} />}
        <img
          ref={imgRef}
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt={alt}
          loading={loading}
          decoding={decoding}
          onLoad={() => setLoaded(true)}
          onError={() => setLoaded(true)}
          className={`${className} transition-opacity duration-300 ease-out motion-reduce:transition-none ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
          {...rest}
        />
      </picture>
    </div>
  );
}
