import { Body, Controller, Delete, Get, HttpCode, Ip, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { ContactService } from './contact.service.js';
import { ContactQueryDto, CreateContactDto, UpdateContactDto } from './contact.dto.js';

@ApiTags('Contact')
@Controller('contact')
export class ContactController {
  constructor(private readonly contact: ContactService) {}

  @Public()
  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 10 * 60_000 } })
  @ApiOperation({ summary: 'Submit the public contact form (rate limited)' })
  create(@Body() dto: CreateContactDto, @Ip() ip: string) {
    return this.contact.create(dto, ip);
  }
}

@ApiTags('Admin · Contact')
@ApiCookieAuth()
@Controller('admin/contact')
export class AdminContactController {
  constructor(private readonly contact: ContactService) {}
  @Get() list(@Query() q: ContactQueryDto) { return this.contact.list(q); }
  @Patch(':id') setRead(@Param('id') id: string, @Body() dto: UpdateContactDto) { return this.contact.setRead(id, dto.isRead); }
  @Delete(':id') remove(@Param('id') id: string, @CurrentAdmin() a: AuthAdmin) { return this.contact.remove(id, a.id); }
}
