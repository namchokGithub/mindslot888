import { i18n, initI18n, type AppLanguage } from './setup';
import type { th } from './th';

type Resources = typeof th;

type MessageKey = {
  [N in keyof Resources & string]: `${N}:${keyof Resources[N] & string}`;
}[keyof Resources & string];

type MessageText<K extends MessageKey> = K extends `${infer N}:${infer M}`
  ? N extends keyof Resources
    ? M extends keyof Resources[N]
      ? Resources[N][M]
      : never
    : never
  : never;

type ParamNames<S> = S extends `${string}{{${infer P}}}${infer Rest}`
  ? P | ParamNames<Rest>
  : never;

type MessageArgs<K extends MessageKey> = [ParamNames<MessageText<K>>] extends [never]
  ? []
  : [params: Record<ParamNames<MessageText<K>>, string | number>];

export type Messages = <K extends MessageKey>(key: K, ...args: MessageArgs<K>) => string;

const cache = new Map<AppLanguage, Messages>();

/**
 * Returns the typed text lookup for one language. An unknown key or a missing parameter fails the
 * type check. The function is stable for each language, so it is safe in hook dependency lists.
 */
export function getMessages(lang: AppLanguage): Messages {
  const cached = cache.get(lang);
  if (cached) return cached;
  if (!i18n.isInitialized) {
    initI18n(lang);
  }
  const translate = i18n.getFixedT(lang) as unknown as (
    key: string,
    params?: Record<string, string | number>,
  ) => string;
  const messages: Messages = (key, ...args) => translate(key, args[0]);
  cache.set(lang, messages);
  return messages;
}
