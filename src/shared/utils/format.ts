import type { AppLanguage } from '@/app/i18n/setup';
import type { MinorUnits } from '@/engine';

export function getLocale(lang: AppLanguage): string {
  return lang === 'th' ? 'th-TH-u-ca-gregory' : 'en-GB';
}

export function minorToCredits(minor: MinorUnits): number {
  return minor / 100;
}

export function creditsToMinor(credits: number): MinorUnits {
  return Math.round(credits * 100);
}

export function formatNumber(
  value: number,
  lang: AppLanguage,
  maxFractionDigits = 2,
  minFractionDigits = 0,
): string {
  return new Intl.NumberFormat(getLocale(lang), {
    maximumFractionDigits: maxFractionDigits,
    minimumFractionDigits: minFractionDigits,
  }).format(value);
}

export function formatCredits(
  minor: MinorUnits,
  lang: AppLanguage,
  options: { signed?: boolean; showUnit?: boolean } = {},
): string {
  const credits = minorToCredits(minor);
  const abs = Math.abs(credits);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 1e-6;
  const formatted = formatNumber(abs, lang, hasFraction ? 2 : 0, hasFraction ? 2 : 0);
  const sign =
    minor < 0 ? '-' : options.signed && minor > 0 ? '+' : '';
  if (options.showUnit === false) {
    return `${sign}${formatted}`;
  }
  const unit = lang === 'th' ? 'เครดิตจำลอง' : 'credits';
  return `${sign}${formatted} ${unit}`;
}

export function formatPercent(ratio: number, lang: AppLanguage, decimals = 2): string {
  return `${formatNumber(ratio * 100, lang, decimals, decimals)}%`;
}

export function formatBaht(amount: number, lang: AppLanguage): string {
  const formatted = formatNumber(Math.round(amount), lang, 0, 0);
  return lang === 'th' ? `${formatted} บาท` : `${formatted} THB`;
}

export function formatDateTime(iso: string, lang: AppLanguage): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat(getLocale(lang), {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export type NetOutcomeKind = 'gain' | 'breakEven' | 'partialLoss' | 'totalLoss';

export interface FormattedNetOutcome {
  kind: NetOutcomeKind;
  netMinor: MinorUnits;
  primaryLabel: string;
  secondaryLabel: string | null;
}

/**
 * Formats a trial result strictly as a net amount.
 * A partial return (0 < payout < wager) is ALWAYS reported as a net loss.
 */
export function formatNetOutcome(
  payout: MinorUnits,
  wager: MinorUnits,
  lang: AppLanguage,
): FormattedNetOutcome {
  const netMinor = payout - wager;
  const absCredits = formatCredits(Math.abs(netMinor), lang, { showUnit: false });

  if (netMinor > 0) {
    return {
      kind: 'gain',
      netMinor,
      primaryLabel: lang === 'th' ? `กำไรสุทธิ +${absCredits}` : `Net gain +${absCredits}`,
      secondaryLabel: null,
    };
  }
  if (netMinor === 0) {
    return {
      kind: 'breakEven',
      netMinor: 0,
      primaryLabel: lang === 'th' ? 'เท่าทุน 0' : 'Break even 0',
      secondaryLabel: null,
    };
  }
  if (payout > 0) {
    return {
      kind: 'partialLoss',
      netMinor,
      primaryLabel: lang === 'th' ? `ขาดทุนสุทธิ -${absCredits}` : `Net loss -${absCredits}`,
      secondaryLabel:
        lang === 'th' ? 'ได้คืนบางส่วน แต่ยังขาดทุน' : 'Partial return, still a loss',
    };
  }
  return {
    kind: 'totalLoss',
    netMinor,
    primaryLabel: lang === 'th' ? `ขาดทุนสุทธิ -${absCredits}` : `Net loss -${absCredits}`,
    secondaryLabel: null,
  };
}
