# Alternate items for sales orders — prototype

A clickable prototype built on the ZF Design Cannon (`src/canon`). Every screen is composed from canon components only (`npm run check` enforces it).

## Run it locally

```bash
npm install      # first time only
npm run dev      # http://localhost:5173
```

`npm run build` makes a static, relative-path build in `dist/` that opens from any folder or a GitHub Pages subpath.

## The flow

It starts where the reference screenshot is: **Items → water can → Substitute Items** (empty).

1. **Map substitutes** — *Map Substitute Items* opens a dialog; tick items (tick order = priority), optionally map `water can` back as a substitute for them (two-way), and save.
2. **New sales order** — `water can` × 10 is prefilled with 0 in stock. A warning banner appears above the item table with **Choose alternate items**.
3. **Choose alternates** — the dialog is pre-filled by priority and available stock; edit the split, apply, and the line is replaced (with **Undo**). Anything the alternates don't cover stays on the original line.
4. **Save and Send** — the order opens on its details page; alternate lines carry an "Alternate for water can" badge, and the alternate's committed stock goes up (check it on the item).

Use the blue strip under the top bar to jump between steps or **Reset**.

## "Not a part of this prototype"

Anything outside the flow (other nav rows, top-bar actions, other record tabs, toolbar actions, …) shows a warning instead of doing nothing. To make a control do so, call `notInFlow('Name')` from `src/app/data/flow.ts`. The notice itself lives in `src/app/screens/Shell.tsx`.

## Where things are

| Path | Holds |
| --- | --- |
| `src/app/data/items.ts` | items, stock, the substitute mapping |
| `src/app/data/orders.ts` | sales orders |
| `src/app/screens/ItemsModule.tsx` | start screen: item record + Substitute Items tab |
| `src/app/screens/MapSubstitutes.tsx` | map dialog |
| `src/app/screens/NewSalesOrder.tsx` | order form, shortfall banners |
| `src/app/screens/AlternateItems.tsx` | choose-alternates dialog |
| `src/app/screens/SalesOrderDetails.tsx` | order read-back |
