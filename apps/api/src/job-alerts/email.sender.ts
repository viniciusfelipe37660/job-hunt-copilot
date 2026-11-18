import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface NotifiableJob {
  title: string;
  company: string | null;
  url: string;
  matchScore: number;
}

@Injectable()
export class EmailSender {
  private readonly logger = new Logger(EmailSender.name);
  private readonly apiKey?: string;
  private readonly notifyEmailOverride?: string;
  private readonly enabled: boolean;

  constructor(private readonly config: ConfigService) {
    this.apiKey = this.config.get<string>('RESEND_API_KEY');
    this.notifyEmailOverride = this.config.get<string>('JOB_ALERT_NOTIFY_EMAIL');
    this.enabled = Boolean(this.apiKey);
  }

  async sendNewMatchesEmail(userEmail: string, jobs: NotifiableJob[]): Promise<void> {
    const to = this.notifyEmailOverride || userEmail;

    if (!this.enabled) {
      this.logger.log(
        `[MOCK] Would send ${jobs.length} new job match(es) to ${to}: ${jobs.map((j) => j.title).join(', ')}`,
      );
      return;
    }

    const html = `<p>Encontramos ${jobs.length} vaga(s) nova(s) com pelo menos 50% de match com suas skills:</p><ul>${jobs
      .map(
        (job) =>
          `<li>${job.title}${job.company ? ` — ${job.company}` : ''} (${Math.round(job.matchScore * 100)}%) — <a href="${job.url}">Ver vaga</a></li>`,
      )
      .join('')}</ul>`;

    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: 'onboarding@resend.dev',
          to,
          subject: `${jobs.length} nova(s) vaga(s) encontrada(s) — Job Hunt Copilot`,
          html,
        }),
      });
      if (!response.ok) {
        this.logger.warn(`Resend send failed with status ${response.status}`);
      }
    } catch (error) {
      this.logger.warn(`Resend send errored: ${(error as Error).message}`);
    }
  }
}
