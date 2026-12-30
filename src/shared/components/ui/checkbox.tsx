import { Check } from 'lucide-react';
import { Checkbox as CheckboxPrimitive } from 'radix-ui';

interface CheckboxProps {
  id?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/** Put it inside a `<label>`, so that the whole row is the touch target. */
export function Checkbox({ id, checked, onChange, disabled }: CheckboxProps) {
  return (
    <CheckboxPrimitive.Root
      id={id}
      checked={checked}
      onCheckedChange={(next) => onChange(next === true)}
      disabled={disabled}
      className="flex size-5 shrink-0 items-center justify-center rounded border-2 border-ms-border-control bg-ms-surface disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-[#D4AF37] data-[state=checked]:bg-[#D4AF37]"
    >
      <CheckboxPrimitive.Indicator>
        <Check className="size-4 text-[#0C0A08]" strokeWidth={3} aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}
