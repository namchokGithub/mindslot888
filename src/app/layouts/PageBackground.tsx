import { cn } from '@/shared/utils/cn';

const ARTWORK_URL = `${import.meta.env.BASE_URL}images/artwork`;

/**
 * Decorative dark picture that stays still while the page scrolls. `className` sets its edges.
 * Page content needs `relative` to stay above it.
 */
export function PageBackground({ className }: { className: string }) {
  return (
    <picture
      aria-hidden="true"
      className={cn('pointer-events-none fixed inset-x-0 bottom-0', className)}
    >
      <source media="(orientation: landscape)" srcSet={`${ARTWORK_URL}/bg-casino-desktop.webp`} />
      <img
        src={`${ARTWORK_URL}/bg-casino-mobile.webp`}
        alt=""
        className="size-full object-cover object-top"
      />
    </picture>
  );
}
