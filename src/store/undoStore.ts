import { create } from 'zustand';
import { useFormStore } from './formStore';
import type { FormState } from '../types/form';

type FormSnapshot = Pick<FormState, 'formName' | 'serviceId' | 'tabs' | 'activeTabId' | 'applicantCard' | 'infoBanner' | 'globalRules'>;

const MAX_HISTORY = 50;

function takeSnapshot(): FormSnapshot {
  const s = useFormStore.getState();
  return JSON.parse(JSON.stringify({
    formName: s.formName,
    serviceId: s.serviceId,
    tabs: s.tabs,
    activeTabId: s.activeTabId,
    applicantCard: s.applicantCard,
    infoBanner: s.infoBanner,
    globalRules: s.globalRules,
  }));
}

function snapshotsEqual(a: FormSnapshot, b: FormSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

interface UndoStore {
  past: FormSnapshot[];
  future: FormSnapshot[];
  _skipNext: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undo: () => void;
  redo: () => void;
  pushSnapshot: (snapshot: FormSnapshot) => void;
  clear: () => void;
}

export const useUndoStore = create<UndoStore>((set, get) => ({
  past: [],
  future: [],
  _skipNext: false,
  canUndo: false,
  canRedo: false,

  pushSnapshot: (snapshot) => {
    if (get()._skipNext) {
      set({ _skipNext: false });
      return;
    }
    set((state) => {
      const newPast = [...state.past, snapshot];
      if (newPast.length > MAX_HISTORY) newPast.shift();
      return { past: newPast, future: [], canUndo: true, canRedo: false };
    });
  },

  undo: () => {
    const { past } = get();
    if (past.length === 0) return;

    const current = takeSnapshot();
    const previous = past[past.length - 1];

    set((state) => ({
      past: state.past.slice(0, -1),
      future: [current, ...state.future],
      _skipNext: true,
      canUndo: state.past.length > 1,
      canRedo: true,
    }));

    useFormStore.getState().loadFormState(previous);
  },

  redo: () => {
    const { future } = get();
    if (future.length === 0) return;

    const current = takeSnapshot();
    const next = future[0];

    set((state) => ({
      past: [...state.past, current],
      future: state.future.slice(1),
      _skipNext: true,
      canUndo: true,
      canRedo: state.future.length > 1,
    }));

    useFormStore.getState().loadFormState(next);
  },

  clear: () => set({ past: [], future: [], canUndo: false, canRedo: false }),
}));

// Subscribe to form store changes and auto-push snapshots
let lastSnapshot = takeSnapshot();

useFormStore.subscribe((state) => {
  const current: FormSnapshot = {
    formName: state.formName,
    serviceId: state.serviceId,
    tabs: state.tabs,
    activeTabId: state.activeTabId,
    applicantCard: state.applicantCard,
    infoBanner: state.infoBanner,
    globalRules: state.globalRules,
  };

  if (snapshotsEqual(current, lastSnapshot)) return;

  useUndoStore.getState().pushSnapshot(lastSnapshot);
  lastSnapshot = JSON.parse(JSON.stringify(current));
});
