import { Controller, Get, Header, Param, ParseUUIDPipe } from '@nestjs/common';
import { CapVenService } from './ven.service.js';
import { CAP_CACHE_CONTROL, CAP_CONTENT_TYPE } from '../cap.types.js';

@Controller('cap/ven')
export class CapVenController {
  constructor(private readonly service: CapVenService) {}

  @Get(':uuid')
  @Header('Content-Type', CAP_CONTENT_TYPE)
  @Header('Cache-Control', CAP_CACHE_CONTROL.immutable)
  byUuid(@Param('uuid', new ParseUUIDPipe()) uuid: string) {
    return this.service.byUuid(uuid);
  }
}
