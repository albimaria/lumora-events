import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { ApiCookieAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { SeoService } from './seo.service.js';
import { PageKeyParam, UpdateSeoDto } from './seo.dto.js';

@ApiTags('SEO')
@Controller('seo')
export class SeoController {
  constructor(private readonly seo: SeoService) {}
  @Public() @Get() all() { return this.seo.all(); }
  @Public() @Get('sitemap') @ApiOperation({ summary: 'Published URLs for sitemap.xml' }) sitemap() { return this.seo.sitemap(); }
  @Public() @Get(':pageKey') one(@Param() p: PageKeyParam) { return this.seo.one(p.pageKey); }
}

@ApiTags('Admin · SEO')
@ApiCookieAuth()
@Controller('admin/seo')
export class AdminSeoController {
  constructor(private readonly seo: SeoService) {}
  @Patch(':pageKey')
  update(@Param() p: PageKeyParam, @Body() dto: UpdateSeoDto, @CurrentAdmin() a: AuthAdmin) {
    return this.seo.update(p.pageKey, dto, a.id);
  }
}
