import { useState } from 'react';
import { Link } from 'react-router';
import { Eye, FlaskConical, Gamepad2 } from 'lucide-react';
import { usePageTitle } from '@/shared/hooks/usePageTitle';
import { getMessages } from '@/app/i18n/messages';
import { Placeholder } from '@/shared/components/Placeholder';
import { COMING_LATER_GAMES } from '@/shared/constants/scenarios';
import { formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { AVAILABLE_GAMES } from './gameCatalog';

const inThai = getMessages('th');
const inEnglish = getMessages('en');

type LobbyFilter = 'all' | 'slot' | 'lottery' | 'coming-later';

const FILTER_OPTIONS: readonly {
  id: LobbyFilter;
  labelTh: string;
  labelEn: string;
}[] = [
  { id: 'all', labelTh: inThai('home:all'), labelEn: inEnglish('home:all') },
  { id: 'slot', labelTh: inThai('home:slot'), labelEn: inEnglish('home:slot') },
  { id: 'lottery', labelTh: inThai('home:lottery'), labelEn: inEnglish('home:lottery') },
  {
    id: 'coming-later',
    labelTh: inThai('home:comingLater'),
    labelEn: inEnglish('home:comingLater'),
  },
];

export default function LobbyPage() {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const [filter, setFilter] = useState<LobbyFilter>('all');

  usePageTitle(msg('titles:lobby'));

  const visibleAvailableGames = AVAILABLE_GAMES.filter((game) => {
    if (filter === 'all') return true;
    return game.category === filter;
  });

  const showComingLater = filter === 'all' || filter === 'coming-later';

  return (
    <div className="space-y-6">
      <header className="space-y-1.5">
        <h1 className="font-heading text-2xl font-semibold text-ms-gold sm:text-3xl">
          {msg('home:gameLobby')}
        </h1>
        <p className="max-w-2xl text-sm text-ms-muted">
          {msg('home:chooseAModelToExperimentWithVirtual')}
        </p>
      </header>

      {/* Category filter buttons */}
      <div role="group" aria-label={msg('home:filterByCategory')} className="flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((option) => {
          const active = filter === option.id;
          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={active}
              onClick={() => setFilter(option.id)}
              className={`min-h-[44px] rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-surface text-ms-text hover:border-ms-gold-highlight'
              }`}
            >
              {lang === 'th' ? option.labelTh : option.labelEn}
            </button>
          );
        })}
      </div>

      {/* Available games */}
      {visibleAvailableGames.length > 0 && (
        <section aria-labelledby="lobby-available-heading" className="space-y-3">
          <h2
            id="lobby-available-heading"
            className="font-heading text-lg font-semibold text-ms-gold"
          >
            {msg('home:availableSimulations')}
          </h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visibleAvailableGames.map((game) => (
              <article
                key={game.id}
                className="flex flex-col gap-4 rounded-xl border border-ms-border bg-ms-surface p-4 sm:flex-row"
              >
                <div className="w-full shrink-0 sm:w-36">
                  <Placeholder
                    assetId={game.coverAssetId}
                    label={lang === 'th' ? game.coverLabelTh : game.coverLabelEn}
                  />
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <h3 className="font-heading text-lg font-semibold text-ms-text">
                      {lang === 'th' ? game.nameTh : game.nameEn}
                    </h3>
                    <p className="text-sm text-ms-muted">
                      {lang === 'th' ? game.mechanicTh : game.mechanicEn}
                    </p>

                    <dl className="grid grid-cols-2 gap-2 pt-1 tabular-nums">
                      <div className="rounded-lg border border-ms-border bg-ms-bg px-3 py-2">
                        <dt className="text-xs text-ms-muted">{msg('home:returnToPlayerRtp')}</dt>
                        <dd className="mt-0.5 text-base font-semibold text-ms-gold">
                          {formatPercent(game.metrics.rtp, lang, 2)}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-ms-border bg-ms-bg px-3 py-2">
                        <dt className="text-xs text-ms-muted">{msg('home:houseEdge2')}</dt>
                        <dd className="mt-0.5 text-base font-semibold text-ms-loss">
                          {formatPercent(game.metrics.houseEdge, lang, 2)}
                        </dd>
                      </div>
                    </dl>

                    <p className="text-xs text-ms-muted">
                      {lang === 'th' ? game.assumptionTh : game.assumptionEn}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Link
                      to={game.playPath}
                      className="btn-primary-gold inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold"
                    >
                      <Gamepad2 className="size-4" aria-hidden="true" />
                      <span>{msg('home:play')}</span>
                    </Link>
                    <Link
                      to={game.labPath}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
                    >
                      <FlaskConical className="size-4 text-ms-gold" aria-hidden="true" />
                      <span>{msg('home:openLab')}</span>
                    </Link>
                    <Link
                      to={game.behindPath}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg border border-ms-border-control bg-ms-bg px-4 py-2 text-sm font-semibold text-ms-text hover:border-ms-gold-highlight"
                    >
                      <Eye className="size-4 text-ms-gold" aria-hidden="true" />
                      <span>{msg('home:behindTheGame')}</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Coming later games */}
      {showComingLater && (
        <section aria-labelledby="lobby-coming-later-heading" className="space-y-3">
          <h2
            id="lobby-coming-later-heading"
            className="font-heading text-lg font-semibold text-ms-gold"
          >
            {msg('home:comingLater')}
          </h2>

          <div className="grid grid-cols-2 gap-3 min-[480px]:grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {COMING_LATER_GAMES.map((game) => (
              <article
                key={game.id}
                aria-disabled="true"
                className="flex flex-col overflow-hidden rounded-xl border border-ms-border/70 bg-ms-surface/70 p-2.5 opacity-80"
              >
                <Placeholder
                  assetId="cover-coming-later"
                  label={lang === 'th' ? game.nameTh : game.nameEn}
                />
                <div className="mt-2.5 space-y-1">
                  <h3 className="font-heading text-sm font-semibold text-ms-text">
                    {lang === 'th' ? game.nameTh : game.nameEn}
                  </h3>
                  <p className="text-xs text-ms-muted">{msg('home:comingLater')}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Hypothetical model note */}
      <p className="rounded-xl border border-ms-border bg-ms-surface px-4 py-3 text-xs text-ms-muted">
        {msg('home:hypotheticalScenarioNotBasedOnAReal2')}
      </p>
    </div>
  );
}
