import { useEffect, useState } from 'react';
import { ITEMS, mapSubstitutes } from './data/items';
import type { Item, Substitutes } from './data/items';
import { SALES_ORDERS } from './data/orders';
import type { SalesOrder } from './data/orders';
import { setOnCreate } from './data/books';
import { notInFlow } from './data/flow';
import { Shell } from './screens/Shell';
import { ItemsList, ItemsModule } from './screens/ItemsModule';
import { NewSalesOrder } from './screens/NewSalesOrder';
import type { PriceAllocation, SubstituteRule } from './data/rules';
import { Settings } from './screens/Settings';
import type { ApplyMode } from './screens/Settings';
import { SalesOrderDetails } from './screens/SalesOrderDetails';

/**
 * Application root. The prototype starts on the Items module with `Packaged Drinking Water Can 20 L`
 * open on its empty Substitute Items tab, and follows one flow:
 *
 *   1. Map substitute items to `Packaged Drinking Water Can 20 L`.
 *   2. Create a sales order for more `Packaged Drinking Water Can 20 L` than is in stock.
 *   3. Swap the shortfall for alternates, save, and read the order back.
 *
 * Everything the flow reads and changes — item stock, the mapping, the orders —
 * is state here, so a step can be reached from any other and still agree.
 */

type Page = 'list' | 'items' | 'new-order' | 'orders';

const SHOW_FIRST = 'water-can';

export function App() {
  const [page, setPage] = useState<Page>('list');
  const [items, setItems] = useState<Item[]>(ITEMS);
  const [subs, setSubs] = useState<Substitutes>({});
  const [activeItem, setActiveItem] = useState(SHOW_FIRST);
  const [mapping, setMapping] = useState(false);
  const [itemNotice, setItemNotice] = useState<string | null>(null);
  const [orders, setOrders] = useState<SalesOrder[]>(SALES_ORDERS);
  const [orderId, setOrderId] = useState(SALES_ORDERS[0].id);
  const [orderNotice, setOrderNotice] = useState<string | null>(null);
  const [rules, setRules] = useState<SubstituteRule[]>([]);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [applyMode, setApplyMode] = useState<ApplyMode>('automatic');
  const [priceAllocation, setPriceAllocation] = useState<PriceAllocation>('substitute');

  //  The nav's `+` is registered once; see data/books.tsx for why it is a
  //  dispatcher. In an effect — registering is a side effect.
  useEffect(() => {
    setOnCreate((kind) => (kind === 'sales order' ? setPage('new-order') : notInFlow(`New ${kind}`)));
  }, []);

  const reset = () => {
    setItems(ITEMS); setSubs({}); setActiveItem(SHOW_FIRST); setMapping(false); setItemNotice(null);
    setOrders(SALES_ORDERS); setOrderId(SALES_ORDERS[0].id); setOrderNotice(null); setPage('list');
    setSettingsOpen(false); setApplyMode('automatic'); setPriceAllocation('substitute'); setRules([]);
  };

  const nextNumber = `SO-${String(73 + orders.length - SALES_ORDERS.length).padStart(5, '0')}`;

  //  A confirmed order commits its stock; a draft does not.
  const save = (o: SalesOrder) => {
    if (o.status === 'Confirmed') {
      setItems((all) => all.map((i) => {
        const taken = o.lines.filter((l) => l.item === i.name).reduce((s, l) => s + l.qty, 0);
        return taken ? { ...i, committed: i.committed + taken } : i;
      }));
    }
    setOrders((all) => [o, ...all]);
    setOrderId(o.id);
    setOrderNotice(`Sales order ${o.number} ${o.status === 'Confirmed' ? 'confirmed' : 'saved as a draft'}.`);
    setPage('orders');
  };

  const steps = [
    { id: 'map', label: '1 · Items list', active: page === 'list' || page === 'items', onSelect: () => { setPage('list'); } },
    { id: 'order', label: '2 · New sales order', active: page === 'new-order', onSelect: () => setPage('new-order') },
    { id: 'read', label: '3 · Order details', active: page === 'orders', onSelect: () => { setOrderNotice(null); setPage('orders'); } },
  ];

  const nav = (id: string) => {
    if (id === 'items' || id === 'all-items') setPage('list');
    else setPage('orders');
  };

  return (
    <Shell
      currentId={page === 'list' || page === 'items' ? 'all-items' : 'sales-orders'}
      onNavigate={nav}
      steps={steps}
      onReset={reset}
      onSettings={() => setSettingsOpen(true)}
    >
      {page === 'list' ? (
        <ItemsList items={items} onOpen={(id) => { setActiveItem(id); setItemNotice(null); setPage('items'); }} />
      ) : page === 'items' ? (
        <ItemsModule
          items={items}
          subs={subs}
          activeId={activeItem}
          onActivate={(id) => { setActiveItem(id); setItemNotice(null); }}
          onMap={(id, picked) => setSubs((s) => mapSubstitutes(s, id, picked, false))}
          rules={rules}
          onRulesChange={setRules}
          onReorder={(id, ids) => setSubs((s) => ({ ...s, [id]: ids }))}
          onClose={() => setPage('list')}
          onCreateOrder={() => setPage('new-order')}
          mapping={mapping}
          onMappingChange={setMapping}
          notice={itemNotice}
          onNotice={setItemNotice}
        />
      ) : page === 'new-order' ? (
        <NewSalesOrder
          key={orders.length}
          items={items}
          subs={subs}
          autoApply={applyMode === 'automatic'}
          rules={rules}
          priceAllocation={priceAllocation}
          nextNumber={nextNumber}
          onCancel={() => setPage('orders')}
          onSave={save}
        />
      ) : (
        <SalesOrderDetails
          orders={orders}
          orderId={orderId}
          onSelect={(id) => { setOrderId(id); setOrderNotice(null); }}
          onCreate={() => setPage('new-order')}
          notice={orderNotice}
          onNotice={setOrderNotice}
        />
      )}
      {settingsOpen && (
        <Settings applyMode={applyMode} onApplyModeChange={setApplyMode} priceAllocation={priceAllocation} onPriceAllocationChange={setPriceAllocation} onClose={() => setSettingsOpen(false)} />
      )}
    </Shell>
  );
}
