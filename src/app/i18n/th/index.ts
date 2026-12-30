import { common } from './common';
import { nav } from './nav';
import { titles } from './titles';
import { behindTheGame } from './behindTheGame';
import { experimentHistory } from './experimentHistory';
import { experimentReport } from './experimentReport';
import { fairnessLab } from './fairnessLab';
import { financialImpact } from './financialImpact';
import { home } from './home';
import { knowledgeCenter } from './knowledgeCenter';
import { longTerm } from './longTerm';
import { casino } from './casino';
import { population } from './population';
import { psychologyLab } from './psychologyLab';
import { settings } from './settings';
import { shared } from './shared';
import { simulationLab } from './simulationLab';

export const th = {
  common,
  nav,
  titles,
  behindTheGame,
  experimentHistory,
  experimentReport,
  fairnessLab,
  financialImpact,
  home,
  knowledgeCenter,
  longTerm,
  casino,
  population,
  psychologyLab,
  settings,
  shared,
  simulationLab,
} as const;

/** Every other language must have the same keys, so a missing translation fails the type check. */
export type TranslationResources = {
  [N in keyof typeof th]: { [K in keyof (typeof th)[N]]: string };
};
