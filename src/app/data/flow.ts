import { useSyncExternalStore } from 'react';

/**
 * THE "NOT PART OF THIS PROTOTYPE" NOTICE.
 *
 * Anything a reviewer can click that this flow does not cover calls
 * `notInFlow('what they clicked')` instead of doing nothing. A dead control
 * reads as a bug; a named refusal reads as scope.
 *
 * A module-level store rather than context, for the reason `setOnCreate` in
 * books.tsx gives: the nav tree is a module constant and cannot see React
 * state, but it can call this.
 */
interface Notice { id: number; what: string; open: boolean }

let state: Notice = { id: 0, what: '', open: false };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function notInFlow(what = 'This') {
  state = { id: state.id + 1, what, open: true };
  emit();
}
export function dismissNotice() {
  state = { ...state, open: false };
  emit();
}
export const useNotice = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => { listeners.delete(l); }; },
  () => state,
);
