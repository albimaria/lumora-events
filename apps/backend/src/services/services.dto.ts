import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { SLUG_PATTERN } from '../common/utils/slug.js';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() === '' ? null : value.trim()) : value;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateServiceDto {
  @ApiProperty() @Transform(trim) @IsString() @MinLength(3) @MaxLength(120) title: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @Matches(SLUG_PATTERN) @MaxLength(140) slug?: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(5) @MaxLength(200) tagline: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(20) @MaxLength(4000) description: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() @ArrayMaxSize(12) @IsString({ each: true }) @MaxLength(120, { each: true }) features?: string[];
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(50) icon?: string;
  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED'] }) @IsOptional() @IsIn(['DRAFT', 'PUBLISHED']) status?: 'DRAFT' | 'PUBLISHED';
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() imageId?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @Matches(/^(https?:\/\/|\/)\S+$/, { message: 'Image URL must be a full URL or a site path' }) @MaxLength(1024) imageUrl?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(250) imageAlt?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class UpdateServiceDto extends PartialType(CreateServiceDto) {}
