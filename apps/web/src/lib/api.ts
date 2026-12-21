export interface ApiErrorShape {
  status: number;
  code?: string;
  detail?: string;
  title?: string;
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(shape: ApiErrorShape) {
    super(shape.detail ?? shape.title ?? `HTTP ${shape.status}`);
    this.name = 'ApiError';
    this.status = shape.status;
    this.code = shape.code ?? `HTTP_${shape.status}`;
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    let payload: ApiErrorShape = { status: res.status };
    try {
      payload = (await res.json()) as ApiErrorShape;
      payload.status = res.status;
    } catch {
      // mantener status HTTP
    }
    throw new ApiError(payload);
  }

  return (await res.json()) as T;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  isPersonal: boolean;
  role: string;
}

export interface MeResponse {
  user: AuthUser;
  memberships: {
    id: string;
    role: string;
    workspace: { id: string; name: string; slug: string; isPersonal: boolean };
  }[];
}
