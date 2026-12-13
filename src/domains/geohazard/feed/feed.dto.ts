import { Transform } from 'class-transformer';
import { IsIn, IsOptional, Matches } from 'class-validator';
import { DATE_RE, Page1QueryDto, emptyToUndefined } from '../common/geohazard.dto.js';
import { FEED_CATEGORIES, type FeedCategoryKey } from './feed.types.js';

export class FeedQueryDto extends Page1QueryDto {
  /** Tanggal WIB (YYYY-MM-DD). Default: hari ini (WIB). */
  @IsOptional() @Transform(emptyToUndefined)
  @Matches(DATE_RE, { message: 'date harus berformat YYYY-MM-DD' })
  date?: string;

  /** Default: semua. */
  @IsOptional() @Transform(emptyToUndefined)
  @IsIn(FEED_CATEGORIES, { message: `category harus salah satu dari: ${FEED_CATEGORIES.join(', ')}` })
  category?: FeedCategoryKey;
}
