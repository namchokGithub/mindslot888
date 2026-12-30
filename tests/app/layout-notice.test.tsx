import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRoutes } from '@/app/routes';
import { useSettingsStore } from '@/stores/settings';

const ROUTES_TO_CHECK = [
  '/',
  '/lab',
  '/slot',
  '/slot/golden-reels',
  '/slot/none',
  '/lottery/quick-draw',
  '/promotions',
  '/bets',
  '/lab/slot',
  '/lab/lottery',
  '/lab/behind/slot',
  '/lab/behind/lottery',
  '/lab/fairness',
  '/lab/long-term',
  '/lab/population',
  '/lab/impact',
  '/lab/psychology',
  '/lab/psychology/near-miss',
  '/lab/knowledge',
  '/lab/knowledge/how-rtp-works',
  '/lab/history',
  '/lab/history/sample-id',
  '/lab/settings',
  '/does-not-exist',
];

describe('AppLayout and registered routes', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
    // The daily check-in dialog hides the page behind it from the accessibility tree
    sessionStorage.setItem('mindslot888-check-in-popup', '1');
  });

  afterEach(() => {
    cleanup();
  });

  it('shows the educational notice on every route in Thai and opens without error', async () => {
    for (const path of ROUTES_TO_CHECK) {
      const router = createMemoryRouter(appRoutes, { initialEntries: [path] });
      const { unmount } = render(
        <AppProviders>
          <RouterProvider router={router} />
        </AppProviders>,
      );

      const notice = await screen.findByTestId('educational-notice');
      expect(notice).toHaveTextContent('แบบจำลองเพื่อการศึกษา ไม่มีการใช้เงินจริง');
      const heading = await screen.findByRole('heading', { level: 1 });
      expect(heading).toBeVisible();
      unmount();
    }
  }, 60_000);

  it('switches the educational notice to English when language is en', async () => {
    useSettingsStore.getState().setLanguage('en');
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/'] });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );

    const notice = await screen.findByTestId('educational-notice');
    expect(notice).toHaveTextContent('Educational simulation. No real money.');
  });
});
