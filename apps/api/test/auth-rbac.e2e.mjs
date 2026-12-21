import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const BASE = 'http://127.0.0.1:3001/api/v1';

function extractSessionCookie(res) {
  const setCookies = res.headers.getSetCookie?.() ?? [];
  const session = setCookies.find((c) => c.startsWith('dv_session='));
  assert.ok(session, 'La respuesta debería fijar la cookie dv_session');
  return session.split(';')[0];
}

async function req(path, { method = 'GET', cookie, body } = {}) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

const suffix = crypto.randomBytes(4).toString('hex');
const emailA = `owner-${suffix}@devvault.local`;
const emailB = `viewer-${suffix}@devvault.local`;
const password = 'DevVaultTestPassword123!';

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
  // 1. Registro de Usuario A (OWNER) y Usuario B
  const regA = await req('/auth/register', {
    method: 'POST',
    body: { email: emailA, name: 'Owner Test', password },
  });
  assert.equal(regA.res.status, 201, `Registro A falló: ${JSON.stringify(regA.data)}`);
  const cookieA = extractSessionCookie(regA.res);
  const wsAId = regA.data.workspace.id;

  const regB = await req('/auth/register', {
    method: 'POST',
    body: { email: emailB, name: 'Viewer Test', password },
  });
  assert.equal(regB.res.status, 201, `Registro B falló: ${JSON.stringify(regB.data)}`);
  const cookieB = extractSessionCookie(regB.res);

  // 2. Aislamiento: B no pertenece al workspace de A -> 403
  const isoCheck = await req(`/workspaces/${wsAId}/members`, { cookie: cookieB });
  assert.equal(isoCheck.res.status, 403, 'Usuario B no debería ver miembros del workspace A');

  // 3. OWNER agrega a B como VIEWER -> 201
  const addMember = await req(`/workspaces/${wsAId}/members`, {
    method: 'POST',
    cookie: cookieA,
    body: { email: emailB, role: 'VIEWER' },
  });
  assert.equal(addMember.res.status, 201, `Agregar miembro falló: ${JSON.stringify(addMember.data)}`);

  // 4. VIEWER puede listar miembros (200), pero recibe 403 al mutar o leer auditoría
  const viewerList = await req(`/workspaces/${wsAId}/members`, { cookie: cookieB });
  assert.equal(viewerList.res.status, 200);
  const viewerAdd = await req(`/workspaces/${wsAId}/members`, {
    method: 'POST',
    cookie: cookieB,
    body: { email: 'nobody@devvault.local', role: 'VIEWER' },
  });
  assert.equal(viewerAdd.res.status, 403);
  const viewerAudit = await req(`/workspaces/${wsAId}/audit-events`, { cookie: cookieB });
  assert.equal(viewerAudit.res.status, 403);

  // 5. OWNER consulta auditoría y confirma eventos reales
  const ownerAudit = await req(`/workspaces/${wsAId}/audit-events`, { cookie: cookieA });
  assert.equal(ownerAudit.res.status, 200);
  const actions = ownerAudit.data.map((e) => e.action);
  assert.equal(actions.includes('workspace.created'), true);
  assert.equal(actions.includes('member.added'), true);

  // 6. Logout revoca la sesión en PostgreSQL -> 401 al reutilizar cookie
  const logoutB = await req('/auth/logout', { method: 'POST', cookie: cookieB });
  assert.equal(logoutB.res.status, 200);
  const reusedB = await req('/users/me', { cookie: cookieB });
  assert.equal(reusedB.res.status, 401, 'Una sesión revocada no debe volver a autenticar');

  console.log('[PASÓ] E2E DV-02: registro, aislamiento, RBAC, auditoría y revocación de sesión verificados.');
} finally {
  await prisma.workspace.deleteMany({
    where: {
      members: {
        some: {
          user: {
            email: { in: [emailA, emailB] },
          },
        },
      },
    },
  });
  await prisma.user.deleteMany({
    where: { email: { in: [emailA, emailB] } },
  });
  await prisma.$disconnect();
}
