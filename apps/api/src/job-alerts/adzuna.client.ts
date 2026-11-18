import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface AdzunaJobResult {
  externalId: string;
  title: string;
  company: string | null;
  url: string;
  description: string;
}

interface AdzunaApiResponse {
  results: Array<{
    id: string;
    title: string;
    company?: { display_name?: string };
    redirect_url: string;
    description: string;
  }>;
}

const MOCK_RESULTS: AdzunaJobResult[] = [
  {
    externalId: 'mock-1',
    title: 'Desenvolvedor Full Stack React/Node.js',
    company: 'Mock Tech Ltda',
    url: 'https://example.com/vagas/mock-1',
    description:
      'Buscamos desenvolvedor com experiência em React, Node.js, TypeScript, PostgreSQL e Docker para atuar em squad ágil em Vitória/ES.',
  },
  {
    externalId: 'mock-2',
    title: 'Backend Engineer - NestJS (Remoto)',
    company: 'Mock Labs',
    url: 'https://example.com/vagas/mock-2',
    description:
      'Vaga 100% remota para engenheiro backend com NestJS, Prisma, PostgreSQL e experiência com Terraform e CI/CD (GitHub Actions).',
  },
  {
    externalId: 'mock-3',
    title: 'Analista de Suporte',
    company: 'Mock Corp',
    url: 'https://example.com/vagas/mock-3',
    description: 'Atendimento ao cliente, pacote Office e boa comunicação.',
  },
];

@Injectable()
export class AdzunaClient {
  private readonly logger = new Logger(AdzunaClient.name);
  private readonly appId?: string;
  private readonly appKey?: string;
  private readonly enabled: boolean;

  constructor(private readonly config: ConfigService) {
    this.appId = this.config.get<string>('ADZUNA_APP_ID');
    this.appKey = this.config.get<string>('ADZUNA_APP_KEY');
    this.enabled = Boolean(this.appId && this.appKey);
  }

  async search(keywords: string, location?: string): Promise<AdzunaJobResult[]> {
    if (!this.enabled) {
      return MOCK_RESULTS;
    }

    const whereParam = location ? `&where=${encodeURIComponent(location)}` : '';
    const url =
      `https://api.adzuna.com/v1/api/jobs/br/search/1` +
      `?app_id=${this.appId}&app_key=${this.appKey}` +
      `&what=${encodeURIComponent(keywords)}${whereParam}&content-type=application/json&results_per_page=20`;

    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
      if (!response.ok) {
        this.logger.warn(`Adzuna search failed with status ${response.status}`);
        return [];
      }
      const data = (await response.json()) as AdzunaApiResponse;
      return data.results.map((result) => ({
        externalId: result.id,
        title: result.title,
        company: result.company?.display_name ?? null,
        url: result.redirect_url,
        description: result.description,
      }));
    } catch (error) {
      this.logger.warn(`Adzuna search errored: ${(error as Error).message}`);
      return [];
    }
  }
}
