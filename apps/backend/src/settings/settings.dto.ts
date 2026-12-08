import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsEmail, IsOptional, IsString, IsUrl, MaxLength, ValidateNested } from 'class-validator';

const clean = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);
/** Blank social link = "not set" (the social object is stored whole, so omitting a key clears it). */
const optionalUrl = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() || undefined : value);

class SocialLinksDto {
  @IsOptional() @Transform(optionalUrl) @IsUrl({ protocols: ['https', 'http'], require_protocol: true }) instagram?: string;
  @IsOptional() @Transform(optionalUrl) @IsUrl({ protocols: ['https', 'http'], require_protocol: true }) facebook?: string;
  @IsOptional() @Transform(optionalUrl) @IsUrl({ protocols: ['https', 'http'], require_protocol: true }) linkedin?: string;
  @IsOptional() @Transform(optionalUrl) @IsUrl({ protocols: ['https', 'http'], require_protocol: true }) youtube?: string;
}

export class UpdateSettingsDto {
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsString() @MaxLength(80) siteName?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsString() @MaxLength(160) tagline?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsEmail() contactEmail?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsString() @MaxLength(30) contactPhone?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsString() @MaxLength(250) address?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(clean) @IsString() @MaxLength(120) officeHours?: string;
  @ApiPropertyOptional() @IsOptional() @ValidateNested() @Type(() => SocialLinksDto) social?: SocialLinksDto;
}
