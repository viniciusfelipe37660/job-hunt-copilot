import { Test } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AdzunaClient } from './adzuna.client.js';

describe('AdzunaClient', () => {
  it(
    'returns mock results and never calls fetch when ADZUNA_APP_ID/KEY are unset',
    async () => {
      const fetchSpy = vi.fn();
      vi.stubGlobal('fetch', fetchSpy);
      const config = { get: vi.fn().mockReturnValue(undefined) };

      const module = await Test.createTestingModule({
        providers: [AdzunaClient, { provide: ConfigService, useValue: config }],
      }).compile();

      const client = module.get(AdzunaClient);
      const results = await client.search('desenvolvedor react');

      expect(results.length).toBeGreaterThan(0);
      expect(fetchSpy).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    },
    15_000,
  );
});
