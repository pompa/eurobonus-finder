import { Select as BaseSelect } from '@base-ui/react/select';
import type { ReactNode } from 'react';

export interface SelectItem<Value extends string> {
  value: Value;
  label: string;
  /** Shown in the trigger instead of the label, such as `SV` for Svenska. */
  short?: string;
  lang?: string;
}

/** A compact select: a pill trigger and a popup list in the extension's card look. */
export function Select<Value extends string>({
  items,
  value,
  onValueChange,
  label,
  icon,
  className = '',
}: {
  items: SelectItem<Value>[];
  value: Value;
  onValueChange: (value: Value) => void;
  /** The accessible name; there is no visible label. */
  label: string;
  icon?: ReactNode;
  className?: string;
}) {
  const current = items.find((item) => item.value === value);
  return (
    <BaseSelect.Root
      items={items}
      value={value}
      onValueChange={(next) => next && onValueChange(next as Value)}
    >
      <BaseSelect.Trigger className={`select-trigger ${className}`.trim()} aria-label={label}>
        {icon}
        <BaseSelect.Value>{() => current?.short ?? current?.label}</BaseSelect.Value>
        <BaseSelect.Icon className="select-icon">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <polyline points="7 10 12 15 17 10" />
          </svg>
        </BaseSelect.Icon>
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner
          className="select-positioner"
          sideOffset={6}
          align="end"
          alignItemWithTrigger={false}
        >
          <BaseSelect.Popup className="select-popup">
            <BaseSelect.List className="select-list">
              {items.map((item) => (
                <BaseSelect.Item
                  key={item.value}
                  value={item.value}
                  className="select-item"
                  lang={item.lang}
                >
                  <BaseSelect.ItemText>{item.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="select-indicator">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <polyline points="5 12.5 10 17.5 19 7" />
                    </svg>
                  </BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
