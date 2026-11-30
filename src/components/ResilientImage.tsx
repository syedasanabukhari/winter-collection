import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { IDB_PREFIX, getImageFromIdb } from '../lib/imageDb';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function ResilientImage({ src, alt, className = '' }: ResilientImageProps) {
  const [failed, setFailed] = useState(false);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    src && src.startsWith(IDB_PREFIX) ? '' : src,
  );

  useEffect(() => {
    let cancelled = false;
    setFailed(false);

    if (!src) {
      setResolvedSrc('');
      setFailed(true);
      return;
    }

    if (!src.startsWith(IDB_PREFIX)) {
      setResolvedSrc(src);
      return;
    }

    getImageFromIdb(src)
      .then((dataUrl) => {
        if (cancelled) return;
        if (dataUrl) {
          setResolvedSrc(dataUrl);
        } else {
          setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [src]);

  if (failed || !resolvedSrc) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-surface-container via-surface-variant to-secondary-container p-6 text-center text-primary ${className}`}
      >
        <Sparkles className="h-6 w-6 mb-2 opacity-70" aria-hidden="true" />
        <span className="font-headline text-base font-semibold leading-snug line-clamp-2">
          Zari &amp; Pashm
        </span>
        <span className="font-body text-xs text-on-surface-variant mt-1 line-clamp-2 max-w-[20ch]">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
