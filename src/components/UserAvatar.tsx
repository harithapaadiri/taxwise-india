import { useState } from 'react';
import { getInitials } from '../utils/formatters';

interface UserAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_SRC = '/src/assets/images/avatar_taxpayer_1797949233791.jpg';

const SIZE_MAP = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-12 w-12 text-sm',
  lg: 'h-20 w-20 text-lg',
};

export function UserAvatar({ name, size = 'sm' }: UserAvatarProps) {
  const [imageError, setImageError] = useState(false);

  if (imageError) {
    return (
      <div
        className={`${SIZE_MAP[size]} shrink-0 rounded-full bg-[#0F2342] text-white dark:bg-[#1E3A66] flex items-center justify-center font-display font-semibold select-none`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={AVATAR_SRC}
      alt={`Portrait of ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setImageError(true)}
      className={`${SIZE_MAP[size]} shrink-0 rounded-full object-cover object-top bg-slate-200 dark:bg-slate-700`}
    />
  );
}
