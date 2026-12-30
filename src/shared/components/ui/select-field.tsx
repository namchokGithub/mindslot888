import { Check, ChevronDown } from 'lucide-react';
import { Select } from 'radix-ui';

interface SelectFieldProps<Value extends string> {
  /** Connects the field to its `<label htmlFor>`. */
  id: string;
  value: Value;
  options: readonly { value: Value; label: string }[];
  onChange: (value: Value) => void;
  disabled?: boolean;
}

export function SelectField<Value extends string>({
  id,
  value,
  options,
  onChange,
  disabled,
}: SelectFieldProps<Value>) {
  return (
    <Select.Root
      value={value}
      onValueChange={(next) => onChange(next as Value)}
      disabled={disabled}
    >
      <Select.Trigger
        id={id}
        className="group flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-left text-base text-ms-text hover:border-ms-gold-highlight disabled:cursor-not-allowed disabled:opacity-50 data-[state=open]:border-ms-gold-highlight md:text-sm"
      >
        <span className="min-w-0 truncate">
          <Select.Value />
        </span>
        <ChevronDown
          className="size-4 shrink-0 text-ms-gold transition-transform group-data-[state=open]:rotate-180"
          aria-hidden="true"
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Content
          position="popper"
          sideOffset={4}
          collisionPadding={12}
          className="z-50 max-h-[min(20rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-lg border border-ms-border-control bg-ms-surface text-ms-text shadow-xl"
        >
          <Select.Viewport className="p-1">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-base outline-none select-none data-[highlighted]:bg-ms-accent data-[highlighted]:text-[#FFF4DC] data-[state=checked]:font-semibold md:text-sm"
              >
                <span className="min-w-0 break-words">
                  <Select.ItemText>{option.label}</Select.ItemText>
                </span>
                <Select.ItemIndicator className="shrink-0">
                  <Check className="size-4" aria-hidden="true" />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Viewport>
        </Select.Content>
      </Select.Portal>
    </Select.Root>
  );
}
