import { BadRequestException, Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { WorkspaceRole } from '@prisma/client';
import { z } from 'zod';
import { SessionAuthGuard } from '../auth/session-auth.guard.js';
import { RequireWorkspaceRoles, WorkspaceRoleGuard } from '../workspaces/workspace-role.guard.js';
import { AiService } from './ai.service.js';

const UpdateSettingsSchema = z.object({
  aiEnabled: z.boolean(),
});

const CreateConversationSchema = z.object({
  title: z.string().trim().min(2).max(120),
  repositoryId: z.string().optional(),
});

const SendMessageSchema = z.object({
  content: z.string().trim().min(1).max(2000),
});

@Controller('workspaces/:workspaceId/ai')
@UseGuards(SessionAuthGuard, WorkspaceRoleGuard)
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Get('settings')
  async getSettings(@Param('workspaceId') workspaceId: string) {
    return this.aiService.getSettings(workspaceId);
  }

  @Patch('settings')
  @RequireWorkspaceRoles(WorkspaceRole.OWNER, WorkspaceRole.ADMIN)
  async updateSettings(
    @Param('workspaceId') workspaceId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = UpdateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.aiService.updateSettings(workspaceId, req.auth.user.id, parsed.data.aiEnabled);
  }

  @Get('conversations')
  async listConversations(@Param('workspaceId') workspaceId: string) {
    return this.aiService.listConversations(workspaceId);
  }

  @Post('conversations')
  async createConversation(
    @Param('workspaceId') workspaceId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = CreateConversationSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.aiService.createConversation(workspaceId, req.auth.user.id, parsed.data);
  }

  @Get('conversations/:conversationId/messages')
  async listMessages(
    @Param('workspaceId') workspaceId: string,
    @Param('conversationId') conversationId: string
  ) {
    return this.aiService.listMessages(workspaceId, conversationId);
  }

  @Post('conversations/:conversationId/messages')
  async sendMessage(
    @Param('workspaceId') workspaceId: string,
    @Param('conversationId') conversationId: string,
    @Req() req: any,
    @Body() body: unknown
  ) {
    const parsed = SendMessageSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.issues.map((i) => i.message).join('; '));
    }
    return this.aiService.sendMessage(workspaceId, conversationId, req.auth.user.id, parsed.data.content);
  }
}
