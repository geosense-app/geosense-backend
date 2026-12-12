import { Controller, Get, Header, Param, ParseIntPipe } from '@nestjs/common';
import { CapVonaService } from './vona.service.js';
import { CAP_CACHE_CONTROL, CAP_CONTENT_TYPE } from '../cap.types.js';
import { NoticeNumberPipe } from '../cap.pipes.js';

@Controller('cap/vona')
export class CapVonaController {
  constructor(private readonly service: CapVonaService) {}

  // Dideklarasikan sebelum ':noticeNumber' agar 'latest' tidak tertangkap sebagai notice.
  @Get('latest/:smithsonianId')
  @Header('Content-Type', CAP_CONTENT_TYPE)
  @Header('Cache-Control', CAP_CACHE_CONTROL.short)
  latest(@Param('smithsonianId', ParseIntPipe) smithsonianId: number) {
    return this.service.latest(String(smithsonianId));
  }

  @Get(':noticeNumber')
  @Header('Content-Type', CAP_CONTENT_TYPE)
  @Header('Cache-Control', CAP_CACHE_CONTROL.immutable)
  byNotice(@Param('noticeNumber', NoticeNumberPipe) noticeNumber: string) {
    return this.service.byNotice(noticeNumber);
  }
}
