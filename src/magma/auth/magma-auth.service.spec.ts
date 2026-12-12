import { Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MagmaAuthService } from './magma-auth.service.js';

describe('MagmaAuthService', () => {
  let module: TestingModule;
  let post: ReturnType<typeof vi.fn>;
  let loggedError: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    post = vi.fn();
    module = await Test.createTestingModule({
      providers: [
        MagmaAuthService,
        { provide: ConfigService, useValue: { getOrThrow: vi.fn() } },
        { provide: HttpService, useValue: { post } },
      ],
    }).compile();
    loggedError = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  afterEach(async () => {
    await module.close();
    vi.restoreAllMocks();
  });

  it('uses the relative login path and logs only safe error metadata', async () => {
    post.mockReturnValue(
      throwError(() => ({
        code: 'ERR_BAD_REQUEST',
        message: 'upstream response details must not be logged',
        response: {
          status: 401,
          data: { message: 'upstream response details must not be logged' },
        },
      })),
    );

    await expect(module.get(MagmaAuthService).getToken()).rejects.toThrow(
      'Kredensial MAGMA tidak valid (401).',
    );

    expect(post).toHaveBeenCalledWith(
      '/api/login/stakeholder',
      null,
      expect.any(Object),
    );
    expect(loggedError).toHaveBeenCalledTimes(1);
    expect(loggedError.mock.calls[0]?.[0]).toContain(
      'status=401 code=ERR_BAD_REQUEST path=/api/login/stakeholder',
    );
    expect(String(loggedError.mock.calls[0]?.[0])).not.toContain(
      'upstream response details',
    );
  });
});
