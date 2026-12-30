import {
  PLACEHOLDER_REGISTRY,
  type PlaceholderAssetId,
} from '@/shared/constants/placeholders';
import { cn } from '@/shared/utils/cn';

export interface PlaceholderProps {
  assetId: PlaceholderAssetId;
  ratio?: string;
  label: string;
  className?: string;
}

export function Placeholder({ assetId, ratio, label, className }: PlaceholderProps) {
  const entry = PLACEHOLDER_REGISTRY[assetId];
  const resolvedRatio = ratio ?? entry.ratio;

  return (
    <div
      role="img"
      aria-label={label}
      data-asset-id={assetId}
      className={cn(
        'flex w-full items-center justify-center rounded-xl px-3 text-center font-heading text-sm font-semibold select-none',
        className,
      )}
      style={{
        backgroundColor: entry.color,
        color: entry.labelColor,
        aspectRatio: resolvedRatio,
      }}
    >
      <span>{label}</span>
    </div>
  );
}
