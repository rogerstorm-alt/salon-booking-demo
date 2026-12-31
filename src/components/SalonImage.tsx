import { useState } from 'react';
import { Scissors } from 'lucide-react';

interface SalonImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  priority?: boolean;
}

export function SalonImage({
  src,
  alt,
  className = '',
  fallbackTitle,
  priority = false,
}: SalonImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#ede9e2] via-[#e5e0d6] to-[#d9d4c9] text-[#524d47] p-6 text-center ${className}`}
      >
        <Scissors className="w-7 h-7 opacity-60 mb-2" strokeWidth={1.5} aria-hidden="true" />
        {fallbackTitle && (
          <span className="font-serif text-base text-[#1c1917]">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading={priority ? 'eager' : 'lazy'}
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
