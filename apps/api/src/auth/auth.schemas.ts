import { z } from 'zod';

export const RegisterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  name: z.string().trim().min(2, 'El nombre debe tener al menos 2 caracteres').max(80),
  password: z.string().min(10, 'La contraseña debe tener al menos 10 caracteres').max(128),
});

export const LoginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Correo electrónico inválido'),
  password: z.string().min(1, 'La contraseña es obligatoria'),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
