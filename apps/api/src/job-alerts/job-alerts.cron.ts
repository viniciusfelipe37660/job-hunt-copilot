import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { JobAlertsService } from './job-alerts.service.js';

@Injectable()
export class JobAlertsCron {
  constructor(private readonly jobAlertsService: JobAlertsService) {}

  @Cron(CronExpression.EVERY_6_HOURS)
  async handleCron() {
    await this.jobAlertsService.runForAllEligibleUsers();
  }
}
