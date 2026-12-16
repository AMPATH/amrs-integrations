import {
  BadRequestException,
  Body,
  Controller,
  Post,
  UseGuards,
} from '@nestjs/common';
import { OpenMrsAuthGuard } from '../../../auth/guards/openmrs-auth-guard/openmrs-auth.guard';
import { RecallClaimDto } from './types';
import { RecallClaimRequestDto } from '../claim-recall/dto/recall-claim-request.dto';
import { ClaimRecallService } from './claim-recall.service';

@UseGuards(OpenMrsAuthGuard)
@Controller('claim-recall')
export class ClaimRecallController {
  constructor(private readonly claimRecallService: ClaimRecallService) {}

  @Post()
  public recallClaim(@Body() body: RecallClaimRequestDto) {
    if (!body.consentToken) {
      throw new BadRequestException('Missing consent token');
    }
    const recallClaimDto: RecallClaimDto = {
      consent_token: body.consentToken,
    };

    return this.claimRecallService.recallClaim(
      recallClaimDto,
      body.locationUuid,
    );
  }
}
