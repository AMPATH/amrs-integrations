import { openMrsBaseUrl } from './openmrs-base-url';

const configWith = (value: string | undefined) =>
  ({ get: () => value }) as never;

describe('openMrsBaseUrl', () => {
  it.each([
    ['amrs.example.org', 'https://amrs.example.org'],
    ['https://amrs.example.org', 'https://amrs.example.org'],
    // The reported failure: "https://http://…" resolved a host named "http".
    ['http://amrs.example.org', 'http://amrs.example.org'],
    ['http://10.50.80.5:8080/', 'http://10.50.80.5:8080'],
    ['  amrs.example.org//  ', 'https://amrs.example.org'],
  ])('%s → %s', (value, expected) => {
    expect(openMrsBaseUrl(configWith(value))).toBe(expected);
  });
});
