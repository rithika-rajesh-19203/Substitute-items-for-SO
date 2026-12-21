/**
 * Sales orders. A line that came from an alternate item remembers which item it
 * stands in for, so the details page can say so.
 */
export interface OrderLine {
  item: string;
  qty: number;
  rate: number;
  /** The item this line replaces, when it is an alternate. */
  substituteFor?: string;
  /** The substitution rule that chose this alternate, when one did. */
  viaRule?: string;
}

export interface SalesOrder {
  id: string;
  number: string;
  customer: string;
  date: string;   // ISO
  shipmentDate?: string;
  status: 'Draft' | 'Confirmed';
  reference?: string;
  lines: OrderLine[];
}

export const lineTotal = (l: OrderLine) => Math.round(l.qty * l.rate * 100) / 100;
export const orderTotal = (o: SalesOrder) => o.lines.reduce((s, l) => s + lineTotal(l), 0);

export const SALES_ORDERS: SalesOrder[] = [
  {
    id: 'so-72', number: 'SO-00072', customer: 'Meridian Textiles', date: '2026-12-08', status: 'Confirmed',
    reference: 'PO-4410',
    lines: [{ item: 'Ergonomic Mesh Office Chair', qty: 2, rate: 6500 }, { item: 'Installation and Commissioning, Standard', qty: 2, rate: 1500 }],
  },
  {
    id: 'so-71', number: 'SO-00071', customer: 'Mr. John', date: '2026-12-05', status: 'Draft',
    lines: [{ item: 'Wireless Optical Mouse', qty: 5, rate: 799 }],
  },
  {
    id: 'so-70', number: 'SO-00070', customer: 'Mr. Jeh Faran', date: '2026-12-01', status: 'Confirmed',
    lines: [{ item: 'Stainless Steel Vacuum Flask 750 ml', qty: 3, rate: 350 }, { item: 'Printed Paper Carry Bag, Medium', qty: 20, rate: 15 }],
  },
];
