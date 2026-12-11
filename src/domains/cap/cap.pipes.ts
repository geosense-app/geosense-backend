import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/** Notice Number VONA, contoh `2026SMR1417` (alfanumerik saja). */
@Injectable()
export class NoticeNumberPipe implements PipeTransform<string, string> {
  transform(value: string): string {
    if (!/^[A-Za-z0-9]{4,32}$/.test(value)) {
      throw new BadRequestException('noticeNumber tidak valid (contoh: 2026SMR1417)');
    }
    return value;
  }
}
