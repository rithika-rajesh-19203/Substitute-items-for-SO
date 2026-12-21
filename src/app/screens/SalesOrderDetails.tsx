import { useMemo, useRef, useState } from 'react';
import {
  Avatar, Banner, DescriptionList, DetailsToolbar, Inline, Menu, MiniList, PageHeader,
  SplitView, Stack, StatusBadge, Surface, Table, Tabs, Text,
} from '@canon';
import type { DetailsToolbarGroup, MenuEntry, MiniListItem, StatusBadgeStatus, TableColumn } from '@canon';
import { date, money } from '../data/items';
import { lineTotal, orderTotal } from '../data/orders';
import type { OrderLine, SalesOrder } from '../data/orders';
import { notInFlow } from '../data/flow';

/**
 * SALES → SALES ORDERS → one order. The split view, composed as every detail
 * view in the canon is: mini list, header, toolbar, then the record.
 *
 * What is specific to this flow is the Items table: a line that came from an
 * alternate item says which item it stands in for, and a banner above says how
 * many lines did.
 */

const STATUS_TONE: Record<SalesOrder['status'], StatusBadgeStatus> = {
  Draft: 'draft',
  Confirmed: 'approved',
};

const toolbar: DetailsToolbarGroup[] = [
  {
    id: 'document', label: 'Document actions',
    items: [
      { id: 'edit', label: 'Edit', icon: 'edit', onSelect: () => notInFlow('Edit') },
      { id: 'send', label: 'Send Email', icon: 'share', onSelect: () => notInFlow('Send Email') },
      { id: 'pdf', label: 'PDF/Print', icon: 'documents', menu: true, onSelect: () => notInFlow('PDF/Print') },
      { id: 'invoice', label: 'Convert to Invoice', icon: 'documents', onSelect: () => notInFlow('Convert to Invoice') },
    ],
  },
];

const MORE: MenuEntry[] = [
  { id: 'clone', label: 'Clone', icon: 'clone', onSelect: () => notInFlow('Clone') },
  { id: 'delete', label: 'Delete', icon: 'delete', tone: 'danger', onSelect: () => notInFlow('Delete') },
];

export interface SalesOrderDetailsProps {
  orders: SalesOrder[];
  orderId: string;
  onSelect: (id: string) => void;
  onCreate: () => void;
  notice?: string | null;
  onNotice: (message: string | null) => void;
}

export function SalesOrderDetails({ orders, orderId, onSelect, onCreate, notice, onNotice }: SalesOrderDetailsProps) {
  const items: MiniListItem[] = useMemo(() => orders.map((o) => ({
    id: o.id,
    name: o.customer,
    amount: money.format(orderTotal(o)),
    meta: [o.number, date(o.date)],
    status: o.status.toUpperCase(),
    statusVariant: STATUS_TONE[o.status],
  })), [orders]);

  const order = orders.find((o) => o.id === orderId) ?? orders[0];

  return (
    <SplitView
      list={(
        <MiniList
          label="Sales Orders"
          items={items}
          activeId={order.id}
          onActivate={onSelect}
          views={[{ id: 'all', label: 'All Sales Orders' }]}
          viewId="all"
          onViewChange={() => notInFlow('Other sales order views')}
          onCreate={onCreate}
        />
      )}
    >
      <OrderRecord key={order.id} order={order} notice={order.id === orders[0].id ? notice : null} onNotice={onNotice} />
    </SplitView>
  );
}

type Line = OrderLine & { id: string; n: number };

function OrderRecord({ order, notice, onNotice }: { order: SalesOrder; notice?: string | null; onNotice: (m: string | null) => void }) {
  const moreRef = useRef<HTMLButtonElement>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const lines: Line[] = order.lines.map((l, i) => ({ ...l, id: String(i), n: i + 1 }));
  const alternates = lines.filter((l) => l.substituteFor);

  const columns: TableColumn<Line>[] = [
    { id: 'n', header: '#', cell: (r) => r.n },
    {
      id: 'item', header: 'Item & Description',
      cell: (r) => (
        <Inline gap={4} align="center" wrap>
          <Text as="span">{r.item}</Text>
          {r.substituteFor ? <StatusBadge status="in-progress">Alternate for {r.substituteFor}</StatusBadge> : null}
          {r.viaRule ? <StatusBadge status="success">{r.viaRule.split(':')[0]}</StatusBadge> : null}
        </Inline>
      ),
    },
    { id: 'qty', header: 'Qty', align: 'end', cell: (r) => r.qty },
    { id: 'rate', header: 'Rate', align: 'end', cell: (r) => money.format(r.rate) },
    { id: 'amount', header: 'Amount', align: 'end', cell: (r) => money.format(lineTotal(r)) },
  ];

  return (
    <>
      <PageHeader type="detail" title={order.number} parent={{ label: 'Location: Head Office', href: '#' }} onBack={() => notInFlow('Closing the order')} />
      <DetailsToolbar
        groups={toolbar}
        overflow={{ ref: moreRef, expanded: moreOpen, onSelect: () => setMoreOpen((o) => !o) }}
      />
      <Menu
        anchor={moreRef.current}
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        label="More actions for this sales order"
        align="start"
        emphasis="strong"
        entries={MORE}
      />

      <Surface tone="canvas" pad={0} radius="none" className="flex-1 min-h-0 overflow-y-auto">
        <Stack gap={8} className="p-10">
          {notice ? <Banner tone="success" onDismiss={() => onNotice(null)}>{notice}</Banner> : null}
          {alternates.length ? (
            <Banner tone="info">
              {alternates.length === 1 ? '1 line on this order is' : `${alternates.length} lines on this order are`} an
              alternate item, sold because {[...new Set(alternates.map((a) => a.substituteFor))].join(', ')} did not have enough stock.{alternates.some((a) => a.viaRule) ? ` Chosen by ${[...new Set(alternates.filter((a) => a.viaRule).map((a) => a.viaRule))].join('; ')}.` : ''}
            </Banner>
          ) : null}

          <Surface pad={0} radius="card" border="default" className="overflow-hidden">
            <Tabs
              items={[{ id: 'details', label: 'Sales Order Details' }]}
              value="details"
              onChange={() => {}}
              label="Sales order views"
            >
              <Stack gap={16} className="p-15">
                <Stack gap={4}>
                  <Inline gap={5} align="center" wrap>
                    <Text as="h2" size="title">{order.number}</Text>
                    <StatusBadge status={STATUS_TONE[order.status]} emphasis="solid">{order.status}</StatusBadge>
                  </Inline>
                  <Text tone="secondary">
                    Total : <Text as="span" weight="semibold" className="tabular-nums">{money.format(orderTotal(order))}</Text>
                  </Text>
                </Stack>

                <Inline gap={16} align="start" wrap>
                  <DescriptionList className="flex-1 min-w-0" items={[
                    {
                      label: 'Customer',
                      value: (
                        <Inline gap={4} align="center">
                          <Avatar name={order.customer} size="sm" />
                          <Text as="span" weight="medium">{order.customer}</Text>
                        </Inline>
                      ),
                    },
                    { label: 'Sales Order#', value: order.number },
                    { label: 'Order Date', value: date(order.date) },
                  ]} />
                  <DescriptionList className="flex-1 min-w-0" items={[
                    { label: 'Reference#', value: order.reference || '—' },
                    { label: 'Expected Shipment', value: order.shipmentDate ? date(order.shipmentDate) : '—' },
                    { label: 'Status', value: order.status },
                  ]} />
                </Inline>

                <Stack gap={8}>
                  <Text as="h3" size="heading">Items</Text>
                  <Table<Line>
                    caption={`Items on ${order.number}`}
                    placement="card"
                    columns={columns}
                    rows={lines}
                    rowKey={(r) => r.id}
                  />
                  <Inline gap={8} justify="between" className="ms-auto w-1/3 min-w-pt-totals-min">
                    <Text weight="semibold">Total</Text>
                    <Text weight="semibold" className="tabular-nums">{money.format(orderTotal(order))}</Text>
                  </Inline>
                </Stack>
              </Stack>
            </Tabs>
          </Surface>
        </Stack>
      </Surface>
    </>
  );
}
