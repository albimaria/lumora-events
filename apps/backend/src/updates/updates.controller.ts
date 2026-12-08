import { Controller, Get, Header } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator.js';
import { UpdatesService } from './updates.service.js';

@ApiTags('Updates')
@Controller('updates')
export class UpdatesController {
  constructor(private readonly updates: UpdatesService) {}

  /** Tiny endpoint polled by open public pages; exempt from the general rate limit. */
  @Public()
  @SkipThrottle()
  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOkResponse({ schema: { example: { version: '1765190000000.12' } } })
  async get() {
    return { version: await this.updates.version() };
  }
}
