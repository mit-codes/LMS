import { useCallback, useState, Children, isValidElement } from 'react';
import { Select as SelectPrimitive } from '@base-ui/react/select';
import { cn } from '@/lib/utils';
import { ChevronDown, Check } from 'lucide-react';

/* ── extracts option value/label pairs from native <option> children ── */
function extractOptions(children) {
  const items = [];
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.type === 'option') {
      items.push({ value: child.props.value, label: child.props.children });
    }
  });
  return items;
}

const Select = ({ className, children, value, onChange, placeholder, ...props }) => {
  const items = extractOptions(children);
  const [open, setOpen] = useState(false);

  /* find label for the current value — handles async-loaded options */
  const selectedItem = items.find((item) => item.value === value);
  const displayText = selectedItem?.label ?? null;

  const handleValueChange = useCallback(
    (newValue) => {
      onChange?.({ target: { value: newValue ?? '' } });
    },
    [onChange],
  );

  return (
    <SelectPrimitive.Root
      value={value ?? null}
      onValueChange={handleValueChange}
      onOpenChange={setOpen}
      {...props}
    >
      <SelectPrimitive.Trigger
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/60 bg-white px-3.5 py-2 text-sm',
          'transition-all duration-200 ease-apple',
          'focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40',
          'disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
      >
        <span className={cn('flex-1 text-left truncate', !displayText && 'text-muted-foreground/70')}>
          {displayText || placeholder || 'Select...'}
        </span>
        <ChevronDown
          className={cn(
            'h-4 w-4 shrink-0 text-muted-foreground/40 transition-transform duration-200',
            open && 'rotate-180',
          )}
        />
      </SelectPrimitive.Trigger>

      <SelectPrimitive.Portal>
        <SelectPrimitive.Positioner sideOffset={4} align="start" positionMethod="fixed">
          <SelectPrimitive.Popup
            className={cn(
              'z-[9999] w-[var(--anchor-width)] origin-top rounded-xl border border-white/40 p-1',
              'bg-white/70 backdrop-blur-xl',
              'shadow-[0_8px_24px_-4px_rgba(5,31,32,0.12),0_16px_48px_-8px_rgba(5,31,32,0.2)]',
              'select-popup-enter',
            )}
          >
            <SelectPrimitive.List
              className="max-h-72 overflow-y-auto overscroll-contain py-0.5"
            >
              {items.map((item) => (
                <SelectPrimitive.Item
                  key={item.value}
                  value={item.value}
                  className="group flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors duration-100 data-[highlighted]:bg-primary/10 data-[highlighted]:text-foreground data-[selected]:text-foreground data-[selected]:font-medium"
                >
                  <SelectPrimitive.ItemIndicator className="flex items-center">
                    <Check className="h-3.5 w-3.5 text-primary opacity-0 group-data-[selected]:opacity-100 transition-opacity duration-100" />
                  </SelectPrimitive.ItemIndicator>
                  <SelectPrimitive.ItemText as="span" className="truncate">
                    {item.label}
                  </SelectPrimitive.ItemText>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.List>
          </SelectPrimitive.Popup>
        </SelectPrimitive.Positioner>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
};

export { Select };
