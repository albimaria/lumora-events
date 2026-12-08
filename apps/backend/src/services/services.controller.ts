import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { ServicesService } from './services.service.js';
import { CreateServiceDto, UpdateServiceDto } from './services.dto.js';

@ApiTags('Services')
@Controller('services')
export class ServicesController {
  constructor(private readonly services: ServicesService) {}
  @Public() @Get() list() { return this.services.list(true); }
}

@ApiTags('Admin · Services')
@ApiCookieAuth()
@Controller('admin/services')
export class AdminServicesController {
  constructor(private readonly services: ServicesService) {}
  @Get() list() { return this.services.list(false); }
  @Get(':id') findOne(@Param('id') id: string) { return this.services.findOne(id); }
  @Post() create(@Body() dto: CreateServiceDto, @CurrentAdmin() a: AuthAdmin) { return this.services.create(dto, a.id); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateServiceDto, @CurrentAdmin() a: AuthAdmin) { return this.services.update(id, dto, a.id); }
  @Delete(':id') remove(@Param('id') id: string, @CurrentAdmin() a: AuthAdmin) { return this.services.remove(id, a.id); }
}
