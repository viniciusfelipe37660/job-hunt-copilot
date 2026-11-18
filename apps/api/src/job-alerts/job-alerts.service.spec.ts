import { Test } from '@nestjs/testing';
import { JobAlertsService } from './job-alerts.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { AdzunaClient } from './adzuna.client.js';
import { EmailSender } from './email.sender.js';

const CLERK_USER_ID = 'clerk-1';

function fakeUser(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'user-1',
    clerkUserId: CLERK_USER_ID,
    email: 'user@test.dev',
    targetSkills: ['React', 'Docker'],
    jobSearchKeywords: 'desenvolvedor',
    ...overrides,
  };
}

function fakeAdzunaResult(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    externalId: 'job-1',
    title: 'Desenvolvedor React',
    company: 'Acme',
    url: 'https://example.com/job-1',
    description: 'Vaga com React e Docker',
    ...overrides,
  };
}

describe('JobAlertsService', () => {
  let service: JobAlertsService;
  let prisma: { client: { discoveredJob: Record<string, ReturnType<typeof vi.fn>> } };
  let usersService: { findOrCreateByClerkId: ReturnType<typeof vi.fn> };
  let adzunaClient: { search: ReturnType<typeof vi.fn> };
  let emailSender: { sendNewMatchesEmail: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    prisma = {
      client: {
        discoveredJob: {
          findUnique: vi.fn(),
          upsert: vi.fn(),
          updateMany: vi.fn(),
        },
      },
    };
    usersService = { findOrCreateByClerkId: vi.fn().mockResolvedValue(fakeUser()) };
    adzunaClient = { search: vi.fn().mockResolvedValue([fakeAdzunaResult()]) };
    emailSender = { sendNewMatchesEmail: vi.fn().mockResolvedValue(undefined) };

    const module = await Test.createTestingModule({
      providers: [
        JobAlertsService,
        { provide: PrismaService, useValue: prisma },
        { provide: UsersService, useValue: usersService },
        { provide: AdzunaClient, useValue: adzunaClient },
        { provide: EmailSender, useValue: emailSender },
      ],
    }).compile();

    service = module.get(JobAlertsService);
  });

  it('is a no-op when the user has no targetSkills configured', async () => {
    usersService.findOrCreateByClerkId.mockResolvedValue(fakeUser({ targetSkills: [] }));

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 0, checked: 0 });
    expect(adzunaClient.search).not.toHaveBeenCalled();
    expect(emailSender.sendNewMatchesEmail).not.toHaveBeenCalled();
  });

  it('is a no-op when the user has no jobSearchKeywords configured', async () => {
    usersService.findOrCreateByClerkId.mockResolvedValue(fakeUser({ jobSearchKeywords: null }));

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 0, checked: 0 });
    expect(adzunaClient.search).not.toHaveBeenCalled();
  });

  it('emails and marks notifiedAt for a genuinely new match', async () => {
    prisma.client.discoveredJob.findUnique.mockResolvedValue(null);
    prisma.client.discoveredJob.upsert.mockResolvedValue({
      id: 'discovered-1',
      title: 'Desenvolvedor React',
      company: 'Acme',
      url: 'https://example.com/job-1',
      notifiedAt: null,
    });

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 1, checked: 1 });
    expect(emailSender.sendNewMatchesEmail).toHaveBeenCalledTimes(1);
    expect(prisma.client.discoveredJob.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: { in: ['discovered-1'] } } }),
    );
  });

  it('does not re-email an already-notified job on a second run', async () => {
    prisma.client.discoveredJob.findUnique.mockResolvedValue({
      id: 'discovered-1',
      notifiedAt: new Date('2026-01-01'),
    });
    prisma.client.discoveredJob.upsert.mockResolvedValue({
      id: 'discovered-1',
      title: 'Desenvolvedor React',
      company: 'Acme',
      url: 'https://example.com/job-1',
      notifiedAt: new Date('2026-01-01'),
    });

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 0, checked: 1 });
    expect(emailSender.sendNewMatchesEmail).not.toHaveBeenCalled();
    expect(prisma.client.discoveredJob.updateMany).not.toHaveBeenCalled();
  });

  it('excludes results scoring below the 50% threshold', async () => {
    adzunaClient.search.mockResolvedValue([
      fakeAdzunaResult({ title: 'Vaga irrelevante', description: 'Nenhuma skill combina aqui' }),
    ]);

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 0, checked: 1 });
    expect(prisma.client.discoveredJob.upsert).not.toHaveBeenCalled();
  });

  it('resolves cleanly with checked: 0 when Adzuna returns no results', async () => {
    adzunaClient.search.mockResolvedValue([]);

    const result = await service.runForUser(CLERK_USER_ID);

    expect(result).toEqual({ newMatches: 0, checked: 0 });
  });
});
