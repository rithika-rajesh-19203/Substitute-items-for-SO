import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AppShell, Banner, Nav, Stack, Text, TopBar } from '@canon';
import type { TopBarAction } from '@canon';
import { BOOKS_MARK, HISTORY_MARK, IN_FLOW, LABELS, NAV_ITEMS } from '../data/books';
import { dismissNotice, notInFlow, useNotice } from '../data/flow';

/**
 * THE CHROME EVERY SCREEN SITS IN: the canon's `AppShell` with the ERP rail and
 * bar, the prototype's own strip above it, and the "not part of this
 * prototype" notice.
 *
 * Every control here that the flow does not cover answers with `notInFlow`
 * rather than nothing.
 */

const barActions = (onSettings: () => void): TopBarAction[] => [
  { id: 'new', label: 'Create new', icon: 'plus', filled: true, onSelect: () => notInFlow('Create new') },
  { id: 'notifications', label: 'Notifications', icon: 'bell', onSelect: () => notInFlow('Notifications') },
  { id: 'settings', label: 'Settings', icon: 'settings', onSelect: onSettings },
];

export interface ShellProps {
  currentId: string;
  onNavigate: (id: string) => void;
  /** The prototype's own steps, so a reviewer can jump to any point in the flow. */
  steps: { id: string; label: string; onSelect: () => void; active: boolean }[];
  onReset: () => void;
  onSettings: () => void;
  children: ReactNode;
}

export function Shell({ currentId, onNavigate, onSettings, children }: ShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');

  return (
    <AppShell
      nav={(
        <Nav
          items={NAV_ITEMS}
          currentId={currentId}
          onNavigate={(id) => (IN_FLOW.has(id) ? onNavigate(id) : notInFlow(LABELS[id] ?? 'This page'))}
          collapsed={collapsed}
          onCollapsedChange={setCollapsed}
          product={{ name: 'ERP', mark: BOOKS_MARK }}
        />
      )}
      topBar={(
        <Stack gap={0} className="flex-none">
          <TopBar
            leading={[{ id: 'recent', label: 'Recent activity', icon: HISTORY_MARK, onSelect: () => notInFlow('Recent activity') }]}
            search={{
              scope: LABELS[currentId] ?? 'Items',
              value: query,
              onValueChange: setQuery,
              onSubmit: () => notInFlow('Search'),
              onScopeOpen: () => notInFlow('Search scope'),
            }}
            org={{ name: 'ERP - India Org', onOpen: () => notInFlow('Organisation switcher') }}
            actions={barActions(onSettings)}
            account={{ name: 'Rithika', initials: 'R', onOpen: () => notInFlow('Account') }}
            apps={{ onOpen: () => notInFlow('Apps') }}
          />
        </Stack>
      )}
    >
      {children}
      <FlowNotice />
    </AppShell>
  );
}

/** A warning that appears for a few seconds, over everything, and gets out of the way. */
function FlowNotice() {
  const n = useNotice();
  useEffect(() => {
    if (!n.open) return undefined;
    const t = window.setTimeout(dismissNotice, 4000);
    return () => window.clearTimeout(t);
  }, [n.id, n.open]);

  if (!n.open) return null;
  return (
    <Stack align="center" className="pointer-events-none fixed inset-x-0 top-0 z-100 p-20">
      <Banner tone="warning" onDismiss={dismissNotice} className="pointer-events-auto">
        <Text as="span" tone="inherit" weight="semibold">Not a part of this prototype.</Text>{' '}
        <Text as="span" tone="inherit">{n.what} isn't covered by this flow.</Text>
      </Banner>
    </Stack>
  );
}
