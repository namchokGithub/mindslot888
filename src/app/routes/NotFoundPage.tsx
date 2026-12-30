import { useEffect } from 'react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';

export default function NotFoundPage() {
  const { t } = useTranslation('common');

  useEffect(() => {
    document.title = `${t('notFoundTitle')} | ${t('brandName')}`;
  }, [t]);

  return (
    <section className="mx-auto max-w-lg space-y-4 rounded-xl border border-ms-border bg-ms-surface p-6 text-center">
      <h1 className="font-heading text-2xl font-semibold text-ms-gold">{t('notFoundTitle')}</h1>
      <p className="text-sm text-ms-muted">{t('notFoundBody')}</p>
      <div>
        <Link
          to="/"
          className="btn-primary-gold inline-flex min-h-[44px] items-center justify-center rounded-lg px-5 text-sm font-semibold"
        >
          {t('backHome')}
        </Link>
      </div>
    </section>
  );
}
