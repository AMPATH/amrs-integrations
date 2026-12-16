import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

/**
 * Remove a doctor from an existing preauthorization.
 * @see https://hie-docs.dha.go.ke/docs/claims/process/preauths/removePreauthDoctor
 */
export class RemovePreauthDoctorDto {
  @ApiProperty({ example: 'K5HLPJVDNV' })
  @IsNotEmpty()
  @IsString()
  consent_token!: string;

  @ApiProperty({ example: 'SHA-18-005' })
  @IsNotEmpty()
  @IsString()
  intervention_code!: string;

  @ApiProperty({ example: 'A00000' })
  @IsNotEmpty()
  @IsString()
  practitioner_registration_number!: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  locationUuid!: string;
}
