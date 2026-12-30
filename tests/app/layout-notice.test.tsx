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
  '/play',
  '/play/slot',
  '/play/lottery',
  '/lab/slot',
  '/lab/lottery',
  '/behind/slot',
  '/behind/lottery',
  '/fairness',
  '/long-term',
  '/population',
  '/impact',
  '/psychology',
  '/psychology/near-miss',
  '/knowledge',
  '/knowledge/how-rtp-works',
  '/history',
  '/history/sample-id',
  '/settings',
  '/does-not-exist',
];

describe('AppLayout and registered routes', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  afterEach(() => {
    cleanup();
  });

  it(
    'shows the educational notice on every route in Thai and opens without error',
    async () => {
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
    },
    15_000,
  );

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
