import { useState } from 'react';
import { Banner, Button, Divider, Inline, InputField, Modal, Radio, Select, Stack, Surface, Text } from '@canon';
import { available, round } from '../data/items';
import type { Item } from '../data/items';

/**
 * SUBSTITUTE ITEMS — opened from a line's `⋯` on the sales order.
 *
 * The same dialog the purchase order uses, adapted: a summary of the line, then
 * one row per substitute — item, rate, quantity — and `Add New Row`. Only the
 * items mapped as substitutes of this one are offered, each with what is on the
 * shelf, because that is what the user is deciding on.
 *
 * Quantity not given to a substitute stays on the original line, so a partial
 * substitution is allowed. A sales order is a promise, not a stock movement:
 * stock short on a substitute is a warning, not a block.
 */

/** What to do with the original item when its stock cannot cover the line. */
export type ShortageMode = 'partial' | 'full' | 'wait';

const SHORTAGE: { id: ShortageMode; label: string }[] = [
  { id: 'partial', label: 'Use the original product for the available quantity and substitute only the remaining quantity.' },
  { id: 'full', label: 'Substitute the entire requested quantity with an alternate product.' },
  { id: 'wait', label: 'Avoid partial substitution and wait for the original product to become available.' },
];

export interface Allocation { itemId: string; qty: number; rate?: number }

export interface SubstituteItemsProps {
  /** Settings → Substitute Items → Preferences: what happens to the original item when it is short. */
  mode: ShortageMode;
  onModeChange: (next: ShortageMode) => void;
  original: Item;
  /** The substitute the item's substitution rules choose for this order, for a quantity. */
  suggest?: (need: number) => { sub: Item; label: string } | undefined;
  /** The line's rate and quantity, as they are on the order now. */
  rate: number;
  qty: number;
  /** Whose price a substitute takes: its own, or the original item's (this line's rate). */
  priceAllocation?: 'substitute' | 'original';
  /** Mapped substitutes, highest priority first. */
  substitutes: Item[];
  onCancel: () => void;
  onReplace: (allocation: Allocation[]) => void;
}

interface Draft { key: number; itemId: string; rate: string; qty: string }

const num = (v: string) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

export function SubstituteItems({ mode, onModeChange, suggest, original, rate, qty, priceAllocation = 'substitute', substitutes, onCancel, onReplace }: SubstituteItemsProps) {
  //  Partial: the original is offered too, and starts with what it has.
  const have = Math.max(0, available(original));
  //  A matching substitution rule pre-selects its substitute for what is needed.
  const needFor = (m: ShortageMode) => (m === 'partial' && have > 0 && have < qty ? round(qty - have) : qty);
  const ruleFor = (m: ShortageMode) => (m === 'wait' ? undefined : suggest?.(needFor(m)));
  const priceOf = (it?: Item) => (priceAllocation === 'original' ? String(rate) : it?.rate ? String(it.rate) : '');
  const blank = (m: ShortageMode, key: number): Draft => {
    const r = ruleFor(m);
    return { key, itemId: r?.sub.id ?? '', rate: priceOf(r?.sub), qty: String(needFor(m)) };
  };
  const initial = (m: ShortageMode): Draft[] => (m === 'partial' && have > 0 && have < qty
    ? [{ key: 1, itemId: original.id, rate: String(rate), qty: String(have) }, blank(m, 2)]
    : [blank(m, 1)]);
  const [rows, setRows] = useState<Draft[]>(() => initial(mode));
  const changeMode = (m: ShortageMode) => { onModeChange(m); setRows(initial(m)); setTried(false); };
  const [tried, setTried] = useState(false);
  const matched = ruleFor(mode);

  const pool = mode === 'partial' ? [original, ...substitutes] : substitutes;
  const options = pool.map((s) => ({
    value: s.id,
    label: `${s.id === original.id ? `${s.name} (original)` : s.name} · ${Math.max(0, available(s))} available`,
  }));
  const patch = (key: number, p: Partial<Draft>) => setRows((r) => r.map((x) => (x.key === key ? { ...x, ...p } : x)));
  const pick = (key: number, itemId: string) => {
    const it = pool.find((s) => s.id === itemId);
    patch(key, { itemId, rate: it === original ? String(rate) : priceOf(it) });
  };
  const add = () => setRows((r) => [...r, { key: Math.max(...r.map((x) => x.key)) + 1, itemId: '', rate: '', qty: '1' }]);

  const chosen = rows.map((r) => r.itemId).filter(Boolean);
  const used = rows.reduce((s, r) => s + (r.itemId ? num(r.qty) : 0), 0);
  const problem = (() => {
    if (rows.some((r) => !r.itemId)) return 'Select an item in every row, or remove the empty one';
    if (new Set(chosen).size !== chosen.length) return 'The same substitute is chosen twice';
    if (rows.some((r) => num(r.qty) <= 0)) return 'Enter a quantity for every row';
    if (used > qty) return `That is ${round(used - qty)} more than the ${qty} on the line`;
    if (mode !== 'wait' && used < qty) return `${round(qty - used)} of the ${qty} is not assigned to any item`;
    return null;
  })();

  const replace = () => {
    setTried(true);
    if (problem) return;
    onReplace(rows.map((r) => ({ itemId: r.itemId, qty: num(r.qty), rate: num(r.rate) })));
  };

  const short = rows.filter((r) => {
    const it = pool.find((s) => s.id === r.itemId);
    return it && num(r.qty) > Math.max(0, available(it));
  });

  return (
    <Modal
      open
      title="Substitute Items"
      width="lg"
      onRequestClose={onCancel}
      primaryAction={{ label: 'Replace', onSelect: replace, disabled: substitutes.length === 0 || mode === 'wait' }}
      secondaryAction={{ label: 'Cancel', onSelect: onCancel }}
    >
      <Stack gap={8}>
        <Surface tone="sunken" pad={8} radius="md" border="divider">
          <Inline gap={10} align="center" wrap>
            <Text weight="semibold" className="flex-1 min-w-0">{original.name}</Text>
            <Stack gap={1}><Text size="body-sm" tone="secondary">Rate</Text><Text weight="semibold">{rate}</Text></Stack>
            <Stack gap={1}><Text size="body-sm" tone="secondary">Quantity</Text><Text weight="semibold">{qty} {original.unit}</Text></Stack>
          </Inline>
        </Surface>

        <Surface tone="sunken" pad={8} radius="md" border="default">
        <Stack gap={3}>
          <Text size="overline" tone="secondary">Preference</Text>
          <Text weight="semibold">When the original item is short on stock</Text>
          {SHORTAGE.map((o) => (
            <label key={o.id}>
              <Inline gap={4} align="start">
                <Radio className="mt-2" name="shortage-mode" checked={mode === o.id} onChange={() => changeMode(o.id)} />
                <Text>{o.label}</Text>
              </Inline>
            </label>
          ))}
        </Stack>
        </Surface>

        <Divider />
        <Text size="overline" tone="secondary">Substitution</Text>

        {mode === 'wait' ? (
          <Banner tone="info">
            Your preference is to avoid partial substitution and wait for {original.name} to become available, so substitute items are not applied here. Choose another option above to substitute.
          </Banner>
        ) : substitutes.length === 0 ? (
          <Banner tone="info">No substitute items are mapped to {original.name}. Map them from the item's Substitute Items tab.</Banner>
        ) : (
          <Stack gap={4}>
            <Inline gap={6} align="center">
              <Text as="span" size="overline" tone="secondary" className="flex-1 min-w-0">Alternate item</Text>
              <Text as="span" size="overline" tone="secondary" className="w-picker-filter flex-none">Rate</Text>
              <Text as="span" size="overline" tone="secondary" className="w-picker-filter flex-none">Quantity</Text>
              <Text as="span" className="w-pt-row flex-none">{''}</Text>
            </Inline>
            {rows.map((r) => (
              <Inline key={r.key} gap={6} align="center">
                <Select
                  className="flex-1 min-w-0"
                  ariaLabel="Alternate item"
                  options={options.filter((o) => o.value === r.itemId || !chosen.includes(o.value))}
                  value={r.itemId}
                  onChange={(v) => pick(r.key, v)}
                  placeholder="Select"
                  error={tried && !r.itemId}
                />
                <InputField className="w-picker-filter flex-none" format="decimal" aria-label="Rate" value={r.rate} onChange={(e) => patch(r.key, { rate: e.target.value })} />
                <InputField className="w-picker-filter flex-none" format="numeric" aria-label="Quantity" value={r.qty} onChange={(e) => patch(r.key, { qty: e.target.value })} />
                <Button
                  size="sm" emphasis="secondary" icon="delete" label="Remove row"
                  disabled={rows.length === 1}
                  onClick={() => setRows((x) => x.filter((y) => y.key !== r.key))}
                />
              </Inline>
            ))}
            <Inline>
              <Button size="sm" emphasis="secondary" icon="plus" onClick={add} disabled={rows.length >= substitutes.length}>Add New Row</Button>
            </Inline>
          </Stack>
        )}

        {matched ? <Banner tone="success">{matched.label} matched this order, so {matched.sub.name} is pre-selected. You can change it.</Banner> : null}
        {tried && problem ? <Text size="body-sm" tone="danger">{problem}</Text> : null}
        {short.length ? (
          <Banner tone="warning">
            {short.map((r) => pool.find((s) => s.id === r.itemId)!.name).join(', ')} {short.length === 1 ? 'has' : 'have'} less stock than the quantity entered.
          </Banner>
        ) : null}
        <Banner tone="warning">
          {mode === 'partial'
            ? `Replacing splits this line: ${original.name} keeps the quantity you give it and the rest moves to the substitutes above.`
            : `Replacing swaps the entire line for the items above. ${original.name} is not offered as an option.`}
        </Banner>
      </Stack>
    </Modal>
  );
}
