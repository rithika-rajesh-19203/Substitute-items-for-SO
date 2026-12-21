import { useMemo, useState } from 'react';
import { Banner, Button, Icon, Inline, InputField, Modal, Select, Stack, Surface, Text } from '@canon';
import { KIND_LABEL, compatible, kindTag } from '../data/items';
import type { Item, Tracking } from '../data/items';

/**
 * MAP SUBSTITUTE ITEMS — the two-pane picker behind the button on the
 * Substitute Items tab.
 *
 * Left: every item, alphabetical, searchable; clicking a name selects it (its
 * tick turns green and its name goes bold). Right: what is selected, each with
 * a ✕ to take it back out. Save validates the whole selection against the
 * original, and refuses it with a banner when an inventory-tracked item and a
 * non-inventory item would be paired — the user fixes it by removing the odd
 * ones, not by being told which.
 *
 * Selection order is the priority on a sales order.
 */

export interface MapSubstitutesProps {
  open: boolean;
  item: Item;
  items: Item[];
  /** Ids already mapped — they are not offered again. */
  alreadyMapped: string[];
  onCancel: () => void;
  onMap: (picked: string[]) => void;
}

const TRACKING_FILTER = [
  { value: 'all', label: 'All tracking types' },
  { value: 'batch', label: 'Batch' },
  { value: 'bin', label: 'Bin' },
  { value: 'serial', label: 'Serial number' },
  { value: 'none', label: 'Not tracked' },
];

const MISMATCH = 'The original and substitute items must have compatible item types for substitution. An inventory-tracked item, a non-inventory item and a service cannot be associated as substitutes of one another.';

export function MapSubstitutes(props: MapSubstitutesProps) {
  //  Keyed by the item, so reopening for another item starts clean.
  return props.open ? <Body key={props.item.id} {...props} /> : null;
}

function Body({ item, items, alreadyMapped, onCancel, onMap }: MapSubstitutesProps) {
  const [query, setQuery] = useState('');
  //  An ordered list, not a set: the order they were picked is the priority.
  const [picked, setPicked] = useState<string[]>([]);
  const [tracking, setTracking] = useState('all');
  const [error, setError] = useState<string | null>(null);

  const all = useMemo(() => items
    .filter((i) => i.id !== item.id && !alreadyMapped.includes(i.id))
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })), [items, item.id, alreadyMapped]);
  const byTracking = (i: Item) => tracking === 'all'
    || (tracking === 'none' ? i.type === 'inventory' && i.tracking.length === 0 : i.tracking.includes(tracking as Tracking));
  const shown = all.filter((i) => byTracking(i) && `${i.name} ${i.sku}`.toLowerCase().includes(query.trim().toLowerCase()));

  const toggle = (id: string) => {
    setError(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const save = () => {
    if (picked.some((id) => !compatible(item, items.find((i) => i.id === id)!))) { setError(MISMATCH); return; }
    onMap(picked);
  };

  return (
    <Modal
      open
      title="Map Substitute Items"
      width="xl"
      onRequestClose={onCancel}
      primaryAction={{ label: 'Save', disabled: picked.length === 0, onSelect: save }}
      secondaryAction={{ label: 'Cancel', onSelect: onCancel }}
    >
      <Stack gap={8}>
        <Banner tone="info">
          <Text as="span" tone="inherit">
            <Text as="span" tone="inherit" weight="semibold">{item.name}</Text> is {item.type === 'inventory' ? 'an' : 'a'} {kindTag(item)} item. Only {KIND_LABEL[item.type].toLowerCase()} items can be mapped
            as its substitutes — every item is listed; use the filter to narrow by tracking type.
          </Text>
        </Banner>
        {error ? <Banner tone="danger" onDismiss={() => setError(null)}>{error}</Banner> : null}
        <Inline gap={10} align="start">
          <Stack gap={4} className="flex-1 min-w-0">
            <Text as="h3" size="overline" tone="secondary">All items</Text>
            <Inline gap={4} align="center">
              <InputField
                icon="search"
                placeholder="Enter item name to search"
                aria-label="Search items"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="flex-1 min-w-0"
              />
              <Select
                options={TRACKING_FILTER}
                value={tracking}
                onChange={setTracking}
                ariaLabel="Filter by inventory tracking type"
                className="w-picker-filter flex-none"
              />
            </Inline>
            <Surface pad={2} radius="md" border="default" className="h-picker-pane overflow-y-auto">
              <Stack gap={0}>
                {shown.map((i) => {
                  const on = picked.includes(i.id);
                  return (
                    <Text
                      key={i.id}
                      as="button"
                      aria-pressed={on}
                      onClick={() => toggle(i.id)}
                      className="flex w-full items-center justify-between gap-4 rounded-md px-6 py-4 text-start cursor-pointer hover:bg-surface-hover"
                    >
                      <Stack gap={0} className="min-w-0">
                        <Text as="span" weight={on ? 'semibold' : 'regular'} tone={compatible(item, i) ? 'default' : 'secondary'}>{i.name}</Text>
                        {i.sku ? <Text as="span" size="body-sm" tone="secondary">SKU: {i.sku}</Text> : null}
                      </Stack>
                      <Inline gap={5} align="center" className="flex-none">
                        <Icon name="check-circle" size="lg" tone={on ? 'success' : 'disabled'} />
                      </Inline>
                    </Text>
                  );
                })}
                {shown.length === 0 ? <Text tone="secondary" className="p-8">No items match the search or filter</Text> : null}
              </Stack>
            </Surface>
          </Stack>

          <Icon name="arrow-right" size="xl" tone="muted" className="mt-20 flex-none" />

          <Stack gap={4} className="flex-1 min-w-0">
            <Text as="h3" size="overline" tone="secondary">Selected items</Text>
            <Surface pad={2} radius="md" border="default" className="h-picker-pane overflow-y-auto">
              {picked.length ? (
                <Stack gap={0}>
                  {picked.map((id) => {
                    const i = items.find((x) => x.id === id)!;
                    return (
                      <Inline key={id} justify="between" className="px-6 py-4">
                        <Stack gap={0} className="min-w-0">
                          <Text as="span">{i.name}</Text>
                          {!compatible(item, i) ? <Text as="span" size="body-sm" tone="warning">Not compatible — remove to save</Text> : null}
                        </Stack>
                        <Button size="sm" emphasis="secondary" intent="danger" icon="close" label={`Remove ${i.name}`} onClick={() => toggle(id)} />
                      </Inline>
                    );
                  })}
                </Stack>
              ) : (
                <Stack align="center" justify="center" className="h-full p-10">
                  <Text tone="secondary" className="text-center">Click the item names from the left pane to select them</Text>
                </Stack>
              )}
            </Surface>
          </Stack>
        </Inline>
      </Stack>
    </Modal>
  );
}
