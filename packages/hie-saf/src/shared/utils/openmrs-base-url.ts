import type { ConfigService } from '@nestjs/config';

/**
 * The AMRS OpenMRS origin from `AMRS_BASE_URL`, scheme included and no
 * trailing slash — e.g. `https://amrs.example.org`.
 *
 * Deployments set the variable both as a bare host (`amrs.example.org`) and as
 * a full URL (`http://amrs.example.org`); prefixing `https://` blindly turns
 * the latter into `https://http://…`, which fails DNS on a host named "http".
 * A bare host defaults to https.
 */
export function openMrsBaseUrl(configService: ConfigService): string {
  const base = (configService.get<string>('AMRS_BASE_URL') ?? '').trim();
  const withScheme = /^https?:\/\//i.test(base) ? base : `https://${base}`;
  return withScheme.replace(/\/+$/, '');
}
