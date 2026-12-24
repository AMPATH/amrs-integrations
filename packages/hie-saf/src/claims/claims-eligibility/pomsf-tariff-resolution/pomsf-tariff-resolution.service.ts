import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HieHttpRequests } from '../../../hie-http-request/hie-http-requests';
import { PomsfTariffResolutionDto } from './dto/pomsf-tariff-resolution.dto';
import { LocationFacilityHelper } from 'src/shared/utils/location-facility.helper';
@Injectable()
export class PomsfTariffResolutionService {
  constructor(
    private readonly hieHttpRequests: HieHttpRequests,
    private readonly configService: ConfigService,
    private readonly locationFacilityHelper: LocationFacilityHelper,
  ) {}
  async fetchPomsfTariffResolution(
    pomsfTariffResolutionDto: PomsfTariffResolutionDto,
  ): Promise<any> {
    const baseUrl = this.configService.get<string>('HIE_CLIAMS_BASE_URL') ?? '';
    const pomsfTariffResolutionUrl = `${baseUrl}/api/v1/benefits/pmf-tariffs/resolve`;
    const { locationUuid } = pomsfTariffResolutionDto;
    if (!locationUuid || locationUuid === 'undefined') {
      throw new HttpException(
        'locationUuid is required',
        HttpStatus.BAD_REQUEST,
      );
    }
    const facility =
      await this.locationFacilityHelper.getFacilityUsingLocationUuid(
        locationUuid,
      );
    if (!facility?.frCode) {
      throw new HttpException(
        `No facility FR code found for location ${locationUuid}`,
        HttpStatus.NOT_FOUND,
      );
    }
    try {
      const response = await this.hieHttpRequests.sendPostRequest(
        pomsfTariffResolutionUrl,
        { ...pomsfTariffResolutionDto, fr_code: facility.frCode },
        locationUuid,
      );
      const data = await response.json();
      return data;
    } catch (error) {
      Logger.error(error);
      throw new HttpException(
        'Error fetching Pomsf tariff resolution',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
