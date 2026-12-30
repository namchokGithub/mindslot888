import { describe, expect, it, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AppProviders } from '@/app/providers/AppProviders';
import { appRoutes } from '@/app/routes';
import { formatNetOutcome } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

describe('Anti-addiction wording and Impact defaults (CONTEXT.md section 15)', () => {
  beforeEach(() => {
    useSettingsStore.getState().resetSettings();
  });

  it('formats partial returns strictly as net loss in both Thai and English', () => {
    // Wager 10 credits (1000 minor units), payout 5 credits (500 minor units)
    const th = formatNetOutcome(500, 1000, 'th');
    expect(th.kind).toBe('partialLoss');
    expect(th.netMinor).toBe(-500);
    expect(th.primaryLabel).toContain('ขาดทุนสุทธิ');
    expect(th.secondaryLabel).toBe('ได้คืนบางส่วน แต่ยังขาดทุน');

    const en = formatNetOutcome(500, 1000, 'en');
    expect(en.kind).toBe('partialLoss');
    expect(en.netMinor).toBe(-500);
    expect(en.primaryLabel).toContain('Net loss');
    expect(en.primaryLabel).not.toContain('Win');
    expect(en.secondaryLabel).toBe('Partial return, still a loss');
  });

  it('renders default Financial Impact values matching CONTEXT.md section 11.8', async () => {
    const router = createMemoryRouter(appRoutes, { initialEntries: ['/lab/impact'] });
    render(
      <AppProviders>
        <RouterProvider router={router} />
      </AppProviders>,
    );

    const heading = await screen.findByRole('heading', { level: 1 });
    expect(heading).toBeVisible();
    // 93,600 rounds/year, 936,000 baht turnover, 45,917 baht expected loss, 156 hours
    expect((await screen.findAllByText(/93,600/)).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/936,000/)).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/45,917/)).length).toBeGreaterThan(0);
    expect((await screen.findAllByText(/156/)).length).toBeGreaterThan(0);
  });
});
