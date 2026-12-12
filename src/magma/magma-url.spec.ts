import axios from 'axios';
import { configuration } from '../config/configuration.js';
import { EARTHQUAKE_ENDPOINTS } from '../domains/geohazard/earthquake/earthquake.endpoints.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

describe('MAGMA URL composition', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('joins auth and latest earthquake paths to the base URL without a duplicate api segment', () => {
    vi.stubEnv('MAGMA_BASE_URL', 'https://vsi.esdm.go.id/data/');

    const client = axios.create({ baseURL: configuration().magma.baseUrl });

    expect(client.getUri({ url: '/api/login/stakeholder' })).toBe(
      'https://vsi.esdm.go.id/data/api/login/stakeholder',
    );
    expect(client.getUri({ url: EARTHQUAKE_ENDPOINTS.latest })).toBe(
      'https://vsi.esdm.go.id/data/api/v2/earthquake-tsunami/latest',
    );
  });
});
