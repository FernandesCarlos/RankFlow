import { resolveApiBaseUrl } from '../src/config/api';

describe('resolveApiBaseUrl', () => {
  it('uses local HTTP only during development when no URL is configured', () => {
    expect(resolveApiBaseUrl(undefined, true)).toBe('http://localhost:8000');
  });
  it('normalizes a configured HTTPS URL', () => {
    expect(resolveApiBaseUrl('https://api.example.com///', false)).toBe('https://api.example.com');
  });
  it('rejects missing URL in production', () => {
    expect(() => resolveApiBaseUrl(undefined, false)).toThrow(/Configure EXPO_PUBLIC_API_URL/);
  });
  it('rejects HTTP in production', () => {
    expect(() => resolveApiBaseUrl('http://api.example.com', false)).toThrow(/HTTPS/);
  });
  it('rejects credentials embedded in URL', () => {
    expect(() => resolveApiBaseUrl('https://user:secret@example.com', true)).toThrow(/credenciais/);
  });
  it('rejects invalid URL', () => {
    expect(() => resolveApiBaseUrl('not-a-url', true)).toThrow(/URL válida/);
  });
});
