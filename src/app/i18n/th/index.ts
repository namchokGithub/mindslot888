import { common } from './common';
import { nav } from './nav';

export const th = {
  common,
  nav,
} as const;

export type TranslationResources = {
  common: { [K in keyof typeof common]: string };
  nav: { [K in keyof typeof nav]: string };
};
