import { Body, Controller, Delete, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiTags } from '@nestjs/swagger';
import { Public } from '../common/decorators/public.decorator.js';
import { CurrentAdmin, type AuthAdmin } from '../common/decorators/current-admin.decorator.js';
import { EventsService } from './events.service.js';
import { CreateEventDto, EventQueryDto, UpdateEventDto } from './events.dto.js';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}
  @Public() @Get() list(@Query() q: EventQueryDto) { return this.events.list(q, true); }
  @Public() @Get('categories') categories() { return this.events.categories(); }
  @Public() @Get(':slug') findOne(@Param('slug') slug: string) { return this.events.findOne(slug, true); }
}

@ApiTags('Admin · Events')
@ApiCookieAuth()
@Controller('admin/events')
export class AdminEventsController {
  constructor(private readonly events: EventsService) {}
  @Get() list(@Query() q: EventQueryDto) { return this.events.list(q, false); }
  @Get(':id') findOne(@Param('id') id: string) { return this.events.findOne(id, false); }
  @Post() create(@Body() dto: CreateEventDto, @CurrentAdmin() a: AuthAdmin) { return this.events.create(dto, a.id); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateEventDto, @CurrentAdmin() a: AuthAdmin) { return this.events.update(id, dto, a.id); }
  @Delete(':id') remove(@Param('id') id: string, @CurrentAdmin() a: AuthAdmin) { return this.events.remove(id, a.id); }
}
