import type { ActiveTab } from './components/TopNavbar';
import type { UserProfile } from './types/office';

/** Rute aplikasi (audit P3 #32). Satu tab = satu URL yang bisa di-refresh/dibagikan. */
export const TAB_PATHS: Record<ActiveTab, string> = {
  directory: '/directory',
  workspace: '/workspace',
  'head-panel': '/head-panel',
  'review-queue': '/review-queue',
  meeting: '/meeting',
  archive: '/archive',
};

const PATH_TABS = new Map(
  (Object.entries(TAB_PATHS) as [ActiveTab, string][]).map(([tab, path]) => [path, tab])
);

export const HEAD_TABS = new Set<ActiveTab>(['head-panel', 'review-queue', 'archive']);

export const normalizePath = (pathname: string) => pathname.replace(/\/+$/, '') || '/';

export const tabFromPath = (pathname: string): ActiveTab | null =>
  PATH_TABS.get(normalizePath(pathname)) ?? null;

export const homeTabFor = (user: UserProfile, hasWorkspace = false): ActiveTab =>
  user.role === 'KEPALA_PENGACARA' ? 'head-panel' : hasWorkspace ? 'workspace' : 'directory';
