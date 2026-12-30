import {
  PLACEHOLDER_REGISTRY,
  artworkUrl,
  type PlaceholderAssetId,
} from '@/shared/constants/placeholders';
import { cn } from '@/shared/utils/cn';

export interface PlaceholderProps {
  assetId: PlaceholderAssetId;
  ratio?: string;
  label: string;
  /** Shows the label over the lower part of the picture. Without a picture, it always shows. */
  showLabel?: boolean;
  className?: string;
}

/** Shows the picture of an asset, or a solid color with a label when it has no picture. */
export function Placeholder({
  assetId,
  ratio,
  label,
  showLabel = false,
  className,
}: PlaceholderProps) {
  const entry = PLACEHOLDER_REGISTRY[assetId];
  const url = artworkUrl(assetId);

  return (
    <div
      role="img"
      aria-label={label}
      data-asset-id={assetId}
      className={cn(
        'relative flex w-full justify-center overflow-hidden rounded-xl px-3 text-center font-heading text-sm font-semibold select-none',
        url ? 'items-end' : 'items-center',
        className,
      )}
      style={{
        backgroundColor: entry.color,
        color: entry.labelColor,
        aspectRatio: ratio ?? entry.ratio,
      }}
    >
      {url && (
        <img
          src={url}
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {(!url || showLabel) && <span className="relative">{label}</span>}
    </div>
  );
}
