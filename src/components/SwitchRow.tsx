import { useId } from 'react';
import { Row, type RowProps } from './List';
import { Switch } from './Switch';

// Apart from List.tsx, so a page of plain rows doesn't load the switch and its glass.

/** A row whose control is a switch, labelled by the row's title. Tapping the switch toggles it; the row stays still. */
export function SwitchRow({
  checked,
  onCheckedChange,
  disabled,
  ...row
}: Omit<RowProps, 'trailing' | 'value' | 'chevron' | 'variant' | 'render'> & {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <Row
      {...row}
      disabled={disabled}
      title={<span id={id}>{row.title}</span>}
      trailing={
        <Switch
          aria-labelledby={id}
          checked={checked}
          disabled={disabled}
          onCheckedChange={(on: boolean) => {
            onCheckedChange(on);
          }}
        />
      }
    />
  );
}
