import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsOptional, IsString, IsUrl, MaxLength, MinLength } from 'class-validator';

export const PAGE_KEYS = ['home', 'about', 'services', 'events', 'gallery', 'blog', 'contact'] as const;
export type PageKey = (typeof PAGE_KEYS)[number];

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() === '' ? undefined : value.trim()) : value;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class PageKeyParam {
  @IsIn(PAGE_KEYS) pageKey: PageKey;
}

export class UpdateSeoDto {
  @ApiProperty({ maxLength: 70 }) @Transform(trim) @IsString() @MinLength(10) @MaxLength(70) metaTitle: string;
  @ApiProperty({ maxLength: 170 }) @Transform(trim) @IsString() @MinLength(50) @MaxLength(170) metaDescription: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsUrl({ require_tld: false }) @MaxLength(1024) ogImageUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() noIndex?: boolean;
}
