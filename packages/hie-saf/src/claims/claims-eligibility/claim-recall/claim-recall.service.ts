import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HieHttpRequests } from '../../../hie-http-request/hie-http-requests';
import { ClaimsVisitReponse } from '../visit/types';
import { RecallClaimDto } from './types';

@Injectable()
export class ClaimRecallService {
  constructor(
    private readonly hieHttpRequests: HieHttpRequests,
    private readonly configService: ConfigService,
  ) {}
  async recallClaim(
    recallClaimDto: RecallClaimDto,
    locationUuid: string,
  ): Promise<ClaimsVisitReponse> {
    const baseUrl = this.configService.get<string>('HIE_CLIAMS_BASE_URL') ?? '';
    const recallClaimUrl = `${baseUrl}/api/v1/claims/lines/resubmit`;
    try {
      const response = await this.hieHttpRequests.sendPostRequest(
        recallClaimUrl,
        recallClaimDto,
        locationUuid,
      );
      const data = await response.json();
      return data ?? null;
    } catch (error) {
      Logger.error(error);
      throw new HttpException(
        'Error Recalling claim',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
