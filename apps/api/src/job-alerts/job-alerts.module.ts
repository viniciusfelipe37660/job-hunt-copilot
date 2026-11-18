import { Module } from '@nestjs/common';
import { JobAlertsController } from './job-alerts.controller.js';
import { JobAlertsService } from './job-alerts.service.js';
import { JobAlertsCron } from './job-alerts.cron.js';
import { AdzunaClient } from './adzuna.client.js';
import { EmailSender } from './email.sender.js';
import { UsersModule } from '../users/users.module.js';

@Module({
  imports: [UsersModule],
  controllers: [JobAlertsController],
  providers: [JobAlertsService, JobAlertsCron, AdzunaClient, EmailSender],
})
export class JobAlertsModule {}
