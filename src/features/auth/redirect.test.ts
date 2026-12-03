import { getSafeRedirect } from '@/features/auth/redirect';

describe('getSafeRedirect', () => {
  it('returns the original location (path, search and hash) from router state', () => {
    expect(getSafeRedirect({ from: { pathname: '/checkout', search: '?step=2', hash: '#pay' } })).toBe(
      '/checkout?step=2#pay',
    );
  });

  it('accepts a plain relative path string', () => {
    expect(getSafeRedirect({ from: '/orders/9' })).toBe('/orders/9');
  });

  it.each([
    ['no state', undefined],
    ['null state', null],
    ['a state without from', {}],
    ['a non-string pathname', { from: { pathname: 42 } }],
    ['an absolute URL', { from: 'https://evil.example/phish' }],
    ['a protocol-relative URL', { from: '//evil.example' }],
    ['a backslash host trick', { from: '/\\evil.example' }],
    ['a tab-hidden host', { from: '/\t/evil.example' }],
    ['a javascript: URL', { from: 'javascript:alert(1)' }],
    ['a non-rooted path', { from: 'orders' }],
    ['a pathname that is protocol-relative', { from: { pathname: '//evil.example' } }],
  ])('falls back to / for %s', (_label, state) => {
    expect(getSafeRedirect(state)).toBe('/');
  });

  it('never redirects back to the login or register pages', () => {
    expect(getSafeRedirect({ from: { pathname: '/login' } })).toBe('/');
    expect(getSafeRedirect({ from: { pathname: '/register', search: '?x=1' } })).toBe('/');
  });
});
