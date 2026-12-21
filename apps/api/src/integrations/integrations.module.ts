import { Module } from '@nestjs/common';
import { GitHubAppAdapter } from './github/github-app.adapter.js';
import { GitHubWebhooksController } from './github-webhooks.controller.js';
import { IntegrationsController } from './integrations.controller.js';
import { IntegrationsService } from './integrations.service.js';

@Module({
  controllers: [IntegrationsController, GitHubWebhooksController],
  providers: [IntegrationsService, GitHubAppAdapter],
  exports: [GitHubAppAdapter],
})
export class IntegrationsModule {}
