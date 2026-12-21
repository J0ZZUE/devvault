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
  return res;
}

const suffix = crypto.randomBytes(4).toString('hex');
const emailOwner = `rp-owner-${suffix}@devvault.local`;
const emailOutsider = `rp-outsider-${suffix}@devvault.local`;
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

try {
  const regOwner = await req('/auth/register', {
    method: 'POST',
    body: { email: emailOwner, name: 'Reports Owner', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regOwner.status, 201);
  const ownerJson = await regOwner.json();
  const cookieOwner = extractCookie(regOwner);
  const wsId = ownerJson.workspace.id;

  const regOut = await req('/auth/register', {
    method: 'POST',
    body: { email: emailOutsider, name: 'Outsider', password: 'DevVaultTestPassword123!' },
  });
  assert.equal(regOut.status, 201);
  const cookieOut = extractCookie(regOut);

  const repoRes = await req(`/workspaces/${wsId}/repositories/import`, {
    method: 'POST',
    cookie: cookieOwner,
    body: { fullName: `org-${suffix}/reports-demo`, externalId: `rp-repo-${suffix}`, defaultBranch: 'main' },
  });
  assert.equal(repoRes.status, 201);
  const repo = await repoRes.json();

  const run1 = await prisma.analysisRun.create({
    data: { repositoryId: repo.id, status: 'COMPLETED', requestedModules: ['syft'] },
  });
  const run2 = await prisma.analysisRun.create({
    data: { repositoryId: repo.id, status: 'COMPLETED', requestedModules: ['syft'] },
  });

  await prisma.finding.create({
    data: {
      repositoryId: repo.id,
      analysisRunId: run2.id,
      category: 'sast',
      severity: 'HIGH',
      title: 'New Finding',
      message: 'Added in run2',
      sourceTool: 'semgrep-ce',
      sourceVersion: '1.100.0',
      externalId: 'rule-new',
    },
  });

  await prisma.sbomArtifact.create({
    data: {
      repositoryId: repo.id,
      analysisRunId: run2.id,
      format: 'spdx-json',
      sourceTool: 'syft',
      sourceVersion: 'v1.18.1',
      componentCount: 1,
      components: [{ name: 'zod', version: '3.24.2', type: 'spdx-package' }],
    },
  });

  // 1. Aislamiento cross-workspace -> 403
  assert.equal((await req(`/workspaces/${wsId}/overview`, { cookie: cookieOut })).status, 403);

  // 2. Overview real
  const ovRes = await req(`/workspaces/${wsId}/overview`, { cookie: cookieOwner });
  assert.equal(ovRes.status, 200);
  const ov = await ovRes.json();
  assert.equal(ov.repositoriesCount, 1);
  assert.equal(ov.totalDependencies, 1);
  assert.equal(ov.openFindingsBySeverity.HIGH, 1);

  // 3. Dependencies
  const depsRes = await req(`/workspaces/${wsId}/dependencies`, { cookie: cookieOwner });
  assert.equal(depsRes.status, 200);
  const deps = await depsRes.json();
  assert.equal(deps.length, 1);
  assert.equal(deps[0].name, 'zod');

  // 4. Compare runs
  const cmpRes = await req(
    `/workspaces/${wsId}/repositories/${repo.id}/compare?baseRunId=${run1.id}&targetRunId=${run2.id}`,
    { cookie: cookieOwner }
  );
  assert.equal(cmpRes.status, 200);
  const cmp = await cmpRes.json();
  assert.equal(cmp.findings.newFindings.length, 1);
  assert.equal(cmp.dependencies.added.length, 1);

  // 5. Exports JSON y CSV
  const jsonRes = await req(`/workspaces/${wsId}/repositories/${repo.id}/reports/export?format=json`, {
    cookie: cookieOwner,
  });
  assert.equal(jsonRes.status, 200);
  const jsonReport = await jsonRes.json();
  assert.ok(jsonReport.limitations);

  const csvRes = await req(`/workspaces/${wsId}/repositories/${repo.id}/reports/export?format=csv`, {
    cookie: cookieOwner,
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.equal(csvText.includes('New Finding'), true);

  console.log('[PASÓ] E2E DV-06/DV-08: overview, dependencies, compare y exports JSON/CSV verificados.');
} finally {
  await prisma.workspace.deleteMany({
    where: { members: { some: { user: { email: { in: [emailOwner, emailOutsider] } } } } },
  });
  await prisma.user.deleteMany({ where: { email: { in: [emailOwner, emailOutsider] } } });
  await prisma.$disconnect();
}
