import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const BASE = 'http://127.0.0.1:3001/api/v1';
const WEBHOOK_SECRET = process.env.GITHUB_WEBHOOK_SECRET || 'test_webhook_secret_dv03';

function sign(rawBody) {
  return `sha256=${crypto.createHmac('sha256', WEBHOOK_SECRET).update(rawBody).digest('hex')}`;
}

function extractCookie(res) {
  const list = res.headers.getSetCookie?.() ?? [];
  const c = list.find((item) => item.startsWith('dv_session='));
  assert.ok(c, 'Falta cookie dv_session');
  return c.split(';')[0];
}

async function req(path, { method = 'GET', cookie, body, headers = {} } = {}) {
  const isRaw = typeof body === 'string';
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      ...(cookie ? { Cookie: cookie } : {}),
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...headers,
    },
    ...(body ? { body: isRaw ? body : JSON.stringify(body) } : {}),
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

const suffix = crypto.randomBytes(4).toString('hex');
const emailA = `gh-owner-${suffix}@devvault.local`;
const emailB = `gh-other-${suffix}@devvault.local`;
const extInstallId = `inst-${suffix}`;
const extRepoId = `repo-${suffix}`;
const deliveryPush = `deliv-push-${suffix}`;
const deliveryDel = `deliv-del-${suffix}`;

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
  const regA = await req('/auth/register', {
    method: 'POST',
    body: { email: emailA, name: 'GH Owner', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regA.res.status, 201);
  const cookieA = extractCookie(regA.res);
  const wsAId = regA.data.workspace.id;

  const regB = await req('/auth/register', {
    method: 'POST',
    body: { email: emailB, name: 'GH Other', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regB.res.status, 201);
  const cookieB = extractCookie(regB.res);

  // 1. Conectar instalación GitHub e importar repo
  const inst = await req(`/workspaces/${wsAId}/integrations/github/installations`, {
    method: 'POST',
    cookie: cookieA,
    body: { externalInstallationId: extInstallId, accountLogin: `org-${suffix}`, accountType: 'Organization' },
  });
  assert.equal(inst.res.status, 201);

  const repo = await req(`/workspaces/${wsAId}/repositories/import`, {
    method: 'POST',
    cookie: cookieA,
    body: {
      fullName: `org-${suffix}/demo`,
      externalId: extRepoId,
      defaultBranch: 'main',
      isPrivate: true,
      installationId: inst.data.id,
    },
  });
  assert.equal(repo.res.status, 201);

  // 2. Aislamiento cross-workspace -> 403
  assert.equal((await req(`/workspaces/${wsAId}/integrations`, { cookie: cookieB })).res.status, 403);
  assert.equal((await req(`/workspaces/${wsAId}/repositories`, { cookie: cookieB })).res.status, 403);

  // 3. GH-08: firma inválida -> 401
  const pushBody = JSON.stringify({ repository: { id: extRepoId, full_name: `org-${suffix}/demo` } });
  const badWebhook = await req('/webhooks/github', {
    method: 'POST',
    body: pushBody,
    headers: {
      'x-github-event': 'push',
      'x-github-delivery': `bad-${suffix}`,
      'x-hub-signature-256': 'sha256=deadbeef',
    },
  });
  assert.equal(badWebhook.res.status, 401);

  // 4. GH-05: webhook push firmado -> 202 y crea SyncJob
  const goodWebhook = await req('/webhooks/github', {
    method: 'POST',
    body: pushBody,
    headers: {
      'x-github-event': 'push',
      'x-github-delivery': deliveryPush,
      'x-hub-signature-256': sign(pushBody),
    },
  });
  assert.equal(goodWebhook.res.status, 202);
  assert.equal(goodWebhook.data.duplicate, false);

  // 5. GH-09: entrega duplicada -> 200 con duplicate: true y solo 1 SyncJob
  const dupWebhook = await req('/webhooks/github', {
    method: 'POST',
    body: pushBody,
    headers: {
      'x-github-event': 'push',
      'x-github-delivery': deliveryPush,
      'x-hub-signature-256': sign(pushBody),
    },
  });
  assert.equal(dupWebhook.res.status, 200);
  assert.equal(dupWebhook.data.duplicate, true);
  const jobs = await prisma.syncJob.findMany({ where: { repositoryId: repo.data.id } });
  assert.equal(jobs.length, 1);

  // 6. GH-10: installation deleted -> revoca instalación y cancela sync job
  const delBody = JSON.stringify({ action: 'deleted', installation: { id: extInstallId } });
  const delWebhook = await req('/webhooks/github', {
    method: 'POST',
    body: delBody,
    headers: {
      'x-github-event': 'installation',
      'x-github-delivery': deliveryDel,
      'x-hub-signature-256': sign(delBody),
    },
  });
  assert.equal(delWebhook.res.status, 202);
  const updatedInst = await prisma.gitProviderInstallation.findUnique({ where: { id: inst.data.id } });
  assert.equal(updatedInst.status, 'REVOKED');
  const updatedJob = await prisma.syncJob.findUnique({ where: { id: jobs[0].id } });
  assert.equal(updatedJob.status, 'CANCELLED');

  console.log('[PASÓ] E2E DV-03: integraciones, aislamiento, GH-05, GH-08, GH-09 y GH-10 verificados.');
} finally {
  await prisma.webhookDelivery.deleteMany({
    where: { deliveryId: { in: [deliveryPush, deliveryDel] } },
  });
  await prisma.workspace.deleteMany({
    where: { members: { some: { user: { email: { in: [emailA, emailB] } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: [emailA, emailB] } } });
  await prisma.$disconnect();
}
