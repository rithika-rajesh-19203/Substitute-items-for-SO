import { useMemo } from 'react';
import { Banner, ColumnConfig } from '@canon';
import type { Item } from '../data/items';

/**
 * REORDER SUBSTITUTES — the priority list, edited in a dialog.
 *
 * The canon's rearrange dialog, used for a list that is only ordered: a drag
 * handle on the left of each row, or the handle focused and the arrow keys. The
 * order here IS the order the system tries substitutes in when it swaps an item
 * automatically, so the note above the list says so.
 */

export interface ReorderSubstitutesProps {
  original: Item;
  /** The mapped substitutes, in their current priority order. */
  mapped: Item[];
  onCancel: () => void;
  onSave: (orderedIds: string[]) => void;
}

export function ReorderSubstitutes({ original, mapped, onCancel, onSave }: ReorderSubstitutesProps) {
  const items = useMemo(
    () => mapped.map((i) => ({ id: i.id, label: i.name, detail: i.sku ? `SKU: ${i.sku}` : undefined, visible: true })),
    [mapped],
  );
  return (
    <ColumnConfig
      open
      title="Reorder Substitute Items"
      orderOnly
      saveWhenChanged
      items={items}
      onClose={onCancel}
      onSave={(next) => onSave(next.map((r) => r.id))}
      description={(
        <Banner tone="info">
          When {original.name} is substituted automatically, the system checks these items from top to bottom and
          picks the first one with enough stock.
        </Banner>
      )}
    />
  );
}
