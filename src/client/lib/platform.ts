/**
 * Thin wrapper over @devvit/web/client. Inside Reddit it uses the real effects;
 * in a plain browser (local dev server, tests) it falls back so the game still runs.
 */
import {
  canRunAsUser,
  navigateTo,
  requestExpandedMode,
  showLoginPrompt,
  showShareSheet,
  showToast,
} from '@devvit/web/client';

declare global {
  interface Window {
    devvit?: unknown;
  }
}

export const inReddit = (): boolean =>
  typeof window !== 'undefined' && Boolean(window.devvit);

type LocalToastListener = (text: string) => void;
let localToast: LocalToastListener | null = null;
export const onLocalToast = (fn: LocalToastListener | null): void => {
  localToast = fn;
};

export const toast = (text: string): void => {
  if (inReddit()) {
    try {
      showToast(text);
      return;
    } catch {
      /* fall through */
    }
  }
  localToast?.(text);
};

export const expand = (e: MouseEvent): void => {
  if (inReddit()) {
    try {
      requestExpandedMode(e, 'game');
      return;
    } catch {
      /* fall through */
    }
  }
  // Outside Reddit only (local harness): navigateTo is for leaving the app,
  // not for switching between our own entrypoints.
  window.location.href = `game.html${window.location.search}`;
};

export const askLogin = (): void => {
  if (inReddit()) showLoginPrompt();
  else toast('Log in to play.');
};

/** Consent for posting as the user. Must be called from a trusted tap. */
export const mayPostAsUser = async (e: Event): Promise<boolean> => {
  if (!inReddit()) return true;
  try {
    return await canRunAsUser(e);
  } catch {
    return false;
  }
};

export const shareSheet = async (text: string): Promise<void> => {
  if (inReddit()) {
    await showShareSheet({ title: 'TRAPLINE', text });
    return;
  }
  await navigator.clipboard?.writeText(text).catch(() => undefined);
  toast('Copied.');
};

export const openUrl = (url: string): void => {
  if (inReddit()) navigateTo(url);
  else window.open(url, '_blank', 'noopener');
};
