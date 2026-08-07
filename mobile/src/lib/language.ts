import type { Language } from "./storage";

/**
 * The reply is often listened to rather than read, so the language the user
 * picked has to reach the model. A Roman-Urdu voice reading English text is
 * worse than either done properly.
 *
 * "auto" appends nothing: the personas already say to match whatever the user
 * wrote in, and an explicit rule on top of that just fights with itself.
 */
export const LANGUAGE_RULE: Record<Language, string> = {
  auto: "",
  en: `
## Language
Reply in English, whatever language the user writes in.
`.trim(),
  ur: `
## Language
Reply in Roman Urdu — Urdu written in the Latin alphabet, the way people
actually type it in chat. Not Arabic script, and not English. Keep technical
terms, names and numbers in English; there is no point translating those.
Your reply may be read aloud, so write how you would speak.
`.trim(),
};

export function buildSystem(persona: string, language: Language): string {
  const rule = LANGUAGE_RULE[language];
  return rule ? `${persona}\n\n${rule}` : persona;
}
