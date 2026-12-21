import { z } from 'zod';

export const WorkspaceRoleSchema = z.enum([
  'OWNER',
  'ADMIN',
  'MAINTAINER',
  'DEVELOPER',
  'VIEWER',
  'SECURITY_ANALYST',
]);

export const CreateWorkspaceSchema = z.object({
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
});

export const AddMemberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  role: WorkspaceRoleSchema,
});

export type CreateWorkspaceInput = z.infer<typeof CreateWorkspaceSchema>;
export type AddMemberInput = z.infer<typeof AddMemberSchema>;
