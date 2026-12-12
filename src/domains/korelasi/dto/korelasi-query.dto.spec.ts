import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { KorelasiQueryDto } from './korelasi-query.dto.js';

describe('KorelasiQueryDto validation', () => {
  const validationPipe = new ValidationPipe({
    transform: true,
    whitelist: true,
    forbidNonWhitelisted: true,
  });
  const metadata = { type: 'query' as const, metatype: KorelasiQueryDto };

  it('accepts coordinates as numbers and allows both coordinates to be omitted', async () => {
    const parsed = await validationPipe.transform(
      { lat: '-90', lon: '180' },
      metadata,
    );
    const omitted = await validationPipe.transform({}, metadata);

    expect(parsed).toMatchObject({ lat: -90, lon: 180 });
    expect(omitted).toBeInstanceOf(KorelasiQueryDto);
    expect((omitted as KorelasiQueryDto).lat).toBeUndefined();
    expect((omitted as KorelasiQueryDto).lon).toBeUndefined();
  });

  it.each([
    [{ lat: '90.01', lon: '0' }],
    [{ lat: '0', lon: '-180.01' }],
    [{ lat: '1' }],
    [{ lon: '1' }],
    [{ lat: '', lon: '0' }],
    [{ lat: 'not-a-number', lon: '0' }],
  ])('rejects invalid or incomplete coordinates %j', async (query) => {
    await expect(
      validationPipe.transform(query, metadata),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
