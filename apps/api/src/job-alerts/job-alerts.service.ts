import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { AdzunaClient } from './adzuna.client.js';
import { EmailSender } from './email.sender.js';
import { scoreMatch } from './job-matcher.js';

const MATCH_THRESHOLD = 0.5;

@Injectable()
export class JobAlertsService {
  private readonly logger = new Logger(JobAlertsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
    private readonly adzunaClient: AdzunaClient,
    private readonly emailSender: EmailSender,
  ) {}

  async runForUser(clerkUserId: string): Promise<{ newMatches: number; checked: number }> {
    const user = await this.usersService.findOrCreateByClerkId(clerkUserId);

    if (user.targetSkills.length === 0 || !user.jobSearchKeywords) {
      return { newMatches: 0, checked: 0 };
    }

    const [localResults, remoteResults] = await Promise.all([
      this.adzunaClient.search(user.jobSearchKeywords, user.jobSearchLocation ?? undefined),
      this.adzunaClient.search(`${user.jobSearchKeywords} remoto`),
    ]);

    const resultsByExternalId = new Map([...localResults, ...remoteResults].map((r) => [r.externalId, r]));
    const results = [...resultsByExternalId.values()];

    const newlyDiscovered: { id: string; title: string; company: string | null; url: string; matchScore: number }[] =
      [];

    for (const result of results) {
      const { score, matchedSkills } = scoreMatch(user.targetSkills, result.title, result.description);
      if (score < MATCH_THRESHOLD) continue;

      const existing = await this.prisma.client.discoveredJob.findUnique({
        where: {
          userId_source_externalId: {
            userId: user.id,
            source: 'adzuna',
            externalId: result.externalId,
          },
        },
      });

      const job = await this.prisma.client.discoveredJob.upsert({
        where: {
          userId_source_externalId: {
            userId: user.id,
            source: 'adzuna',
            externalId: result.externalId,
          },
        },
        create: {
          userId: user.id,
          source: 'adzuna',
          externalId: result.externalId,
          title: result.title,
          company: result.company,
          url: result.url,
          matchScore: score,
          matchedSkills,
        },
        update: {
          title: result.title,
          company: result.company,
          url: result.url,
          matchScore: score,
          matchedSkills,
        },
      });

      if (!existing || existing.notifiedAt === null) {
        newlyDiscovered.push({ id: job.id, title: job.title, company: job.company, url: job.url, matchScore: score });
      }
    }

    if (newlyDiscovered.length > 0) {
      await this.emailSender.sendNewMatchesEmail(user.email, newlyDiscovered);
      await this.prisma.client.discoveredJob.updateMany({
        where: { id: { in: newlyDiscovered.map((job) => job.id) } },
        data: { notifiedAt: new Date() },
      });
    }

    return { newMatches: newlyDiscovered.length, checked: results.length };
  }

  async runForAllEligibleUsers(): Promise<void> {
    const users = await this.prisma.client.user.findMany({
      where: { jobSearchKeywords: { not: null }, targetSkills: { isEmpty: false } },
    });

    for (const user of users) {
      try {
        await this.runForUser(user.clerkUserId);
      } catch (error) {
        this.logger.error(`Job alert run failed for user ${user.id}: ${(error as Error).message}`);
      }
    }
  }

  async listForUser(clerkUserId: string) {
    const user = await this.usersService.findOrCreateByClerkId(clerkUserId);
    return this.prisma.client.discoveredJob.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }
}
