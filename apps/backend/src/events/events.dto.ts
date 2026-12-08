import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import { IsBoolean, IsDate, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { SLUG_PATTERN } from '../common/utils/slug.js';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() === '' ? null : value.trim()) : value;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateEventDto {
  @ApiProperty() @Transform(trim) @IsString() @MinLength(3) @MaxLength(160) title: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @Matches(SLUG_PATTERN) @MaxLength(180) slug?: string;
  @ApiProperty({ example: 'Wedding' }) @Transform(trim) @IsString() @MaxLength(80) category: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(10) @MaxLength(300) summary: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(20) @MaxLength(5000) description: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(160) venue?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Date) @IsDate() eventDate?: Date;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() @Min(1) guestCount?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() featured?: boolean;
  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED'] }) @IsOptional() @IsIn(['DRAFT', 'PUBLISHED']) status?: 'DRAFT' | 'PUBLISHED';
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() imageId?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @Matches(/^(https?:\/\/|\/)\S+$/, { message: 'Image URL must be a full URL or a site path' }) @MaxLength(1024) imageUrl?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(250) imageAlt?: string;
  @ApiPropertyOptional() @IsOptional() @Type(() => Number) @IsInt() sortOrder?: number;
}

export class UpdateEventDto extends PartialType(CreateEventDto) {}

export class EventQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional() @IsOptional() @Transform(({ value }) => value === 'true' || value === true) @IsBoolean() featured?: boolean;
}
