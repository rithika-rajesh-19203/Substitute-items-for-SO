import { useState } from 'react';
import { Banner, Button, Checkbox, Divider, Icon, InputField, Radio, Select, Stack, Inline, Surface, Tabs, Text } from '@canon';
import { notInFlow } from '../data/flow';
import type { PriceAllocation } from '../data/rules';

/**
 * ALL SETTINGS — the full-screen settings area, not a page inside the ERP shell.
 *
 * Only Items → Preferences (its Substitute Items section) is part of this flow. Every other entry in the
 * sidebar answers with `notInFlow`.
 */

export type ApplyMode = 'automatic' | 'manual';

const ORG_GROUPS = ['Organization', 'Users & Roles', 'Taxes & Compliance', 'Setup & Configurations', 'Customization', 'Automation'];
const GENERAL = ['Employees & Contractors', 'Customers and Vendors', 'Items', 'Accounting', 'Banking', 'Projects', 'Timesheet'];

const TABS = [
  { id: 'preferences', label: 'Preferences' },
  { id: 'fields', label: 'Fields' },
  { id: 'validation', label: 'Validation Rules' },
  { id: 'locking', label: 'Record Locking' },
  { id: 'buttons', label: 'Buttons' },
  { id: 'related', label: 'Related Lists' },
];

const OPTIONS: { id: ApplyMode; label: string; help: string }[] = [
  {
    id: 'automatic',
    label: 'Automatically',
    help: 'When an ordered item is short on stock, the system checks its substitute items in priority order and picks the first one with enough stock, without asking.',
  },
  {
    id: 'manual',
    label: 'Manually',
    help: 'Substitute items are never applied on their own. Users choose them from the Substitute Items action on the line item.',
  },
];

const PRICE_OPTIONS: { id: PriceAllocation; label: string; help: string }[] = [
  { id: 'substitute', label: "Substitute item's price", help: "The substitute line is priced at the substitute item's own selling price." },
  { id: 'original', label: "Parent item's price", help: "The substitute line is priced at the rate of the item that was originally ordered, so the customer's price does not change." },
];

const GENERAL_PREFS = [
  { label: 'Set a decimal rate for your item quantity', options: ['2', '0', '1', '3', '4'] },
  { label: 'Measure dimensions in', options: ['cm', 'in', 'mm'] },
  { label: 'Measure weights in', options: ['kg', 'g', 'lb', 'oz'] },
  { label: 'Select items when barcodes are scanned using', options: ['SKU', 'UPC', 'EAN', 'ISBN'] },
  { label: 'Inventory Valuation Method', options: ['FIFO (First In, First Out)', 'Weighted Average'] },
];

export interface SettingsProps {
  applyMode: ApplyMode;
  onApplyModeChange: (next: ApplyMode) => void;
  priceAllocation: PriceAllocation;
  onPriceAllocationChange: (next: PriceAllocation) => void;
  onClose: () => void;
}

export function Settings({ applyMode, onApplyModeChange, priceAllocation, onPriceAllocationChange, onClose }: SettingsProps) {
  const [prefs, setPrefs] = useState<Record<string, string>>({});
  const [dup, setDup] = useState(false);
  const [draft, setDraft] = useState<ApplyMode>(applyMode);
  const [priceDraft, setPriceDraft] = useState<PriceAllocation>(priceAllocation);
  const [saved, setSaved] = useState(false);

  return (
    <Surface tone="canvas" pad={0} radius="none" className="fixed inset-0 z-100 flex flex-col">
      {/* Header */}
      <Surface tone="default" pad={0} radius="none" border="default" className="flex-none">
        <Inline gap={8} align="center" justify="between" className="px-20 py-6">
          <Inline gap={6} align="center" className="flex-none">
            <Button emphasis="secondary" size="sm" icon="chevron-left" label="Back" onClick={onClose} />
            <Stack gap={0}>
              <Text size="heading" weight="semibold">All Settings</Text>
              <Text size="caption" tone="secondary">ERP - India Org</Text>
            </Stack>
          </Inline>
          <InputField
            aria-label="Search settings"
            placeholder="Search settings ( / )"
            icon="search"
            className="w-topbar-search"
            value=""
            onChange={() => notInFlow('Search settings')}
            onFocus={() => notInFlow('Search settings')}
          />
          <Button emphasis="secondary" onClick={onClose}>Close Settings</Button>
        </Inline>
      </Surface>

      <Inline gap={0} align="stretch" className="flex-1 min-h-0">
        {/* Sidebar */}
        <Surface tone="default" pad={0} radius="none" border="default" className="w-rail flex-none overflow-y-auto">
          <Stack gap={2} className="p-4">
            <Text size="overline" tone="secondary" className="px-4 pt-4">Organization settings</Text>
            {ORG_GROUPS.map((g) => (
              <Text key={g} as="button" size="body" className="flex items-center gap-4 px-4 h-button-lg text-start" onClick={() => notInFlow(g)}>
                <Icon name="chevron-right" size="sm" />{g}
              </Text>
            ))}
            <Text size="overline" tone="secondary" className="px-4 pt-8">Module settings</Text>
            <Text as="button" size="body" weight="semibold" className="flex items-center gap-4 px-4 h-button-lg text-start bg-surface-hover rounded-md" onClick={() => notInFlow('General')}>
              <Icon name="chevron-down" size="sm" />General
            </Text>
            {GENERAL.map((m) => {
              const on = m === 'Items';
              return (
                <Text
                  key={m}
                  as="button"
                  size="body"
                  weight={on ? 'semibold' : 'regular'}
                  aria-pressed={on}
                  tone={on ? 'inverse' : 'default'}
                  className={`px-8 h-button-lg text-start rounded-md ${on ? 'bg-primary-hover' : ''}`}
                  onClick={() => (on ? undefined : notInFlow(`${m} settings`))}
                >
                  {m}
                </Text>
              );
            })}
          </Stack>
        </Surface>

        {/* Content */}
        <Surface tone="default" pad={0} radius="none" className="relative flex-1 min-w-0 flex flex-col">
          <Stack gap={4} className="px-20 pt-8 flex-none">
            <Text size="title" weight="semibold">Items</Text>
            <Tabs
              items={TABS}
              value="preferences"
              onChange={(id) => notInFlow(TABS.find((t) => t.id === id)?.label ?? 'This tab')}
              label="Items settings"
              inset="none"
            >{null}</Tabs>
          </Stack>

          <>
              <Stack gap={8} className="px-20 py-8 flex-1 min-h-0 overflow-y-auto">
                {saved && <Banner tone="success" onDismiss={() => setSaved(false)}>Preferences saved.</Banner>}
                <Stack gap={4}>
                  {GENERAL_PREFS.map((r) => (
                    <Inline key={r.label} gap={8} align="center">
                      <Text className="w-modal-sm flex-none">{r.label}</Text>
                      <Select className="w-modal-sm" ariaLabel={r.label} options={r.options.map((o) => ({ value: o, label: o }))}
                        value={prefs[r.label] ?? r.options[0]} onChange={(v) => setPrefs((x) => ({ ...x, [r.label]: v }))} />
                    </Inline>
                  ))}
                  <Checkbox label="Allow duplicate item names" selection={dup ? 'checked' : 'unchecked'}
                    onSelectionChange={(n) => setDup(n === 'checked')} description="If you allow duplicate item names, all imports involving items will use SKU as the primary field for mapping." />
                </Stack>
                <Divider />
                <Stack gap={2}>
                  <Text size="heading" weight="semibold">Substitute Items</Text>
                  <Text size="body" tone="secondary">Choose how substitute items are applied to a sales order line when the ordered item does not have enough stock.</Text>
                </Stack>
                <Stack gap={6}>
                  {OPTIONS.map((o) => (
                    <label key={o.id}>
                      <Inline gap={4} align="start">
                        <Radio
                          className="mt-2"
                          name="apply-mode"
                          checked={draft === o.id}
                          onChange={() => { setDraft(o.id); setSaved(false); }}
                        />
                        <Stack gap={1}>
                          <Text size="body" weight="medium">{o.label}</Text>
                          <Text size="caption" tone="secondary">{o.help}</Text>
                        </Stack>
                      </Inline>
                    </label>
                  ))}
                </Stack>
                <Divider />
                <Stack gap={2}>
                  <Text size="heading" weight="semibold">Price allocation</Text>
                  <Text size="body" tone="secondary">When a substitute item is associated with a line in a transaction, choose whose price the substitute line takes.</Text>
                </Stack>
                <Stack gap={6}>
                  {PRICE_OPTIONS.map((o) => (
                    <label key={o.id}>
                      <Inline gap={4} align="start">
                        <Radio className="mt-2" name="price-allocation" checked={priceDraft === o.id} onChange={() => { setPriceDraft(o.id); setSaved(false); }} />
                        <Stack gap={1}>
                          <Text size="body" weight="medium">{o.label}</Text>
                          <Text size="caption" tone="secondary">{o.help}</Text>
                        </Stack>
                      </Inline>
                    </label>
                  ))}
                </Stack>
              </Stack>
              <Divider />
              <Inline gap={4} className="px-20 py-6 flex-none">
                <Button onClick={() => { onApplyModeChange(draft); onPriceAllocationChange(priceDraft); setSaved(true); }} disabled={draft === applyMode && priceDraft === priceAllocation && !saved}>Save</Button>
              </Inline>
            </>
        </Surface>
      </Inline>
    </Surface>
  );
}
