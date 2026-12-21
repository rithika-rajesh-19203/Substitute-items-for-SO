/**
 * Items, their stock, and which items stand in for which.
 *
 * Application data. `Substitutes` is the mapping this prototype is about: an
 * ordered list of item ids per item. The order IS the priority — the first is
 * the one a sales order offers first.
 */

import { generateItems } from './catalogue';

/**
 * Three kinds of item, and only the first is stock.
 *
 * - `inventory`      — goods whose stock is counted, optionally tracked by batch,
 *                      bin and/or serial number.
 * - `non-inventory`  — goods that are sold but not counted.
 * - `service`        — nothing physical.
 *
 * An item can only stand in for one of its own kind: there is no shelf to
 * shortfall on a service, and a counted item cannot be replaced by something
 * that is never counted.
 */
export type ItemKind = 'inventory' | 'non-inventory' | 'service';
export type Tracking = 'batch' | 'bin' | 'serial';

export interface Item {
  id: string;
  name: string;
  sku: string;
  /** Selling rate. 0 renders as a dash. */
  rate: number;
  purchaseRate: number;
  onHand: number;
  committed: number;
  toBeReceived: number;
  toBeBilled: number;
  unit: string;
  type: ItemKind;
  /** Inventory items only. */
  tracking: Tracking[];
}

const item = (
  id: string, name: string, sku: string, rate: number, purchaseRate: number, onHand: number,
  extra: Partial<Item> = {},
): Item => ({
  id, name, sku, rate, purchaseRate, onHand, committed: 0, toBeReceived: 0, toBeBilled: 0,
  unit: 'pcs', type: 'inventory', tracking: [], ...extra,
});
const goods = (id: string, name: string, sku: string, rate: number, purchaseRate: number): Item =>
  item(id, name, sku, rate, purchaseRate, 0, { type: 'non-inventory' });
const service = (id: string, name: string, sku: string, rate: number): Item =>
  item(id, name, sku, rate, 0, 0, { type: 'service', unit: 'hr' });

/**
 * The items the prototype's story runs through, written by hand: an item with
 * no stock to sell, and the ones the sample orders already contain.
 */
const CURATED: Item[] = [
  item('water-can', 'Packaged Drinking Water Can 20 L', 'WC-20L', 0, 100, 0, { tracking: ['batch'], toBeReceived: 20, toBeBilled: 20 }),
  item('office-chair', 'Ergonomic Mesh Office Chair', 'CHR-0101', 6500, 4200, 15, { tracking: ['bin'] }),
  item('wireless-mouse', 'Wireless Optical Mouse', 'MSE-0101', 799, 480, 40, { tracking: ['serial'] }),
  item('steel-flask', 'Stainless Steel Vacuum Flask 750 ml', 'FLK-0101', 850, 510, 8, { committed: 2 }),
  goods('carry-bag', 'Printed Paper Carry Bag, Medium', 'PKB-0101', 15, 8),
  service('installation', 'Installation and Commissioning, Standard', 'INSV-0101', 1500),
];

/** The catalogue: the curated items first, then two thousand generated ones, A to Z. */
const taken = new Set(CURATED.map((i) => i.name));
export const ITEMS: Item[] = [...CURATED, ...generateItems(2000 - CURATED.length, taken)];

export const itemByName = (items: Item[], name: string) => items.find((i) => i.name === name);
export const available = (i: Item) => (i.type === 'inventory' ? i.onHand - i.committed : 0);

export const KIND_LABEL: Record<ItemKind, string> = {
  inventory: 'Inventory',
  'non-inventory': 'Non-inventory',
  service: 'Service',
};
const TRACK_LABEL: Record<Tracking, string> = { batch: 'Batch', bin: 'Bin', serial: 'Serial' };

/** "Inventory · Batch, Bin" — the tag an item wears. */
export const kindTag = (i: Item) =>
  [KIND_LABEL[i.type], i.tracking.length ? i.tracking.map((t) => TRACK_LABEL[t]).join(', ') : null].filter(Boolean).join(' · ');

/** "batch and bin numbers", or null when nothing is tracked. */
export const trackingPhrase = (i: Item) =>
  i.tracking.length ? i.tracking.map((t) => TRACK_LABEL[t].toLowerCase()).join(' and ') : null;

/** An item can only stand in for one of its own kind. */
export const compatible = (parent: Item, other: Item) => parent.type === other.type;

/** Which items an item can be swapped for, in priority order. Empty to begin with. */
export type Substitutes = Record<string, string[]>;

/** Map `picked` onto `id`; with `twoWay`, `id` is also offered for each of them. */
export function mapSubstitutes(subs: Substitutes, id: string, picked: string[], twoWay: boolean): Substitutes {
  const have = subs[id] ?? [];
  const next: Substitutes = { ...subs, [id]: [...have, ...picked.filter((p) => !have.includes(p))] };
  if (twoWay) {
    for (const p of picked) {
      if (!(next[p] ?? []).includes(id)) next[p] = [...(next[p] ?? []), id];
    }
  }
  return next;
}

export const money = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
export const rupees = (n: number) => (n ? money.format(n) : '—');
export const round = (n: number) => Math.round(n * 100) / 100;
export const day = new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const date = (iso: string) => day.format(new Date(iso));
