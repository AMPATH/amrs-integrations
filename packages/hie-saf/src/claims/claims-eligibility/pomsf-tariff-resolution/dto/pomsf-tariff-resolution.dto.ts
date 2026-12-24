import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class PomsfTariffResolutionDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString({ each: true })
  intervention_codes!: string[];

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  hcw_identifier_type!: string;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  hcw_identifier!: string;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  hcw_regulator!: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  locationUuid!: string;
}
