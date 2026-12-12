import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Inventory } from '../types/gear';
import type { FieldInput } from '../types/field';
import { DEFAULT_INVENTORY } from '../data/gear-catalog';
import { kvGet, kvSet, prefGet, prefSet, storageAvailable } from './db';

export interface HistoryEntry {
  kind: 'scenario' | 'field' | 'sheet';
  id: string;
  title: string;
  at: string;
}

export interface SavedPlan {
  id: string;
  title: string;
  input: FieldInput;
  at: string;
}

export interface ChallengeState {
  done: boolean;
  notes: string;
  doneAt?: string;
}

export interface AppData {
  version: 1;
  inventory: Inventory;
  favorites: string[]; // ids de escenarios / fichas
  savedPlans: SavedPlan[];
  history: HistoryEntry[];
  challenges: Record<string, ChallengeState>;
  lastField?: FieldInput;
  software: { name: string; version: string };
}

export type Theme = 'dark' | 'light';
export type Depth = 'basic' | 'advanced';

const EMPTY: AppData = {
  version: 1,
  inventory: DEFAULT_INVENTORY,
  favorites: [],
  savedPlans: [],
  history: [],
  challenges: {},
  software: { name: 'Luminar (Skylum)', version: '' }
};

interface Ctx {
  data: AppData;
  ready: boolean;
  persistent: boolean;
  theme: Theme;
  setTheme: (t: Theme) => void;
  depth: Depth;
  setDepth: (d: Depth) => void;
  update: (fn: (d: AppData) => AppData) => void;
  toggleFavorite: (id: string) => void;
  isFavorite: (id: string) => boolean;
  pushHistory: (e: Omit<HistoryEntry, 'at'>) => void;
  replaceAll: (d: AppData) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function validateAppData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Partial<AppData>;
  if (d.version !== 1 || !d.inventory || !Array.isArray(d.inventory.lenses) || !Array.isArray(d.inventory.cameras)) return null;
  return {
    ...EMPTY,
    ...d,
    inventory: {
      cameras: d.inventory.cameras,
      lenses: d.inventory.lenses,
      accessories: Array.isArray(d.inventory.accessories) ? d.inventory.accessories : []
    },
    favorites: Array.isArray(d.favorites) ? d.favorites : [],
    savedPlans: Array.isArray(d.savedPlans) ? d.savedPlans : [],
    history: Array.isArray(d.history) ? d.history : [],
    challenges: d.challenges && typeof d.challenges === 'object' ? d.challenges : {},
    software: d.software && typeof d.software.name === 'string' ? d.software : EMPTY.software
  } as AppData;
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [persistent, setPersistent] = useState(true);
  const [theme, setThemeState] = useState<Theme>(() => prefGet<Theme>('theme', 'dark'));
  const [depth, setDepthState] = useState<Depth>(() => prefGet<Depth>('depth', 'basic'));
  const loaded = useRef(false);

  useEffect(() => {
    (async () => {
      setPersistent(await storageAvailable());
      const stored = validateAppData(await kvGet<AppData>('app'));
      if (stored) setData(stored);
      loaded.current = true;
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (loaded.current) void kvSet('app', data);
  }, [data]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute('content', theme === 'dark' ? '#121212' : '#f6f3ee');
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState(t);
    prefSet('theme', t);
  }, []);
  const setDepth = useCallback((d: Depth) => {
    setDepthState(d);
    prefSet('depth', d);
  }, []);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);

  const value = useMemo<Ctx>(
    () => ({
      data,
      ready,
      persistent,
      theme,
      setTheme,
      depth,
      setDepth,
      update,
      toggleFavorite: (id) =>
        update((d) => ({ ...d, favorites: d.favorites.includes(id) ? d.favorites.filter((f) => f !== id) : [id, ...d.favorites] })),
      isFavorite: (id) => data.favorites.includes(id),
      pushHistory: (e) =>
        update((d) => ({
          ...d,
          history: [{ ...e, at: new Date().toISOString() }, ...d.history.filter((h) => !(h.kind === e.kind && h.id === e.id))].slice(0, 30)
        })),
      replaceAll: (d) => setData(d)
    }),
    [data, ready, persistent, theme, setTheme, depth, setDepth, update]
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error('useApp fuera de AppStoreProvider');
  return c;
}
