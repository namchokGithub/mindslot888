import { describe, expect, it, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRoutes } from '@/app/routes';
import { useSettingsStore } from '@/stores/settings';

describe('Delete confirmation dialog (CONTEXT.md section 15)', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('requires explicit confirmation naming what will be deleted before clearing history', async () => {
    useSettingsStore.getState().setLanguage('en');
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/lab/settings'] });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );

    const clearBtn = await screen.findByRole('button', { name: /Clear history/i });
    fireEvent.click(clearBtn);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeVisible();
    expect(dialog.textContent).toMatch(/history/i);

    const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelBtn);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
