import {
  computeTheoreticalMetrics,
  createModelForSelection,
  type GameSelection,
  type LotteryBet,
  type LotteryScenarioId,
  type SlotScenarioId,
} from '@/engine';
import {
  LOTTERY_BET_LABELS,
  LOTTERY_BET_TYPES,
  LOTTERY_SCENARIO_LABELS,
  LOTTERY_SCENARIO_LIST,
  SLOT_SCENARIO_LABELS,
  SLOT_SCENARIO_LIST,
} from '@/shared/constants/scenarios';
import { formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';
import { getMessages } from '@/app/i18n/messages';

export interface ScenarioPickerProps {
  value: GameSelection;
  onChange: (next: GameSelection) => void;
  allowModelSwitch?: boolean;
  /** Shows the scenario name as text instead of a menu. */
  fixedScenario?: boolean;
  disabled?: boolean;
}

export function ScenarioPicker({
  value,
  onChange,
  allowModelSwitch = false,
  fixedScenario = false,
  disabled = false,
}: ScenarioPickerProps) {
  const lang = useSettingsStore((s) => s.language);
  const msg = getMessages(lang);
  const metrics = computeTheoreticalMetrics(createModelForSelection(value).distribution());
  const scenarioLabel =
    value.modelId === 'slot'
      ? SLOT_SCENARIO_LABELS[value.scenarioId]
      : LOTTERY_SCENARIO_LABELS[value.scenarioId];

  function handleModelChange(modelId: 'slot' | 'lottery') {
    if (modelId === value.modelId) return;
    if (modelId === 'slot') {
      onChange({ modelId: 'slot', scenarioId: 'slot-standard' });
    } else {
      onChange({
        modelId: 'lottery',
        scenarioId: 'lottery-standard',
        bet: { type: 'twoDigit', pick: '37' },
      });
    }
  }

  function handleLotteryBetType(type: LotteryBet['type']) {
    if (value.modelId !== 'lottery') return;
    onChange({
      ...value,
      bet: { type, pick: LOTTERY_BET_LABELS[type].defaultPick },
    });
  }

  function handleLotteryPick(raw: string) {
    if (value.modelId !== 'lottery') return;
    const digitsOnly = raw.replace(/\D/g, '');
    const maxLen = value.bet.type === 'runDigit' ? 1 : value.bet.type === 'twoDigit' ? 2 : 3;
    onChange({
      ...value,
      bet: { ...value.bet, pick: digitsOnly.slice(0, maxLen) },
    });
  }

  return (
    <div className="space-y-3">
      {allowModelSwitch && (
        <div className="flex gap-2">
          {(['slot', 'lottery'] as const).map((modelId) => (
            <button
              key={modelId}
              type="button"
              disabled={disabled}
              onClick={() => handleModelChange(modelId)}
              className={`min-h-[44px] flex-1 rounded-lg border px-3 text-sm font-medium ${
                value.modelId === modelId
                  ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                  : 'border-ms-border-control bg-ms-bg text-ms-text'
              }`}
            >
              {modelId === 'slot' ? msg('shared:slot') : msg('shared:lottery')}
            </button>
          ))}
        </div>
      )}

      {fixedScenario && (
        <p className="text-sm font-medium text-ms-text">
          {lang === 'th' ? scenarioLabel.nameTh : scenarioLabel.nameEn}
        </p>
      )}

      {value.modelId === 'slot' ? (
        !fixedScenario && (
          <div>
            <label
              htmlFor="scenario-select"
              className="mb-1 block text-xs font-medium text-ms-muted"
            >
              {msg('shared:scenario')}
            </label>
            <select
              id="scenario-select"
              disabled={disabled}
              value={value.scenarioId}
              onChange={(e) =>
                onChange({ modelId: 'slot', scenarioId: e.target.value as SlotScenarioId })
              }
              className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
            >
              {SLOT_SCENARIO_LIST.map((id) => (
                <option key={id} value={id}>
                  {lang === 'th'
                    ? SLOT_SCENARIO_LABELS[id].nameTh
                    : SLOT_SCENARIO_LABELS[id].nameEn}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-ms-muted">
              {lang === 'th'
                ? SLOT_SCENARIO_LABELS[value.scenarioId].descriptionTh
                : SLOT_SCENARIO_LABELS[value.scenarioId].descriptionEn}
            </p>
          </div>
        )
      ) : (
        <div className="space-y-3">
          {!fixedScenario && (
            <div>
              <label
                htmlFor="lottery-scenario-select"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('shared:payoutScenario')}
              </label>
              <select
                id="lottery-scenario-select"
                disabled={disabled}
                value={value.scenarioId}
                onChange={(e) =>
                  onChange({
                    ...value,
                    scenarioId: e.target.value as LotteryScenarioId,
                  })
                }
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
              >
                {LOTTERY_SCENARIO_LIST.map((id) => (
                  <option key={id} value={id}>
                    {lang === 'th'
                      ? LOTTERY_SCENARIO_LABELS[id].nameTh
                      : LOTTERY_SCENARIO_LABELS[id].nameEn}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="lottery-bet-type"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('shared:betType')}
              </label>
              <select
                id="lottery-bet-type"
                disabled={disabled}
                value={value.bet.type}
                onChange={(e) => handleLotteryBetType(e.target.value as LotteryBet['type'])}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm text-ms-text"
              >
                {LOTTERY_BET_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {lang === 'th'
                      ? LOTTERY_BET_LABELS[type].nameTh
                      : LOTTERY_BET_LABELS[type].nameEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="lottery-pick-input"
                className="mb-1 block text-xs font-medium text-ms-muted"
              >
                {msg('shared:selectedNumber')}
              </label>
              <input
                id="lottery-pick-input"
                type="text"
                inputMode="numeric"
                disabled={disabled}
                value={value.bet.pick}
                onChange={(e) => handleLotteryPick(e.target.value)}
                className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
              />
              <p className="mt-1 text-[11px] text-ms-muted">
                {lang === 'th'
                  ? LOTTERY_BET_LABELS[value.bet.type].hintTh
                  : LOTTERY_BET_LABELS[value.bet.type].hintEn}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-ms-border bg-ms-bg px-3 py-2 text-xs tabular-nums">
        <span>
          <span className="text-ms-muted">RTP: </span>
          <strong className="text-ms-gold">{formatPercent(metrics.rtp, lang, 4)}</strong>
        </span>
        <span>
          <span className="text-ms-muted">{msg('shared:houseEdge')}</span>
          <strong className="text-ms-loss">{formatPercent(metrics.houseEdge, lang, 4)}</strong>
        </span>
      </div>
    </div>
  );
}
