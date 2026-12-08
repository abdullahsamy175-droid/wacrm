import { describe, expect, it } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

import { resolveTemplateRow } from './template-body';
import {
  DEFAULT_TEMPLATE_CATEGORY,
  DEFAULT_TEMPLATE_LANGUAGE,
  TEMPLATE_CREATE_LANGUAGES,
  templateLanguageLabel,
} from './template-languages';

function dbReturning(rows: unknown[]): SupabaseClient {
  const builder = {
    select: () => builder,
    eq: () => builder,
    then: (resolve: (r: { data: unknown[] }) => unknown) => resolve({ data: rows }),
  };
  return { from: () => builder } as unknown as SupabaseClient;
}

describe('New Message Template languages', () => {
  it('offers only Arabic and English, with readable labels over the codes', () => {
    expect(TEMPLATE_CREATE_LANGUAGES).toEqual([
      { code: 'ar', label: 'العربية' },
      { code: 'en', label: 'English' },
    ]);
  });

  it("uses 'en', the code the Portal sends, never 'en_US'", () => {
    const codes = TEMPLATE_CREATE_LANGUAGES.map((language) => language.code);
    expect(codes).toContain('en');
    expect(codes).not.toContain('en_US');
  });

  it('defaults to Arabic and Utility', () => {
    expect(DEFAULT_TEMPLATE_LANGUAGE).toBe('ar');
    expect(DEFAULT_TEMPLATE_CATEGORY).toBe('Utility');
  });

  it("shows any other language's code as it is (synced templates)", () => {
    expect(templateLanguageLabel('ar')).toBe('العربية');
    expect(templateLanguageLabel('en')).toBe('English');
    expect(templateLanguageLabel('en_US')).toBe('en_US');
    expect(templateLanguageLabel('es')).toBe('es');
  });

  it("a template made here as 'en' is the one a Portal 'en' send resolves and sends", async () => {
    const resolved = await resolveTemplateRow(
      dbReturning([
        { user_id: 'u-1', id: 't-us', name: 'welcome', category: 'Utility', language: 'en_US', body_text: 'Hi {{1}}' },
        { user_id: 'u-1', id: 't-en', name: 'welcome', category: 'Utility', language: 'en', body_text: 'Hi {{1}}' },
        { user_id: 'u-1', id: 't-ar', name: 'welcome', category: 'Utility', language: 'ar', body_text: 'أهلاً {{1}}' },
      ]),
      'acct-1',
      'welcome',
      'en'
    );
    expect(resolved.row?.id).toBe('t-en');
    expect(resolved.language).toBe('en');

    const arabic = await resolveTemplateRow(
      dbReturning([{ user_id: 'u-1', id: 't-ar', name: 'welcome', category: 'Utility', language: 'ar', body_text: 'أهلاً {{1}}' }]),
      'acct-1',
      'welcome',
      'ar'
    );
    expect(arabic.row?.id).toBe('t-ar');
    expect(arabic.language).toBe('ar');
  });
});
