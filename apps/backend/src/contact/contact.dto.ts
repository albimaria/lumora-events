import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PaginationQueryDto } from '../common/dto/pagination.dto.js';

const clean = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? (value.trim() === '' ? undefined : value.trim()) : value;
/** Required fields keep "" so the friendly MinLength message is the one reported. */
const trim = ({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value);

export class CreateContactDto {
  @ApiProperty() @Transform(trim) @IsString() @MinLength(2, { message: 'Please enter your name' }) @MaxLength(100) name: string;
  @ApiProperty() @Transform(trim) @IsEmail({}, { message: 'Enter a valid email address' }) @MaxLength(160) email: string;
  @ApiPropertyOptional() @Transform(clean) @IsOptional() @Matches(/^[+()\d\s-]{7,20}$/, { message: 'Enter a valid phone number' }) phone?: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(3, { message: 'Please add a subject' }) @MaxLength(160) subject: string;
  @ApiProperty() @Transform(trim) @IsString() @MinLength(10, { message: 'Message should be at least 10 characters' }) @MaxLength(5000) message: string;
  /** Honeypot: real users never see or fill this field. */
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(200) website?: string;
}

export class ContactQueryDto extends PaginationQueryDto {
  @IsOptional() @Transform(({ value }) => (value === 'true' ? true : value === 'false' ? false : value)) @IsBoolean() isRead?: boolean;
}

export class UpdateContactDto {
  @ApiProperty() @IsBoolean() isRead: boolean;
}
