import { available } from './items';
import type { Item } from './items';

/**
 * SUBSTITUTE RULES — Settings → Substitute Items → Validation Rules.
 *
 * A rule belongs to one item. It holds an ordered list of branches; each branch
 * says "when these conditions hold on the order, prefer this substitute".
 * Conditions inside a branch are ANDed; the first branch that matches AND whose
 * substitute can cover the whole line wins. Only used when the apply mode is
 * Automatic — otherwise the user picks by hand.
 */

/** Settings → Substitute Items → Price allocation: whose rate the substitute line carries. */
export type PriceAllocation = 'substitute' | 'original';

export type Field = 'customer' | 'location' | 'channel';
export type Op = 'is' | 'is not';

export interface Condition { field: Field; op: Op; value: string }
export interface Branch { id: string; conditions: Condition[]; substituteId: string }
export interface SubstituteRule { id: string; name: string; itemId: string; branches: Branch[] }

export const CUSTOMERS = ['Mr. Jeh Faran', 'Mr. John', 'Meridian Textiles', 'Branch 1 (The Retail Store Inc)'];
export const LOCATIONS = ['Chennai Warehouse', 'Bengaluru Warehouse', 'Mumbai Warehouse', 'Delhi Warehouse'];
export const CHANNELS = ['Direct Sales', 'Retail Store', 'Online Store', 'Distributors'];

export const FIELDS: { value: Field; label: string; values: string[] }[] = [
  { value: 'customer', label: 'Customer', values: CUSTOMERS },
  { value: 'location', label: 'Location', values: LOCATIONS },
  { value: 'channel', label: 'Sales Channel', values: CHANNELS },
];
export const OPS: { value: Op; label: string }[] = [{ value: 'is', label: 'is' }, { value: 'is not', label: 'is not' }];

export const fieldLabel = (f: Field) => FIELDS.find((x) => x.value === f)?.label ?? f;
export const describe = (c: Condition) => `${fieldLabel(c.field)} ${c.op} ${c.value}`;

export type OrderContext = Record<Field, string>;

export const branchMatches = (b: Branch, ctx: OrderContext) =>
  b.conditions.every((c) => (c.op === 'is' ? ctx[c.field] === c.value : ctx[c.field] !== c.value));

export interface RuleMatch { sub: Item; label: string }

/** The rule branch that chooses a substitute for this line, or undefined to fall back to the item's priority order. */
export function matchRule(rules: SubstituteRule[], item: Item, ctx: OrderContext, qty: number, items: Item[]): RuleMatch | undefined {
  for (const rule of rules.filter((r) => r.itemId === item.id)) {
    for (const [n, b] of rule.branches.entries()) {
      if (!branchMatches(b, ctx)) continue;
      const sub = items.find((i) => i.id === b.substituteId);
      if (sub && sub.type === 'inventory' && available(sub) >= qty) return { sub, label: `Rule ${n + 1}: ${b.conditions.map(describe).join(' and ')}` };
    }
  }
  return undefined;
}

export const pickByRules = (rules: SubstituteRule[], item: Item, ctx: OrderContext, qty: number, items: Item[]) =>
  matchRule(rules, item, ctx, qty, items)?.sub;
