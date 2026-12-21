import { useMemo, useRef, useState } from 'react';
import {
  Avatar, Banner, Button, DescriptionList, DetailsToolbar, Divider, Icon, Inline, Menu, MiniList, PageChrome,
  PageHeader, SplitView, Stack, StatusBadge, Surface, Table, Tabs, Text,
} from '@canon';
import type { DetailsToolbarGroup, MenuEntry, MiniListItem, TableColumn } from '@canon';
import { available, money, rupees, trackingPhrase } from '../data/items';
import type { Item, Substitutes } from '../data/items';
import { notInFlow } from '../data/flow';
import { MapSubstitutes } from './MapSubstitutes';
import { ReorderSubstitutes } from './ReorderSubstitutes';
import { SubstitutionRuleEditor } from './SubstituteRules';
import { describe } from '../data/rules';
import type { SubstituteRule } from '../data/rules';

/**
 * ITEMS → one item. The reference screen: the module's tab strip, the mini list
 * of items, and the record with its stock card and tabbed section.
 *
 * Only two tabs of the record are part of this flow — Item Details, so there is
 * something to read, and Substitute Items, which is the feature. The rest call
 * `notInFlow` and do not switch.
 */

const MODULE_TABS = [
  { id: 'items', label: 'Items' },
  { id: 'bom', label: 'Bill of Materials' },
  { id: 'plans', label: 'Plans and Addons' },
  { id: 'widgets', label: 'Pricing Widgets' },
  { id: 'coupons', label: 'Coupons' },
  { id: 'modifiers', label: 'Modifiers' },
  { id: 'price-lists', label: 'Price Lists' },
];

const RECORD_TABS = [
  { id: 'details', label: 'Item Details' },
  { id: 'locations', label: 'Locations' },
  { id: 'price-lists', label: 'Price Lists' },
  { id: 'substitutes', label: 'Substitute Items' },
];
const IN_FLOW_TABS = new Set(['details', 'substitutes']);

const toolbar: DetailsToolbarGroup[] = [
  {
    id: 'item', label: 'Item actions',
    items: [
      { id: 'edit', label: 'Edit', icon: 'edit', onSelect: () => notInFlow('Edit') },
      { id: 'adjust', label: 'Adjust Stock', icon: 'inventory', onSelect: () => notInFlow('Adjust Stock') },
      { id: 'start', label: 'Start', icon: 'timesheets', onSelect: () => notInFlow('Start') },
      { id: 'log', label: 'Log Time', icon: 'timesheets', onSelect: () => notInFlow('Log Time') },
    ],
  },
];

const MORE: MenuEntry[] = [
  { id: 'clone', label: 'Clone', icon: 'clone', onSelect: () => notInFlow('Clone') },
  { id: 'inactive', label: 'Mark as Inactive', icon: 'lock', onSelect: () => notInFlow('Mark as Inactive') },
  { separator: true },
  { id: 'delete', label: 'Delete', icon: 'delete', tone: 'danger', onSelect: () => notInFlow('Delete') },
];

/** The module's own tab strip, shared by the list and the record. */
function ModuleTabs() {
  return (
    <Tabs
      items={MODULE_TABS}
      value="items"
      onChange={(id) => notInFlow(MODULE_TABS.find((t) => t.id === id)?.label ?? 'This tab')}
      label="Items module"
    >
      {null}
    </Tabs>
  );
}

/* ── THE LIST VIEW ────────────────────────────────────────────────────────── */

export interface ItemsListProps {
  items: Item[];
  onOpen: (id: string) => void;
}

/** ITEMS → Active Items. The module's landing page; a name opens the record. */
export function ItemsList({ items, onOpen }: ItemsListProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const columns: TableColumn<Item>[] = [
    {
      id: 'name', header: 'Name',
      cell: (r) => (
        <Inline gap={6} align="center">
          <Avatar name={r.name} size="sm" />
          <Text as="button" tone="link" onClick={() => onOpen(r.id)} className="cursor-pointer text-start">{r.name}</Text>
        </Inline>
      ),
    },
    { id: 'sku', header: 'SKU', cell: (r) => r.sku },
    { id: 'pdesc', header: 'Purchase Description', cell: () => '' },
    { id: 'prate', header: 'Purchase Rate', align: 'end', cell: (r) => (r.purchaseRate ? money.format(r.purchaseRate) : '') },
    { id: 'desc', header: 'Description', cell: () => '' },
    { id: 'rate', header: 'Rate', align: 'end', cell: (r) => (r.rate ? money.format(r.rate) : r.id === 'water-can' ? money.format(0) : '0') },
    { id: 'stock', header: 'Stock on Hand', align: 'end', cell: (r) => (r.type === 'inventory' ? r.onHand.toFixed(r.id === 'water-can' ? 5 : 2) : '') },
  ];

  return (
    <Stack gap={0} className="flex-1 min-h-0">
      <ModuleTabs />
      <PageChrome>
        <PageHeader
          type="list"
          title="Active Items"
          views={[{ id: 'active', label: 'Active Items' }]}
          onViewChange={() => notInFlow('Other item views')}
          onViewMenuToggle={() => notInFlow('Other item views')}
          cta={{ label: 'New', icon: 'plus', onSelect: () => notInFlow('New item') }}
          trailing={[{ id: 'more', label: 'More actions', icon: 'more', onSelect: () => notInFlow('More actions') }]}
        />
      </PageChrome>
      <Surface tone="default" pad={0} radius="none" className="flex-1 min-h-0">
        <Table<Item>
          caption="Active items"
          placement="page"
          columns={columns}
          rows={items}
          rowKey={(r) => r.id}
          selection={{ selected, onChange: setSelected, allLabel: `Select all ${items.length} items`, rowLabel: (r) => `Select ${r.name}` }}
          onConfigure={{ label: 'Configure columns', onSelect: () => notInFlow('Column configuration') }}
        />
      </Surface>
    </Stack>
  );
}

/* ── THE RECORD ───────────────────────────────────────────────────────────── */

export interface ItemsModuleProps {
  items: Item[];
  subs: Substitutes;
  activeId: string;
  onActivate: (id: string) => void;
  onMap: (itemId: string, picked: string[]) => void;
  onReorder: (itemId: string, orderedIds: string[]) => void;
  rules: SubstituteRule[];
  onRulesChange: (next: SubstituteRule[]) => void;
  onClose: () => void;
  onCreateOrder: () => void;
  /** Set when the mapping modal should already be open. */
  mapping: boolean;
  onMappingChange: (open: boolean) => void;
  notice: string | null;
  onNotice: (message: string | null) => void;
}

export function ItemsModule({
  items, subs, activeId, onActivate, onMap, onReorder, rules, onRulesChange, onClose, onCreateOrder, mapping, onMappingChange, notice, onNotice,
}: ItemsModuleProps) {
  const rows: MiniListItem[] = useMemo(() => items.map((i) => ({
    id: i.id,
    name: i.name,
    //  The reference leaves Football and the PT items blank rather than ₹0.00,
    //  and shows it for water can.
    amount: i.rate > 0 || i.id === 'water-can' ? money.format(i.rate) : undefined,
  })), [items]);

  const item = items.find((i) => i.id === activeId) ?? items[0];

  return (
    <Stack gap={0} className="flex-1 min-h-0">
      <ModuleTabs />
      <SplitView
        list={(
          <MiniList
            label="Items"
            items={rows}
            activeId={item.id}
            onActivate={onActivate}
            views={[{ id: 'active', label: 'Active Items' }]}
            viewId="active"
            onViewChange={() => notInFlow('Other item views')}
            onCreate={() => notInFlow('New item')}
            moreEntries={[
              { id: 'import', label: 'Import Items', icon: 'import', onSelect: () => notInFlow('Import Items') },
              { id: 'export', label: 'Export Items', icon: 'export', onSelect: () => notInFlow('Export Items') },
            ]}
          />
        )}
      >
        <ItemRecord
          key={item.id}
          item={item}
          items={items}
          subs={subs}
          onMap={onMap}
          onReorder={onReorder}
          rules={rules}
          onRulesChange={onRulesChange}
          onClose={onClose}
          onCreateOrder={onCreateOrder}
          mapping={mapping}
          onMappingChange={onMappingChange}
          notice={notice}
          onNotice={onNotice}
        />
      </SplitView>
    </Stack>
  );
}

type RecordProps = Omit<ItemsModuleProps, 'activeId' | 'onActivate'> & { item: Item };

function ItemRecord({
  item, items, subs, onMap, onReorder, rules, onRulesChange, onClose, onCreateOrder, mapping, onMappingChange, notice, onNotice,
}: RecordProps) {
  const moreRef = useRef<HTMLButtonElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [tab, setTab] = useState('details');
  const [reordering, setReordering] = useState(false);
  const [ruling, setRuling] = useState(false);
  const rule = rules.find((r) => r.itemId === item.id);
  const [showStock, setShowStock] = useState(true);
  const mapped = (subs[item.id] ?? []).map((id) => items.find((i) => i.id === id)).filter((i): i is Item => Boolean(i));

  return (
    <>
      <PageHeader
        type="detail"
        title={item.name}
        parent={{ label: 'Items', href: '#' }}
        onBack={onClose}
      />
      <DetailsToolbar
        groups={toolbar}
        overflow={{ ref: moreRef, expanded: moreOpen, onSelect: () => setMoreOpen((o) => !o) }}
      />
      <Menu
        anchor={moreRef.current}
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        label="More actions for this item"
        align="start"
        emphasis="strong"
        entries={MORE}
      />

      <Surface tone="canvas" pad={0} radius="none" className="flex-1 min-h-0 overflow-y-auto">
        <Stack gap={8} className="p-10">
          {notice ? (
            <Banner tone="success" onDismiss={() => onNotice(null)}>
              <Inline gap={6} align="center" wrap className="flex-1 min-w-0">
                <Text as="span" tone="inherit" className="flex-1 min-w-0">{notice}</Text>
                <Button size="sm" emphasis="secondary" icon="plus" onClick={onCreateOrder}>Create a sales order</Button>
              </Inline>
            </Banner>
          ) : null}

          {/* ── THE ITEM CARD: identity, stock on hand, and the stock details ── */}
          <Surface pad={10} radius="card" border="default">
            <Stack gap={8}>
              <Inline gap={8} align="start" justify="between" wrap>
                <Inline gap={8} align="start">
                  <Surface tone="sunken" pad={8} radius="md" border="default" className="flex-none">
                    <Icon name="upload" size="xl" tone="muted" />
                  </Surface>
                  <Stack gap={3}>
                    <StatusBadge status="success" emphasis="solid">Active</StatusBadge>
                    <Text as="h2" size="title">{item.name}</Text>
                  </Stack>
                </Inline>
                <Stack gap={1} align="end">
                  <Text size="body-sm" tone="secondary">Stock on Hand</Text>
                  <Text size="title" className="tabular-nums">{item.onHand.toFixed(5)} {item.unit}</Text>
                  <Text as="button" tone="link" onClick={() => setShowStock((s) => !s)} className="cursor-pointer">
                    {showStock ? 'Hide Details' : 'Show Details'}
                  </Text>
                </Stack>
              </Inline>

              {showStock ? (
                <>
                  <Divider />
                  <Stack gap={6}>
                    <Inline gap={6} align="center" wrap>
                      <Text as="h3" size="body-lg" weight="semibold">Stock Details</Text>
                      <Text as="button" tone="link" onClick={() => notInFlow('Stock in other units')} className="inline-flex cursor-pointer items-center gap-3">
                        <Icon name="inventory" size="sm" />View stock in other units
                      </Text>
                    </Inline>
                    <Inline gap={12} align="center" wrap>
                      <Text tone="secondary">Stock on Hand: <Text as="span" weight="semibold" className="tabular-nums">{item.onHand.toFixed(5)}</Text></Text>
                      <Text tone="secondary">Committed Stock: <Text as="span" weight="semibold" className="tabular-nums">{item.committed.toFixed(5)}</Text></Text>
                      <Text tone="secondary">Available for Sale: <Text as="span" weight="semibold" className="tabular-nums">{available(item).toFixed(5)}</Text></Text>
                    </Inline>
                    <Divider />
                    <Inline gap={8} align="center" wrap>
                      <Text tone="secondary">To be Received: <Text as="span" weight="semibold">{item.toBeReceived}</Text></Text>
                      <Text tone="tertiary" aria-hidden>•</Text>
                      <Text tone="secondary">To be Billed: <Text as="span" weight="semibold">{item.toBeBilled}</Text></Text>
                    </Inline>
                  </Stack>
                </>
              ) : null}
            </Stack>
          </Surface>

          {/* ── THE RECORD'S TABS ─────────────────────────────────────────── */}
          <Surface pad={0} radius="card" border="default" className="overflow-hidden">
            <Tabs
              items={RECORD_TABS.map((t) => (t.id === 'substitutes' && mapped.length
                ? { ...t, badge: String(mapped.length) } : t))}
              value={tab}
              onChange={(id) => (IN_FLOW_TABS.has(id) ? setTab(id) : notInFlow(RECORD_TABS.find((t) => t.id === id)?.label ?? 'This tab'))}
              label="Item sections"
            >
              {tab === 'details' ? <ItemFields item={item} /> : (
                <SubstituteItems
                  item={item}
                  mapped={mapped}
                  onMap={() => onMappingChange(true)}
                  onReorder={() => setReordering(true)}
                  onRule={() => (mapped.length ? setRuling(true) : onNotice(`Map substitute items to ${item.name} before adding a substitution rule.`))}
                  items={items}
                  rule={rule}
                />
              )}
            </Tabs>
          </Surface>
        </Stack>
      </Surface>

      {ruling ? (
        <SubstitutionRuleEditor
          item={item}
          items={items}
          subs={subs}
          rule={rule}
          onCancel={() => setRuling(false)}
          onSave={(r) => {
            onRulesChange(rule ? rules.map((x) => (x.id === r.id ? r : x)) : [...rules, r]);
            setRuling(false);
            onNotice(`Substitution rule saved for ${item.name}. It applies when substitutes are set to be applied automatically.`);
          }}
        />
      ) : null}

      {reordering ? (
        <ReorderSubstitutes
          original={item}
          mapped={mapped}
          onCancel={() => setReordering(false)}
          onSave={(ids) => {
            onReorder(item.id, ids);
            setReordering(false);
            onNotice(`Priority updated. ${items.find((i) => i.id === ids[0])?.name} is now tried first when ${item.name} is substituted automatically.`);
          }}
        />
      ) : null}

      <MapSubstitutes
        open={mapping}
        item={item}
        items={items}
        alreadyMapped={subs[item.id] ?? []}
        onCancel={() => onMappingChange(false)}
        onMap={(picked) => {
          onMap(item.id, picked);
          onMappingChange(false);
          setTab('substitutes');
          onNotice(`${picked.length} substitute ${picked.length === 1 ? 'item' : 'items'} mapped to ${item.name}. They are offered on a sales order when ${item.name} is short.`);
        }}
      />
    </>
  );
}

function ItemFields({ item }: { item: Item }) {
  return (
    <Stack gap={8} className="p-15">
      <Text as="h2" size="heading">Item Details</Text>
      <Inline gap={16} align="start" wrap>
        <DescriptionList className="flex-1 min-w-0" items={[
          { label: 'Item Name', value: <Text as="span" tone="link">{item.name}</Text> },
          { label: 'Unit', value: item.unit },
          { label: 'Default Purchase Unit', value: item.unit },
          { label: 'Tax Preference', value: 'Taxable' },
        ]} />
        <DescriptionList className="flex-1 min-w-0" items={[
          { label: 'Item Type', value: item.type === 'inventory' ? 'Inventory Items' : item.type === 'service' ? 'Service' : 'Non-Inventory Goods' },
          { label: 'Tracking', value: item.type === 'inventory' ? (trackingPhrase(item) ? `By ${trackingPhrase(item)} number` : 'Not tracked') : '—' },
          { label: 'Unit Group', value: `${item.unit} ()` },
          { label: 'Created Source', value: 'User' },
          { label: 'Intra State Tax Rate', value: 'GST0 0 %' },
        ]} />
      </Inline>
    </Stack>
  );
}

/* ── THE SUBSTITUTE ITEMS TAB ─────────────────────────────────────────────── */

interface SubstituteItemsProps {
  item: Item;
  mapped: Item[];
  onMap: () => void;
  onReorder: () => void;
  onRule: () => void;
  items: Item[];
  rule?: SubstituteRule;
}

function SubstituteItems({ item, mapped, onMap, onReorder, onRule, items, rule }: SubstituteItemsProps) {
  const columns: TableColumn<Item>[] = [
    { id: 'priority', header: 'Priority', cell: (r) => `#${mapped.indexOf(r) + 1}` },
    {
      id: 'name', header: 'Name',
      cell: (r) => (
        <Inline gap={6} align="center">
          <Avatar name={r.name} size="sm" />
          <Text as="span" tone="link">{r.name}</Text>
        </Inline>
      ),
    },
    { id: 'sku', header: 'SKU', cell: (r) => r.sku },
    { id: 'rate', header: 'Rate', align: 'end', cell: (r) => rupees(r.rate) },
    { id: 'purchase', header: 'Purchase Rate', align: 'end', cell: (r) => rupees(r.purchaseRate) },
  ];

  return (
    <Stack gap={8} className="p-15">
      <Inline gap={6} align="center" justify="between" wrap>
        <Text as="h2" size="heading">Substitute Items</Text>
        <Inline gap={4} align="center">
          {mapped.length > 1 ? <Button emphasis="secondary" icon="list-view" onClick={onReorder}>Reorder</Button> : null}
          <Button emphasis="secondary" icon="preference" onClick={onRule}>Substitution Rule</Button>
          <Button onClick={onMap}>Map Substitute Items</Button>
        </Inline>
      </Inline>
      <Table<Item>
        caption={`Substitute items for ${item.name}`}
        placement="card"
        columns={columns}
        rows={mapped}
        rowKey={(r) => r.id}
        empty={<Text tone="secondary" className="p-20 text-center">No substitute items mapped yet</Text>}
      />
      {rule ? (
        <Stack gap={4}>
          <Text as="h2" size="heading">Substitution Rule</Text>
          <Surface tone="default" pad={0} radius="md" border="default">
            <Stack gap={0}>
              {rule.branches.map((b, i) => (
                <Inline key={b.id} gap={6} align="center" className="px-8 py-6">
                  <StatusBadge status="success" emphasis="solid">{`Rule ${i + 1}`}</StatusBadge>
                  <Text className="flex-1 min-w-0">{b.conditions.map(describe).join(' and ')}</Text>
                  <Text tone="secondary">→ {items.find((x) => x.id === b.substituteId)?.name}</Text>
                </Inline>
              ))}
            </Stack>
          </Surface>
        </Stack>
      ) : null}
    </Stack>
  );
}
