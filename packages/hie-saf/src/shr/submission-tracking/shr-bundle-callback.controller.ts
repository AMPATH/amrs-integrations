import { timingSafeEqual } from 'crypto';
import {
  Body,
  Controller,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeController } from '@nestjs/swagger';
import { ShrSubmissionStore } from './shr-submission.store';

/**
 * `POST /callback/shr/bundles` — the `X-HIE-Callback` target DHA's middleware
 * calls once a submitted bundle has been processed. DHA documents it only as
 * "a POST endpoint that accepts both JSON and FHIR (`application/fhir+json`)
 * bodies"; the payload shape is undocumented, so the body is dumped verbatim
 * to `shr_bundle_callback` and correlated to its submission best effort.
 *
 * Like the claims callbacks this is called by DHA, not by a logged-in user. If
 * `SHR_CALLBACK_TOKEN` is set, the URL sent in `X-HIE-Callback` carries it as
 * `?token=` and calls without it are refused.
 */
@ApiExcludeController()
@Controller('callback/shr')
export class ShrBundleCallbackController {
  constructor(
    private readonly submissionStore: ShrSubmissionStore,
    private readonly configService: ConfigService,
  ) {}

  @Post('bundles')
  @HttpCode(HttpStatus.OK)
  async bundleProcessed(
    @Body() payload: unknown,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Query('token') token?: string,
  ) {
    this.assertToken(token);
    const callback = await this.submissionStore.recordCallback(
      payload,
      headers,
    );
    return { received: true, id: callback.id };
  }

  private assertToken(token: string | undefined): void {
    const expected = this.configService.get<string>('SHR_CALLBACK_TOKEN');
    if (!expected) {
      return;
    }
    const given = Buffer.from(token ?? '');
    const wanted = Buffer.from(expected);
    if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) {
      throw new UnauthorizedException('Invalid callback token');
    }
  }
}
