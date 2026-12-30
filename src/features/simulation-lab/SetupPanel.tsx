import { useState } from 'react';
import { Link } from 'react-router';
import { BookmarkPlus, FolderOpen, Info, Shuffle, Trash2 } from 'lucide-react';
import {
  computeTheoreticalMetrics,
  createModelForSelection,
  type GameSelection,
  type SavedConfigRecord,
} from '@/engine';
import { ScenarioPicker } from '@/shared/components/ScenarioPicker';
import { formatDateTime, formatPercent } from '@/shared/utils/format';
import { useSettingsStore } from '@/stores/settings';

export interface SetupFormState {
  game: GameSelection;
  initialBalanceCredits: string;
  wagerCredits: string;
  trials: string;
  seed: string;
  stopWhenDepleted: boolean;
  profitTargetCredits: string;
  lossLimitCredits: string;
}

export interface SetupPanelProps {
  modelId: 'slot' | 'lottery';
  form: SetupFormState;
  validationError: string | null;
  disabled: boolean;
  savedConfigs: SavedConfigRecord[];
  storageUnavailable: boolean;
  onFormChange: (next: SetupFormState) => void;
  onRandomizeSeed: () => void;
  onSaveSetup: (name: string) => Promise<boolean>;
  onLoadSetup: (record: SavedConfigRecord) => void;
  onDeleteSetup: (id: string) => Promise<void>;
}

export function SetupPanel({
  modelId,
  form,
  validationError,
  disabled,
  savedConfigs,
  storageUnavailable,
  onFormChange,
  onRandomizeSeed,
  onSaveSetup,
  onLoadSetup,
  onDeleteSetup,
}: SetupPanelProps) {
  const lang = useSettingsStore((s) => s.language);
  const [setupName, setSetupName] = useState('');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [showSavedList, setShowSavedList] = useState(false);

  const metrics = (() => {
    try {
      return computeTheoreticalMetrics(createModelForSelection(form.game).distribution());
    } catch {
      return null;
    }
  })();

  const modelSavedConfigs = savedConfigs.filter((item) => item.config.game.modelId === modelId);

  async function handleSaveClick() {
    const trimmed = setupName.trim();
    const fallbackName =
      lang === 'th'
        ? `${modelId === 'slot' ? 'สล็อต' : 'หวย'} (${form.trials} รอบ)`
        : `${modelId === 'slot' ? 'Slot' : 'Lottery'} (${form.trials} trials)`;
    const ok = await onSaveSetup(trimmed || fallbackName);
    if (ok) {
      setSetupName('');
      setSaveMessage(lang === 'th' ? 'บันทึกการตั้งค่าแล้ว' : 'Setup saved');
    } else {
      setSaveMessage(
        lang === 'th'
          ? 'ไม่สามารถบันทึกได้ กรุณาตรวจสอบค่าที่กรอก'
          : 'Could not save setup. Check your inputs.',
      );
    }
  }

  return (
    <section
      aria-labelledby="setup-panel-heading"
      className="space-y-4 rounded-xl border border-ms-border bg-ms-surface p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="setup-panel-heading" className="font-heading text-base font-semibold text-ms-gold">
          {lang === 'th' ? 'ตั้งค่าการทดลอง' : 'Experiment setup'}
        </h2>

        <nav aria-label={lang === 'th' ? 'สลับเกม' : 'Switch game'} className="flex gap-1.5">
          <Link
            to="/lab/slot"
            className={`inline-flex min-h-[44px] items-center rounded-lg border px-3 text-xs font-medium transition-colors ${
              modelId === 'slot'
                ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold'
            }`}
            aria-current={modelId === 'slot' ? 'page' : undefined}
          >
            {lang === 'th' ? 'สล็อต' : 'Slot'}
          </Link>
          <Link
            to="/lab/lottery"
            className={`inline-flex min-h-[44px] items-center rounded-lg border px-3 text-xs font-medium transition-colors ${
              modelId === 'lottery'
                ? 'border-ms-gold-highlight bg-ms-accent text-[#FFF4DC]'
                : 'border-ms-border-control bg-ms-bg text-ms-text hover:border-ms-gold'
            }`}
            aria-current={modelId === 'lottery' ? 'page' : undefined}
          >
            {lang === 'th' ? 'หวย' : 'Lottery'}
          </Link>
        </nav>
      </div>

      <ScenarioPicker
        value={form.game}
        onChange={(game) => onFormChange({ ...form, game })}
        allowModelSwitch={false}
        disabled={disabled}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="lab-initial-balance"
            className="mb-1 block text-xs font-medium text-ms-muted"
          >
            {lang === 'th' ? 'เครดิตจำลองเริ่มต้น' : 'Initial virtual balance (credits)'}
          </label>
          <input
            id="lab-initial-balance"
            type="number"
            min={1}
            max={1_000_000}
            step={1}
            disabled={disabled}
            value={form.initialBalanceCredits}
            onChange={(e) => onFormChange({ ...form, initialBalanceCredits: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
          />
        </div>

        <div>
          <label htmlFor="lab-wager" className="mb-1 block text-xs font-medium text-ms-muted">
            {lang === 'th' ? 'เครดิตต่อรอบ' : 'Wager per trial (credits)'}
          </label>
          <input
            id="lab-wager"
            type="number"
            min={1}
            max={1_000}
            step={1}
            disabled={disabled}
            value={form.wagerCredits}
            onChange={(e) => onFormChange({ ...form, wagerCredits: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
          />
        </div>
      </div>

      <div>
        <label htmlFor="lab-seed" className="mb-1 block text-xs font-medium text-ms-muted">
          {lang === 'th' ? 'ค่า Seed สำหรับตัวสุ่ม (RNG)' : 'RNG seed'}
        </label>
        <div className="flex gap-2">
          <input
            id="lab-seed"
            type="text"
            maxLength={64}
            disabled={disabled}
            value={form.seed}
            onChange={(e) => onFormChange({ ...form, seed: e.target.value })}
            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={onRandomizeSeed}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold disabled:opacity-50"
          >
            <Shuffle className="size-4" aria-hidden="true" />
            <span>{lang === 'th' ? 'สุ่มใหม่' : 'Randomize'}</span>
          </button>
        </div>
        <p className="mt-1 text-[11px] leading-relaxed text-ms-muted">
          {lang === 'th'
            ? 'ตัวสุ่มแบบกำหนดค่าได้ (deterministic) ใช้เพื่อทำซ้ำผลทดลองจาก seed เดิมได้ตรงกัน ไม่ใช่ตัวสุ่มระดับความปลอดภัยทางวิทยาการรหัสลับ'
            : 'Deterministic RNG for reproducible experiments: the same seed repeats the same outcomes. Not cryptographically secure.'}
        </p>
      </div>

      <div>
        <label htmlFor="lab-trials" className="mb-1 block text-xs font-medium text-ms-muted">
          {lang === 'th' ? 'จำนวนรอบสำหรับการจำลองแบบชุด' : 'Batch trials'}
        </label>
        <input
          id="lab-trials"
          type="number"
          min={1}
          max={1_000_000}
          step={1}
          disabled={disabled}
          value={form.trials}
          onChange={(e) => onFormChange({ ...form, trials: e.target.value })}
          className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-bg px-3 text-sm tabular-nums text-ms-text"
        />
      </div>

      <fieldset className="space-y-3 rounded-lg border border-ms-border bg-ms-bg p-3">
        <legend className="px-1 text-xs font-medium text-ms-muted">
          {lang === 'th' ? 'เงื่อนไขการหยุด' : 'Stop conditions'}
        </legend>

        <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm text-ms-text">
          <input
            type="checkbox"
            disabled={disabled}
            checked={form.stopWhenDepleted}
            onChange={(e) => onFormChange({ ...form, stopWhenDepleted: e.target.checked })}
            className="size-4 accent-[#D4AF37]"
          />
          <span>
            {lang === 'th'
              ? 'หยุดเมื่อเครดิตไม่พอสำหรับรอบถัดไป'
              : 'Stop when balance cannot cover next wager'}
          </span>
        </label>

        {!form.stopWhenDepleted && (
          <div className="flex items-start gap-2 rounded-lg border border-ms-info/50 bg-ms-surface px-3 py-2 text-xs text-ms-info">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? 'ไม่จำกัดเครดิต ใช้เพื่อวัดผล (ยอดเครดิตสามารถติดลบได้เพื่อดูค่าเฉลี่ยระยะยาว)'
                : 'Unlimited credit, for measurement (balance may go below zero to measure long-run averages).'}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="lab-profit-target"
              className="mb-1 block text-xs font-medium text-ms-muted"
            >
              {lang === 'th' ? 'เป้ากำไรสุทธิ (เครดิต, ไม่บังคับ)' : 'Profit target (credits, optional)'}
            </label>
            <input
              id="lab-profit-target"
              type="number"
              min={1}
              step={1}
              disabled={disabled}
              placeholder={lang === 'th' ? 'ไม่กำหนด' : 'None'}
              value={form.profitTargetCredits}
              onChange={(e) => onFormChange({ ...form, profitTargetCredits: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm tabular-nums text-ms-text"
            />
          </div>

          <div>
            <label
              htmlFor="lab-loss-limit"
              className="mb-1 block text-xs font-medium text-ms-muted"
            >
              {lang === 'th'
                ? 'ขีดจำกัดขาดทุนสุทธิ (เครดิต, ไม่บังคับ)'
                : 'Loss limit (credits, optional)'}
            </label>
            <input
              id="lab-loss-limit"
              type="number"
              min={1}
              step={1}
              disabled={disabled}
              placeholder={lang === 'th' ? 'ไม่กำหนด' : 'None'}
              value={form.lossLimitCredits}
              onChange={(e) => onFormChange({ ...form, lossLimitCredits: e.target.value })}
              className="min-h-[44px] w-full rounded-lg border border-ms-border-control bg-ms-surface px-3 text-sm tabular-nums text-ms-text"
            />
          </div>
        </div>
      </fieldset>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-ms-loss bg-ms-bg px-3 py-2 text-xs text-ms-loss"
        >
          {validationError}
        </div>
      )}

      {/* Assumptions and hypothetical disclosure */}
      <div className="space-y-1.5 rounded-lg border border-ms-border bg-ms-bg p-3 text-xs text-ms-muted">
        <p className="font-semibold text-ms-gold">
          {lang === 'th'
            ? 'สถานการณ์สมมติ ไม่ได้อ้างอิงเว็บไซต์จริง'
            : 'Hypothetical scenario. Not based on a real website.'}
        </p>
        <p>
          {lang === 'th'
            ? 'ข้อสมมติฐาน: ใช้เครดิตจำลองเท่านั้น กติกาและตารางจ่ายคงที่ตลอดการทดลอง และทุกรอบเป็นอิสระต่อกัน'
            : 'Assumptions: Virtual credits only, fixed pay table and weights throughout the run, and independent trials.'}
        </p>
        {metrics && (
          <p className="tabular-nums">
            {lang === 'th'
              ? `ความถี่ที่ออกรางวัล: ${formatPercent(metrics.hitFrequency, lang, 2)} · รอบที่กำไรสุทธิจริง: ${formatPercent(metrics.netWinFrequency, lang, 2)}`
              : `Hit frequency: ${formatPercent(metrics.hitFrequency, lang, 2)} · Net-win frequency: ${formatPercent(metrics.netWinFrequency, lang, 2)}`}
          </p>
        )}
      </div>

      {/* Save setup & Saved setups */}
      <div className="space-y-2 border-t border-ms-border pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-ms-muted">
            {lang === 'th' ? 'การตั้งค่าที่บันทึกไว้' : 'Saved setups'}
          </span>
          <button
            type="button"
            onClick={() => setShowSavedList((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold"
          >
            <FolderOpen className="size-4" aria-hidden="true" />
            <span>
              {lang === 'th'
                ? `ดูรายการ (${modelSavedConfigs.length})`
                : `Saved setups (${modelSavedConfigs.length})`}
            </span>
          </button>
        </div>

        <div className="flex gap-2">
          <label htmlFor="lab-save-setup-name" className="sr-only">
            {lang === 'th' ? 'ชื่อการตั้งค่า' : 'Setup name'}
          </label>
          <input
            id="lab-save-setup-name"
            type="text"
            maxLength={120}
            disabled={disabled}
            placeholder={lang === 'th' ? 'ตั้งชื่อชุดการตั้งค่า...' : 'Name this setup...'}
            value={setupName}
            onChange={(e) => {
              setSetupName(e.target.value);
              if (saveMessage) setSaveMessage(null);
            }}
            className="min-h-[44px] min-w-0 flex-1 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs text-ms-text"
          />
          <button
            type="button"
            disabled={disabled || Boolean(validationError)}
            onClick={() => void handleSaveClick()}
            className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-ms-border-control bg-ms-bg px-3 text-xs font-medium text-ms-text hover:border-ms-gold disabled:opacity-50"
          >
            <BookmarkPlus className="size-4" aria-hidden="true" />
            <span>{lang === 'th' ? 'บันทึกการตั้งค่า' : 'Save setup'}</span>
          </button>
        </div>

        {saveMessage && <p className="text-xs text-ms-info">{saveMessage}</p>}
        {storageUnavailable && (
          <p className="text-xs text-ms-loss">
            {lang === 'th'
              ? 'พื้นที่จัดเก็บในเบราว์เซอร์ไม่พร้อมใช้งาน ข้อมูลที่บันทึกอาจไม่ถูกเก็บไว้'
              : 'Browser storage is unavailable. Saved setups will not persist.'}
          </p>
        )}

        {showSavedList && (
          <div className="rounded-lg border border-ms-border bg-ms-bg p-2">
            {modelSavedConfigs.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-ms-muted">
                {lang === 'th'
                  ? 'ยังไม่มีการตั้งค่าที่บันทึกไว้สำหรับเกมนี้'
                  : 'No saved setups for this game yet.'}
              </p>
            ) : (
              <ul className="divide-y divide-ms-border">
                {modelSavedConfigs.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        onLoadSetup(item);
                        setShowSavedList(false);
                      }}
                      className="min-h-[44px] min-w-0 flex-1 rounded-md px-2 text-left hover:bg-ms-surface"
                    >
                      <div className="truncate text-xs font-medium text-ms-text">{item.name}</div>
                      <div className="text-[11px] text-ms-muted tabular-nums">
                        {item.config.game.scenarioId} · {item.config.trials.toLocaleString()} ·{' '}
                        {formatDateTime(item.createdAt, lang)}
                      </div>
                    </button>
                    <button
                      type="button"
                      aria-label={
                        lang === 'th' ? `ลบ ${item.name}` : `Delete ${item.name}`
                      }
                      onClick={() => void onDeleteSetup(item.id)}
                      className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-ms-muted hover:text-ms-loss"
                    >
                      <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
