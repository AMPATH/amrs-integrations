import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { PomsfTariffResolutionDto } from './dto/pomsf-tariff-resolution.dto';
import { OpenMrsAuthGuard } from '../../../auth/guards/openmrs-auth-guard/openmrs-auth.guard';
import { PomsfTariffResolutionService } from './pomsf-tariff-resolution.service';

@UseGuards(OpenMrsAuthGuard)
@Controller('pomsf-tariff-resolution')
export class PomsfTariffResolutionController {
  constructor(
    private readonly pomsfTariffResolutionService: PomsfTariffResolutionService,
  ) {}
  @Post()
  fetchPomsfTariffResolution(@Body() body: PomsfTariffResolutionDto) {
    return this.pomsfTariffResolutionService.fetchPomsfTariffResolution(body);
  }
}
