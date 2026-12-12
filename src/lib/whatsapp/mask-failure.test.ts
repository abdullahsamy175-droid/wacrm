import { describe, expect, it } from 'vitest';

import { maskFailureText } from './mask-failure';

describe('maskFailureText (Bnerd)', () => {
  it('hides web links and runs of 4 or more digits', () => {
    expect(maskFailureText('Code 482913 at https://x.example/a?t=1 or www.x.example/b for +201012345678')).toBe(
      'Code [redacted] at [redacted] or [redacted] for +[redacted]'
    );
  });

  it("keeps Meta's ordinary wording and short numbers", () => {
    const text = 'Message failed to send because more than 24 hours have passed since the customer last replied.';
    expect(maskFailureText(text)).toBe(text);
  });

  it('passes null through', () => {
    expect(maskFailureText(null)).toBeNull();
  });
});
