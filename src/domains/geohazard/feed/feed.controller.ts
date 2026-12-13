import { Controller, Get, Query } from '@nestjs/common';
import { FeedService } from './feed.service.js';
import { FeedQueryDto } from './feed.dto.js';

/** GET /geohazard/feed?date=YYYY-MM-DD&category=semua|gempa|gunung|longsor&page=1 */
@Controller('geohazard/feed')
export class FeedController {
  constructor(private readonly service: FeedService) {}

  @Get()
  feed(@Query() q: FeedQueryDto) {
    return this.service.feed(q);
  }
}
