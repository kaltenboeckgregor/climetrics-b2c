/**
 * Lightweight i18n utility for Climenario.
 *
 * Usage:
 *   import { useTranslation } from "@/lib/i18n";
 *   const { t } = useTranslation();
 *   t("nav.dashboard")           // → "Dashboard"
 *   t("gamification.weekly_progress", { xp: 120 }) // → "Weekly progress: 120/300 XP"
 *
 * To add full language switching: wrap the app in a LocaleContext that stores
 * the active locale, then pass it to useTranslation(). The translation files
 * (src/locales/en.json, src/locales/de.json) are already in place.
 */

import en from "@/locales/en.json";
import de from "@/locales/de.json";

export type Locale = "en" | "de";

type NestedRecord = { [key: string]: string | NestedRecord };

const TRANSLATIONS: Record<Locale, NestedRecord> = {
  en: en as NestedRecord,
  de: de as NestedRecord,
};

/** Resolve a dot-notation key (e.g. "nav.dashboard") from a nested object. */
function resolve(obj: NestedRecord, key: string): string {
  const parts = key.split(".");
  let current: string | NestedRecord = obj;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return key;
    current = (current as NestedRecord)[part];
  }
  return typeof current === "string" ? current : key;
}

/** Interpolate {var} placeholders: t("key", { count: 3 }) → "3 items" */
function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return Object.entries(vars).reduce(
    (acc, [k, v]) => acc.replace(`{${k}}`, String(v)),
    text
  );
}

/**
 * Returns a translate function for the given locale.
 * Falls back to English for any missing key.
 */
export function getTranslator(locale: Locale = "en") {
  const primary = TRANSLATIONS[locale] ?? TRANSLATIONS.en;
  const fallback = TRANSLATIONS.en;

  return function t(key: string, vars?: Record<string, string | number>): string {
    const text = resolve(primary, key) !== key
      ? resolve(primary, key)
      : resolve(fallback, key);
    return interpolate(text, vars);
  };
}

/**
 * React hook — use inside any client component.
 * Language is currently fixed to "en". When a LocaleContext is added,
 * replace the default argument with the context value.
 */
export function useTranslation(locale: Locale = "en") {
  const t = getTranslator(locale);
  return { t, locale };
}
