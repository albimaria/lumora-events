import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { SettingsService } from './settings.service.js';
import { UpdateSettingsDto } from './settings.dto.js';

@ApiTags('Settings')
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}
  @Public() @Get() get() { return this.settings.get(); }
}

@ApiTags('Admin · Settings')
@ApiCookieAuth()
@Controller('admin/settings')
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}
  @Patch()
  @Roles('SUPER_ADMIN')
  update(@Body() dto: UpdateSettingsDto, @CurrentAdmin() a: AuthAdmin) { return this.settings.update(dto, a.id); }
}
