import { Controller, Get, Post } from '@nestjs/common';
import { JobAlertsService } from './job-alerts.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { CurrentUserPayload } from '../auth/current-user.interface.js';

@Controller('job-alerts')
export class JobAlertsController {
  constructor(private readonly jobAlertsService: JobAlertsService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.jobAlertsService.listForUser(user.clerkUserId);
  }

  @Post('run')
  run(@CurrentUser() user: CurrentUserPayload) {
    return this.jobAlertsService.runForUser(user.clerkUserId);
  }
}
