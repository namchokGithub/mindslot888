import { Link } from 'react-router';
import { getMessages } from '@/app/i18n/messages';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { formatCredits, formatDateTime } from '@/shared/utils/format';
import { useCasinoStore } from '@/stores/casino';
import { useSettingsStore } from '@/stores/settings';
import { getCasinoGame } from './games';

export default function BetsPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const rounds = useCasinoStore((s) => s.rounds);
  const totalWagered = useCasinoStore((s) => s.totalWagered);
  const totalPaid = useCasinoStore((s) => s.totalPaid);
  usePageTitle(msg('titles:bets'));

  const net = totalPaid - totalWagered;
  const tone = (value: number) =>
    value > 0 ? 'text-ms-gain' : value < 0 ? 'text-ms-loss' : 'text-ms-text';
  const totals = [
    { label: msg('casino:totalWagered'), value: formatCredits(totalWagered, lang), tone: '' },
    { label: msg('casino:totalWon'), value: formatCredits(totalPaid, lang), tone: '' },
    {
      label: msg('casino:netResult'),
      value: formatCredits(net, lang, { signed: true }),
      tone: tone(net),
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="font-heading text-2xl font-semibold text-ms-gold-highlight">
        {msg('titles:bets')}
      </h1>
      <dl className="grid gap-2 sm:grid-cols-3">
        {totals.map((item) => (
          <div key={item.label} className="rounded-xl border border-ms-border bg-ms-surface p-3">
            <dt className="text-xs text-ms-muted">{item.label}</dt>
            <dd className={`text-lg font-semibold tabular-nums ${item.tone}`}>{item.value}</dd>
          </div>
        ))}
      </dl>

      {rounds.length === 0 ? (
        <div className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-8 text-center">
          <p className="text-ms-muted">{msg('casino:noBetsYet')}</p>
          <Link
            to="/"
            className="btn-primary-gold inline-flex min-h-[44px] items-center rounded-full px-6 font-semibold"
          >
            {msg('casino:playNow')}
          </Link>
        </div>
      ) : (
        <>
          <p className="text-xs text-ms-muted">{msg('casino:lastRoundsNote')}</p>
          <ul className="divide-y divide-ms-border overflow-hidden rounded-xl border border-ms-border bg-ms-surface">
            {rounds.map((round) => {
              const roundNet = round.payout - round.wager;
              return (
                <li key={round.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="font-semibold">
                      {getCasinoGame(round.gameId)?.name[lang] ?? round.gameId}
                    </p>
                    <p className="text-xs text-ms-muted">{round.result}</p>
                    <p className="text-xs text-ms-muted">{formatDateTime(round.playedAt, lang)}</p>
                  </div>
                  <div className="shrink-0 text-right text-xs tabular-nums text-ms-muted">
                    <strong className={`block text-base ${tone(roundNet)}`}>
                      {formatCredits(roundNet, lang, { signed: true, showUnit: false })}
                    </strong>
                    {msg('casino:wagerAndPayout', {
                      wager: formatCredits(round.wager, lang, { showUnit: false }),
                      payout: formatCredits(round.payout, lang, { showUnit: false }),
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
