import { useState } from 'react';

interface AvatarProps {
  src?: string;
  alt: string;
  initials: string;
  accentColor?: string;
  sizeClass?: string;
}

export function Avatar({
  src,
  alt,
  initials,
  accentColor = '#107C41',
  sizeClass = 'w-10 h-10 text-sm',
}: AvatarProps) {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover shrink-0 border border-slate-200 bg-slate-100`}
      />
    );
  }

  return (
    <div
      aria-label={alt}
      style={{ backgroundColor: accentColor }}
      className={`${sizeClass} rounded-full flex items-center justify-center font-semibold text-white shrink-0 select-none`}
    >
      {initials}
    </div>
  );
}
