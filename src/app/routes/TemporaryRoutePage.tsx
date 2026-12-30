import { useEffect } from 'react';
import { useLocation, useParams } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Placeholder } from '@/shared/components/Placeholder';

export interface TemporaryRoutePageProps {
  titleKey:
    | 'home'
    | 'labLobby'
    | 'slotLab'
    | 'lotteryLab'
    | 'behindSlot'
    | 'behindLottery'
    | 'fairness'
    | 'longTerm'
    | 'population'
    | 'impact'
    | 'psychology'
    | 'knowledge'
    | 'history'
    | 'report'
    | 'settings';
}

export default function TemporaryRoutePage({ titleKey }: TemporaryRoutePageProps) {
  const { t } = useTranslation(['common', 'nav']);
  const location = useLocation();
  const params = useParams();
  const pageTitle = t(`nav:${titleKey}`);

  useEffect(() => {
    document.title = `${pageTitle} | ${t('common:brandName')}`;
  }, [pageTitle, t]);

  const paramEntries = Object.entries(params).filter(([, value]) => Boolean(value));

  return (
    <section className="mx-auto max-w-2xl space-y-6 rounded-xl border border-ms-border bg-ms-surface p-6">
      <div className="space-y-2">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold">{pageTitle}</h1>
        <p className="text-sm text-ms-muted">{t('common:temporaryPageBody')}</p>
      </div>

      <Placeholder assetId="hero-try" label={pageTitle} />

      <dl className="grid grid-cols-1 gap-2 rounded-lg border border-ms-border bg-ms-bg p-4 text-xs text-ms-muted">
        <div className="flex justify-between gap-4">
          <dt className="font-semibold text-ms-text">Route</dt>
          <dd className="tabular-nums">{location.pathname}</dd>
        </div>
        {paramEntries.map(([key, value]) => (
          <div key={key} className="flex justify-between gap-4">
            <dt className="font-semibold text-ms-text">{key}</dt>
            <dd className="tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
