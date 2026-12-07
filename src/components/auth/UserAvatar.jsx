import { cn } from '@/utils/cn'

export const initialsOf = (name = '') =>
  name
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() || '?'

/** Initials avatar tinted with the user's colour. */
export function UserAvatar({ user, size = 40, className }) {
  const color = user?.avatarColor ?? '#8b5cf6'
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-xl font-semibold text-white shadow-sm', className)}
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: `linear-gradient(135deg, color-mix(in srgb, ${color} 75%, white), ${color})`,
      }}
      aria-hidden="true"
    >
      {initialsOf(user?.name)}
    </span>
  )
}
