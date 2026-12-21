import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';

const BASE = 'http://127.0.0.1:3001/api/v1';

function extractCookie(res) {
  const list = res.headers.getSetCookie?.() ?? [];
  const c = list.find((item) => item.startsWith('dv_session='));
  assert.ok(c, 'Falta cookie dv_session');
  return c.split(';')[0];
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
const emailOwner = `an-owner-${suffix}@devvault.local`;
const emailViewer = `an-viewer-${suffix}@devvault.local`;
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
  const regOwner = await req('/auth/register', {
    method: 'POST',
    body: { email: emailOwner, name: 'Analysis Owner', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regOwner.res.status, 201);
  const cookieOwner = extractCookie(regOwner.res);
  const wsId = regOwner.data.workspace.id;

  const regViewer = await req('/auth/register', {
    method: 'POST',
    body: { email: emailViewer, name: 'Analysis Viewer', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regViewer.res.status, 201);
  const cookieViewer = extractCookie(regViewer.res);

  await req(`/workspaces/${wsId}/members`, {
    method: 'POST',
    cookie: cookieOwner,
    body: { email: emailViewer, role: 'VIEWER' },
  });

  const repo = await req(`/workspaces/${wsId}/repositories/import`, {
    method: 'POST',
    cookie: cookieOwner,
    body: {
      fullName: `org-${suffix}/analysis-demo`,
      externalId: `an-repo-${suffix}`,
      defaultBranch: 'main',
      isPrivate: false,
    },
  });
  assert.equal(repo.res.status, 201);

  // 1. Encolar análisis real en BullMQ (Syft sobre T-02-ts-deps con --network=none)
  const queued = await req(`/workspaces/${wsId}/repositories/${repo.data.id}/analyses`, {
    method: 'POST',
    cookie: cookieOwner,
    body: {
      profile: 'standard',
      branch: 'main',
      modules: ['syft'],
      fixtureId: 'T-02-ts-deps',
    },
  });
  assert.equal(queued.res.status, 202);
  const runId = queued.data.analysisRunId;

  // 2. Polling hasta COMPLETED (máx 25s)
  let finalRun = null;
  for (let i = 0; i < 25; i += 1) {
    const poll = await req(`/workspaces/${wsId}/analyses/${runId}`, { cookie: cookieOwner });
    assert.equal(poll.res.status, 200);
    if (['COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'].includes(poll.data.status)) {
      finalRun = poll.data;
      break;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }

  assert.ok(finalRun, 'El análisis no terminó dentro del tiempo esperado');
  assert.equal(finalRun.status, 'COMPLETED', `Run terminó en ${finalRun.status}`);
  assert.equal(finalRun.sbomArtifacts.length, 1);
  assert.equal(finalRun.sbomArtifacts[0].format, 'spdx-json');
  assert.ok(finalRun.sbomArtifacts[0].componentCount >= 1);

  // 3. Probar RBAC de triage de hallazgos (VIEWER -> 403, OWNER -> 200)
  const finding = await prisma.finding.create({
    data: {
      repositoryId: repo.data.id,
      analysisRunId: runId,
      category: 'sast',
      severity: 'HIGH',
      title: 'Test finding',
      message: 'Synthetic finding for RBAC triage test',
      sourceTool: 'semgrep-ce',
      sourceVersion: '1.100.0',
    },
  });

  const viewerTriage = await req(`/workspaces/${wsId}/findings/${finding.id}/status`, {
    method: 'PATCH',
    cookie: cookieViewer,
    body: { status: 'FALSE_POSITIVE' },
  });
  assert.equal(viewerTriage.res.status, 403);

  const ownerTriage = await req(`/workspaces/${wsId}/findings/${finding.id}/status`, {
    method: 'PATCH',
    cookie: cookieOwner,
    body: { status: 'CONFIRMED' },
  });
  assert.equal(ownerTriage.res.status, 200);
  assert.equal(ownerTriage.data.status, 'CONFIRMED');

  console.log(
    `[PASÓ] E2E DV-04/DV-05: BullMQ + Docker Syft COMPLETED (componentes=${finalRun.sbomArtifacts[0].componentCount}) + triage RBAC verificado.`
  );
} finally {
  await prisma.workspace.deleteMany({
    where: { members: { some: { user: { email: { in: [emailOwner, emailViewer] } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: [emailOwner, emailViewer] } } });
  await prisma.$disconnect();
}
