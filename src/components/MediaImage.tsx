import { useState } from 'react';
import { ImageIcon } from 'lucide-react';

interface MediaImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
}

export function MediaImage({
  src,
  alt,
  className = '',
  fallbackLabel,
}: MediaImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#E7EFEA] via-[#EFF3F1] to-[#E2E8E4] text-[#475569] ${className}`}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="h-7 w-7 opacity-60" aria-hidden="true" />
        {fallbackLabel && (
          <span className="mt-2 px-4 text-center text-xs font-medium text-[#475569]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
