import type { MessageTemplate } from '@/types'

/**
 * The languages the New Message Template dialog offers (Bnerd, 8 Dec 2026):
 * Arabic and English only.
 *
 * English is `en`, not `en_US`. The Portal sends its templates with
 * `language: 'ar' | 'en'` (from the student's locale), and wacrm passes
 * the caller's code to Meta as it is (resolveTemplateRow in
 * template-body.ts). Meta treats `en` and `en_US` as different
 * translations, so a template made as `en_US` would not match those
 * sends.
 *
 * Only the create dialog is limited. Templates synced from Meta in any
 * other language still list, edit and send as before.
 */
export const TEMPLATE_CREATE_LANGUAGES = [
  { code: 'ar', label: 'العربية' },
  { code: 'en', label: 'English' },
] as const

export type TemplateCreateLanguage = (typeof TEMPLATE_CREATE_LANGUAGES)[number]['code']

export const DEFAULT_TEMPLATE_LANGUAGE: TemplateCreateLanguage = 'ar'

/** Most Bnerd templates are Utility. Marketing needs opt-in and costs more. */
export const DEFAULT_TEMPLATE_CATEGORY: MessageTemplate['category'] = 'Utility'

/** The readable label for a code the dialog offers, or the code itself for any other language. */
export function templateLanguageLabel(code: string): string {
  return TEMPLATE_CREATE_LANGUAGES.find((language) => language.code === code)?.label ?? code
}
