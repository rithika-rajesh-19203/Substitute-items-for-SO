import { useEffect, useState } from 'react';
import {
  Avatar, Banner, Button, CreatePage, FormRow, FormSection, InputField,
  PageHeader, ProductTable, Select, Stack, Text, Textarea,
} from '@canon';
import type { InputFormat, ProductColumn, ProductRow } from '@canon';
import { available, itemByName, money, round } from '../data/items';
import type { Item, Substitutes } from '../data/items';
import type { OrderLine, SalesOrder } from '../data/orders';
import { CHANNELS, CUSTOMERS, LOCATIONS, matchRule } from '../data/rules';
import type { PriceAllocation, SubstituteRule } from '../data/rules';
import { notInFlow } from '../data/flow';
import { SubstituteItems } from './SubstituteItems';
import type { Allocation, ShortageMode } from './SubstituteItems';

/**
 * SALES → SALES ORDERS → NEW.
 *
 * `ProductTable`'s host, so `reserveEndLane` — 20 / 30, not 20 / 20.
 *
 * A line's `⋯` carries Substitute Items, which swaps the line for its mapped
 * substitutes.
 */
export interface NewSalesOrderProps {
  items: Item[];
  subs: Substitutes;
  /** Settings → Substitute Items → Preferences. */
  autoApply: boolean;
  rules: SubstituteRule[];
  /** Whose price a substitute line takes. */
  priceAllocation: PriceAllocation;
  nextNumber: string;
  onCancel: () => void;
  onSave: (order: SalesOrder) => void;
}

const opt = (xs: string[]) => xs.map((c) => ({ value: c, label: c }));
const CUSTOMER_OPTIONS = opt(CUSTOMERS);
const PAYMENT_TERMS = ['Due on Receipt', 'Net 15', 'Net 30'].map((c) => ({ value: c, label: c }));

const num = (v: string | undefined) => {
  const n = Number.parseFloat(v ?? '');
  return Number.isFinite(n) ? n : 0;
};

/** `DD/MM/YYYY` → ISO, or `fallback` when the field is empty or not a date. */
function iso(v: string | undefined, fallback = '') {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec((v ?? '').trim());
  return m ? `${m[3]}-${m[2]}-${m[1]}` : fallback;
}

/** One replacement already made, with what it takes to take it back. */
interface Swap {
  id: string;
  from: string;
  summary: string;
  originalRow: ProductRow;
  originalQty: string;
  index: number;
  altRowIds: string[];
  /** Set when a substitution rule made this swap on its own. */
  rule?: string;
}

export function NewSalesOrder({ items, subs, autoApply, rules, priceAllocation, nextNumber, onCancel, onSave }: NewSalesOrderProps) {
  const [values, setValues] = useState<Record<string, string>>({
    number: nextNumber, date: '14/12/2026', terms: 'Net 15', customer: 'Mr. Jeh Faran',
    location: LOCATIONS[0], channel: CHANNELS[0],
  });
  //  Starts on the case the prototype is about: ten of an item with none in stock.
  const [rows, setRows] = useState<ProductRow[]>([
    { id: 'r1', kind: 'item', values: { item: 'Packaged Drinking Water Can 20 L', qty: '10', rate: '60' } },
  ]);
  //  Set from the Substitute Items dialog; also governs automatic substitution on save.
  const [shortageMode, setShortageMode] = useState<ShortageMode>('full');
  const [swaps, setSwaps] = useState<Swap[]>([]);
  const [substituting, setSubstituting] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const set = (k: string) => (v: string) => setValues((s) => ({ ...s, [k]: v }));
  const lineRows = rows.filter((r) => r.kind === 'item');
  const subTotal = lineRows.reduce((s, r) => s + num(r.values?.qty) * num(r.values?.rate), 0);
  const total = round(subTotal);

  /** Which item each alternate line stands in for. */
  const origin = new Map(swaps.flatMap((s) => s.altRowIds.map((id) => [id, s.from] as const)));
  const viaRule = new Map(swaps.flatMap((s) => (s.rule ? s.altRowIds.map((id) => [id, s.rule!] as const) : [])));

  const changeRows = (next: ProductRow[]) => setRows(next.map((r) => {
    const it = itemByName(items, r.values?.item ?? '');
    return it && !r.values?.rate && it.rate ? { ...r, values: { ...r.values, rate: String(it.rate) } } : r;
  }));

  const apply = (rowId: string, allocation: Allocation[]) => {
    const at = rows.findIndex((r) => r.id === rowId);
    const original = rows[at];
    const from = original.values?.item ?? '';
    const keptId = itemByName(items, from)?.id;
    allocation = allocation.filter((a) => a.itemId !== keptId);
    const used = allocation.reduce((s, a) => s + a.qty, 0);
    const keep = round(num(original.values?.qty) - used);
    const stamp = Date.now();
    const alt: ProductRow[] = allocation.map((a, i) => {
      const it = items.find((x) => x.id === a.itemId)!;
      return { id: `alt-${stamp}-${i}`, kind: 'item', note: `Substituted Item: ${from}`, values: { item: it.name, qty: String(a.qty), rate: a.rate !== undefined ? String(a.rate) : it.rate ? String(it.rate) : '' } };
    });
    const head: ProductRow[] = keep > 0 ? [{ ...original, values: { ...original.values, qty: String(keep) } }] : [];
    setRows([...rows.slice(0, at), ...head, ...alt, ...rows.slice(at + 1)]);
    setSwaps((s) => [...s, {
      id: `swap-${stamp}`,
      from,
      summary: allocation.map((a) => `${a.qty} × ${items.find((x) => x.id === a.itemId)!.name}`).join(', '),
      originalRow: original,
      originalQty: original.values?.qty ?? '',
      index: at,
      altRowIds: alt.map((r) => r.id),
    }]);
  };

  //  RULES APPLY AS SOON AS THEIR CRITERIA ARE MET. When substitutes are set to
  //  apply automatically, picking a customer, location or sales channel that a
  //  substitution rule names swaps the matching line on the spot — the same
  //  "Substituted Item" band as the dialog makes. Changing the criteria takes the
  //  earlier automatic swaps back first, so the rows always reflect the form.
  const plainSig = rows.filter((r) => r.kind === 'item' && !swaps.some((w) => w.altRowIds.includes(r.id))).map((r) => `${r.id}|${r.values?.item ?? ''}|${r.values?.qty ?? ''}`).join(',');
  useEffect(() => {
    let next = rows;
    const kept: Swap[] = [];
    //  1. Take back earlier automatic swaps (carrying any quantity the user changed).
    for (const w of swaps) {
      if (!w.rule) { kept.push(w); continue; }
      const alts = next.filter((r) => w.altRowIds.includes(r.id));
      const qty = alts.reduce((t, r) => t + num(r.values?.qty), 0);
      const first = next.findIndex((r) => w.altRowIds.includes(r.id));
      if (first < 0) continue;
      const rest = next.filter((r) => !w.altRowIds.includes(r.id));
      const head = rest.findIndex((r) => r.id === w.originalRow.id);
      if (head >= 0) {
        next = rest.map((r, i) => (i === head ? { ...r, values: { ...r.values, qty: String(round(num(r.values?.qty) + qty)) } } : r));
      } else {
        const back = { ...w.originalRow, values: { ...w.originalRow.values, qty: String(qty) } };
        next = [...rest.slice(0, first), back, ...rest.slice(first)];
      }
    }
    //  2. Apply the rules that match this order.
    if (autoApply && rules.length) {
      for (const row of [...next]) {
        const name = row.values?.item ?? '';
        const it = itemByName(items, name);
        const qty = (row.values?.qty ?? '').trim() === '' ? 1 : num(row.values?.qty); // a blank quantity shows as 1
        if (row.kind !== 'item' || !it || it.type !== 'inventory' || qty <= 0) continue;
        const short = qty > available(it);
        if (short && shortageMode === 'wait') continue;
        const have = Math.max(0, available(it));
        const split = short && shortageMode === 'partial' && have > 0;
        const need = split ? round(qty - have) : qty;
        const hit = matchRule(rules, it, ctx(), need, items);
        if (!hit) continue;
        const at = next.findIndex((r) => r.id === row.id);
        const stamp = `${Date.now()}-${row.id}`;
        const alt: ProductRow = {
          id: `alt-${stamp}`, kind: 'item', note: `Substituted Item: ${name}`,
          values: { item: hit.sub.name, qty: String(need), rate: priceAllocation === 'original' || !hit.sub.rate ? row.values?.rate ?? '' : String(hit.sub.rate) },
        };
        const head: ProductRow[] = split ? [{ ...row, values: { ...row.values, qty: String(have) } }] : [];
        next = [...next.slice(0, at), ...head, alt, ...next.slice(at + 1)];
        kept.push({ id: `swap-${stamp}`, from: name, summary: `${need} × ${hit.sub.name}`, originalRow: row, originalQty: row.values?.qty ?? '', index: at, altRowIds: [alt.id], rule: hit.label });
      }
    }
    if (next !== rows) { setRows(next); setSwaps(kept); }
    else if (kept.length !== swaps.length) setSwaps(kept);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [values.customer, values.location, values.channel, autoApply, rules, priceAllocation, shortageMode, plainSig]);

  const errors: Record<string, string> = {};
  if (submitted) {
    if (!(values.customer ?? '').trim()) errors.customer = 'Customer Name is required';
    if (!lineRows.some((r) => r.values?.item && num(r.values?.qty) > 0)) errors.items = 'Add at least one item with a quantity';
  }
  const count = Object.keys(errors).length;

  const ctx = () => ({ customer: values.customer ?? '', location: values.location ?? '', channel: values.channel ?? '' });
  const save = (send: boolean) => {
    setSubmitted(true);
    if (!(values.customer ?? '').trim() || !lineRows.some((r) => r.values?.item && num(r.values?.qty) > 0)) return;
    const lines: OrderLine[] = lineRows
      .filter((r) => r.values?.item && num(r.values?.qty) > 0)
      .flatMap((r): OrderLine[] => {
        const line: OrderLine = {
          item: r.values!.item, qty: num(r.values?.qty), rate: num(r.values?.rate), substituteFor: origin.get(r.id), viaRule: viaRule.get(r.id),
        };
        //  AUTOMATIC SUBSTITUTION. A line the shelf cannot cover is checked
        //  against its substitutes in priority order, and the first with enough
        //  stock for the WHOLE line takes it — no dialog, no choice. If none can
        //  cover it, the line is left as ordered rather than split.
        const it = itemByName(items, line.item);
        if (!autoApply || shortageMode === 'wait' || !it || it.type !== 'inventory' || line.qty <= available(it)) return [line];
        //  The preference decides what the original keeps: its available
        //  quantity (partial), or nothing (full).
        const have = Math.max(0, available(it));
        const split = shortageMode === 'partial' && have > 0;
        const need = split ? round(line.qty - have) : line.qty;
        //  Rules first: the first one whose conditions match this order and whose
        //  substitute can cover what is needed. Otherwise the item's priority order.
        const ruled = matchRule(rules, it, ctx(), need, items);
        const pick = ruled?.sub ?? (subs[it.id] ?? [])
          .map((id) => items.find((i) => i.id === id))
          .find((alt): alt is Item => Boolean(alt) && alt!.type === 'inventory' && available(alt!) >= need);
        if (!pick) return [line];
        const sub: OrderLine = { ...line, item: pick.name, qty: need, rate: priceAllocation === 'original' ? line.rate : pick.rate || line.rate, substituteFor: line.substituteFor ?? it.name, viaRule: ruled?.label };
        return split ? [{ ...line, qty: have }, sub] : [sub];
      });
    onSave({
      id: `so-${Date.now()}`,
      number: values.number || nextNumber,
      customer: values.customer,
      date: iso(values.date, new Date().toISOString().slice(0, 10)),
      shipmentDate: iso(values.shipment) || undefined,
      reference: values.reference,
      status: send ? 'Confirmed' : 'Draft',
      lines,
    });
  };

  type Slot = { id: string; required: boolean; error: boolean; describedBy: string | undefined };
  const text = (key: string, placeholder: string, format?: InputFormat) =>
    ({ id, required, error, describedBy }: Slot) => (
      <InputField
        id={id} value={values[key] ?? ''} onChange={(e) => set(key)(e.target.value)}
        placeholder={placeholder} required={required} aria-required={required || undefined}
        error={error} aria-describedby={describedBy} format={format}
      />
    );
  const select = (key: string, options: { value: string; label: string }[], placeholder: string) =>
    ({ id, required, error, describedBy }: Slot) => (
      <Select
        id={id} options={options} value={values[key] ?? ''} onChange={set(key)}
        placeholder={placeholder} required={required} error={error} ariaDescribedBy={describedBy}
      />
    );

  const columns: ProductColumn[] = [
    {
      id: 'item', label: 'Item Details', kind: 'select', itemMenu: true, width: 320, min: 180, placeholder: 'Type or click to select an item',
      options: items.filter((i) => i.rate > 0 || i.id === 'water-can').map((i) => ({ value: i.name, label: i.name, media: <Avatar name={i.name} size="sm" /> })),
    },
    { id: 'avail', label: 'Available', kind: 'read-only', width: 110, min: 90, resizable: false },
    { id: 'qty', label: 'Quantity', kind: 'input', width: 110, min: 80, format: 'numeric', placeholder: '1' },
    { id: 'rate', label: 'Rate', kind: 'input', width: 130, min: 90, format: 'decimal', placeholder: '0.00' },
    { id: 'amount', label: 'Amount', kind: 'read-only', width: 140, min: 100, flex: true, resizable: false },
  ];
  //  Derived, never stored: a stored one is a second copy that can disagree.
  const shown = rows.map((r) => {
    if (r.kind !== 'item') return r;
    const it = itemByName(items, r.values?.item ?? '');
    return {
      ...r,
      values: {
        ...r.values,
        avail: it?.type === 'inventory' ? String(Math.max(0, available(it))) : '—',
        amount: money.format(num(r.values?.qty) * num(r.values?.rate)),
      },
    };
  });

  const subRow = rows.find((r) => r.id === substituting);
  const subItem = subRow ? itemByName(items, subRow.values?.item ?? '') : undefined;

  return (
    <>
      <PageHeader type="create" title="New Sales Order" />

      <CreatePage
        reserveEndLane
        footer={(
          <>
            <Button onClick={() => save(true)}>Save and Send</Button>
            <Button emphasis="secondary" onClick={() => save(false)}>Save as Draft</Button>
            <Button emphasis="secondary" onClick={onCancel}>Cancel</Button>
            <Text weight="semibold" className="ms-auto tabular-nums">Total Amount: {money.format(total)}</Text>
          </>
        )}
      >
        <Stack gap={16}>
          {submitted && count > 0 ? (
            <Banner tone="danger">
              {count === 1 ? `${Object.values(errors)[0]}.` : `${count} fields need attention. They are marked below.`}
            </Banner>
          ) : null}

          <FormSection
            dividerGap="tight"
            trailing={(
              <>
                <FormRow label="Payment Terms" id="terms">{select('terms', PAYMENT_TERMS, 'Select terms')}</FormRow>
                <FormRow label="Reference#" id="reference">{text('reference', 'Optional')}</FormRow>
                <FormRow label="Location" id="location">{select('location', opt(LOCATIONS), 'Select location')}</FormRow>
                <FormRow label="Sales Channel" id="channel">{select('channel', opt(CHANNELS), 'Select channel')}</FormRow>
              </>
            )}
          >
            <FormRow label="Customer Name" required id="customer" error={errors.customer}>
              {select('customer', CUSTOMER_OPTIONS, 'Select or add a customer')}
            </FormRow>
            <FormRow label="Sales Order#" required id="number">{text('number', 'SO-')}</FormRow>
            <FormRow label="Sales Order Date" required id="date">{text('date', 'DD/MM/YYYY', 'date')}</FormRow>
            <FormRow label="Expected Shipment Date" id="shipment">{text('shipment', 'DD/MM/YYYY', 'date')}</FormRow>
          </FormSection>

          <ProductTable
            title="Item Table"
            columns={columns}
            rows={shown}
            onRowsChange={changeRows}
            totals={[
              { id: 'sub', label: 'Sub Total', kind: 'static', amount: money.format(subTotal) },
              { id: 'total', label: 'Total ( ₹ )', kind: 'emphasis', amount: money.format(total) },
            ]}
            rowActions={[
              { id: 'edit-item', label: 'Edit Item', icon: 'edit' },
              { id: 'view-item', label: 'View Item Details' },
              { id: 'substitute', label: 'Substitute Items' },
            ]}
            onRowMenu={(id, action) => {
              if (action === 'substitute') setSubstituting(id);
              else if (action === 'edit-item') notInFlow('Edit Item');
              else if (action === 'view-item') notInFlow('View Item Details');
            }}
            onAddRow={() => setRows((r) => [...r, { id: `i${Date.now()}`, kind: 'item', values: {} }])}
            onAddGroup={() => setRows((r) => [...r, { id: `g${Date.now()}`, kind: 'group', label: 'Item Header' }])}
          />

          <FormSection last>
            <FormRow label="Customer Notes" id="notes">
              {({ id }) => (
                <Textarea id={id} value={values.notes ?? ''} onChange={(e) => set('notes')(e.target.value)}
                  placeholder="Enter any notes to be displayed in your transaction" />
              )}
            </FormRow>
          </FormSection>
        </Stack>
      </CreatePage>

      {subRow && subItem ? (
        <SubstituteItems
          original={subItem}
          mode={shortageMode}
          onModeChange={setShortageMode}
          suggest={(need) => matchRule(rules, subItem, ctx(), need, items)}
          rate={num(subRow.values?.rate)}
          priceAllocation={priceAllocation}
          qty={num(subRow.values?.qty)}
          substitutes={(subs[subItem.id] ?? []).map((id) => items.find((i) => i.id === id)).filter((i): i is Item => Boolean(i))}
          onCancel={() => setSubstituting(null)}
          onReplace={(a) => { apply(subRow.id, a); setSubstituting(null); }}
        />
      ) : subRow ? (
        <SubstituteItems mode={shortageMode} onModeChange={setShortageMode} original={items[0]} rate={0} qty={0} substitutes={[]} onCancel={() => setSubstituting(null)} onReplace={() => undefined} />
      ) : null}

    </>
  );
}
