import type { Tutor } from '../data';
import { cn } from '../lib/cn';

const sizes = { sm: 'size-10 text-sm', md: 'size-14 text-lg', lg: 'size-24 text-3xl' };

/** Initials avatar — we never use real photos. */
export default function TutorAvatar({
  tutor,
  size = 'md',
}: {
  tutor: Tutor;
  size?: keyof typeof sizes;
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-2xl font-extrabold',
        tutor.avatarClass,
        sizes[size],
      )}
    >
      {tutor.initials}
    </span>
  );
}
