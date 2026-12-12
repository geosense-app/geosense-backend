import { Controller, Get, Header } from '@nestjs/common';
import { FeedService } from './feed.service.js';
import { CAP_ATOM_CONTENT_TYPE, CAP_CACHE_CONTROL } from '../cap.types.js';

@Controller('cap/feed')
export class FeedController {
  constructor(private readonly service: FeedService) {}

  @Get()
  @Header('Content-Type', CAP_ATOM_CONTENT_TYPE)
  @Header('Cache-Control', CAP_CACHE_CONTROL.short)
  feed() {
    return this.service.feed();
  }
}
