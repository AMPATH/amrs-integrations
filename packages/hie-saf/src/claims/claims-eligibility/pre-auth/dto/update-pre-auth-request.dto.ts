import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdatePreAuthRequestDto {
  /** Free string — stores local or HIE statuses (e.g. PENDING_DOCTOR_APPROVAL). */
  @ApiPropertyOptional()
  @IsOptional()
  @IsNotEmpty()
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  consentToken?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  orderNo?: string;
}
