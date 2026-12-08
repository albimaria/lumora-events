import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDate,
  IsIn,
  IsOptional,
  IsString,
  IsUrl,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';
import { SLUG_PATTERN } from '../common/utils/slug.js';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() === '' ? null : value.trim()) : value;
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateBlogDto {
  @ApiProperty({ maxLength: 160 })
  @Transform(trim)
  @IsString()
  @MinLength(5)
  @MaxLength(160)
  title: string;

  @ApiPropertyOptional({ description: 'Lowercase words separated by hyphens; generated from the title if omitted' })
  @Transform(clean)
  @IsOptional()
  @Matches(SLUG_PATTERN, { message: 'Slug may only contain lowercase letters, numbers and single hyphens' })
  @MaxLength(180)
  slug?: string;

  @ApiProperty()
  @Transform(trim)
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  authorName: string;

  @ApiProperty({ maxLength: 300, description: 'Shown on the blog card' })
  @Transform(trim)
  @IsString()
  @MinLength(20)
  @MaxLength(300)
  excerpt: string;

  @ApiProperty({ description: 'HTML from the editor; sanitised on save' })
  @IsString()
  @MinLength(20)
  @MaxLength(200_000)
  content: string;

  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() featuredImageId?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(250) featuredImageAlt?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() categoryId?: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(10)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tags?: string[];

  @ApiPropertyOptional({ maxLength: 70 }) @Transform(clean) @IsOptional() @IsString() @MaxLength(70) metaTitle?: string;
  @ApiPropertyOptional({ maxLength: 170 }) @Transform(clean) @IsOptional() @IsString() @MaxLength(170) metaDescription?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(80) focusKeyword?: string;

  @ApiPropertyOptional()
  @Transform(clean)
  @IsOptional()
  @IsUrl({ require_protocol: true, require_tld: false }, { message: 'Canonical URL must be a full URL' })
  @MaxLength(500)
  canonicalUrl?: string;

  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(100) ogTitle?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() @MaxLength(200) ogDescription?: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @IsString() ogImageId?: string;

  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED', 'SCHEDULED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'SCHEDULED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';

  @ApiPropertyOptional({ description: 'Publication date; required in the future for SCHEDULED' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  publishedAt?: Date;
}

export class UpdateBlogDto extends PartialType(CreateBlogDto) {}

export class BlogQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({ description: 'Category slug' }) @IsOptional() @IsString() category?: string;
  @ApiPropertyOptional({ description: 'Tag slug' }) @IsOptional() @IsString() tag?: string;
}

export class AdminBlogQueryDto extends BlogQueryDto {
  @ApiPropertyOptional({ enum: ['DRAFT', 'PUBLISHED', 'SCHEDULED'] })
  @IsOptional()
  @IsIn(['DRAFT', 'PUBLISHED', 'SCHEDULED'])
  status?: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
}

export class SlugCheckDto {
  @IsString() @MaxLength(180) slug: string;
  @IsOptional() @IsString() excludeId?: string;
}

export class CreateBlogCategoryDto {
  @ApiProperty() @Transform(trim) @IsString() @MinLength(2) @MaxLength(60) name: string;
}
