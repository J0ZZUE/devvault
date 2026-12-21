const BASE = 'http://127.0.0.1:3001/api/v1';
const EMAIL = 'showcase@devvault.local';
const PASSWORD = 'DevVaultShowcase2026!';

function extractCookie(res) {
  const list = res.headers.getSetCookie?.() ?? [];
  const c = list.find((item) => item.startsWith('dv_session='));
  return c ? c.split(';')[0] : null;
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
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  return { res, data };
}

async function authenticate() {
  const reg = await req('/auth/register', {
    method: 'POST',
    body: { email: EMAIL, name: 'DevVault Showcase', password: PASSWORD },
  });
  if (reg.res.status === 201) {
    return { cookie: extractCookie(reg.res), workspaceId: reg.data.workspace.id };
  }
  const login = await req('/auth/login', {
    method: 'POST',
    body: { email: EMAIL, password: PASSWORD },
  });
  if (login.res.status !== 200) {
    throw new Error(`Auth failed: ${JSON.stringify(login.data)}`);
  }
  const cookie = extractCookie(login.res);
  const wsList = await req('/workspaces', { cookie });
  return { cookie, workspaceId: wsList.data[0].id };
}

const TARGET_REPOS = [
  { fullName: 'expressjs/express', ecosystem: 'JavaScript / Node.js', modules: ['syft', 'semgrep-ce', 'betterleaks'] },
  { fullName: 'colinhacks/zod', ecosystem: 'TypeScript', modules: ['syft', 'betterleaks'] },
  { fullName: 'pallets/flask', ecosystem: 'Python', modules: ['syft', 'betterleaks'] },
  { fullName: 'gin-gonic/gin', ecosystem: 'Go', modules: ['syft', 'betterleaks'] },
];

const { cookie, workspaceId } = await authenticate();
console.log(`Workspace activo: ${workspaceId}\n`);

const existingRes = await req(`/workspaces/${workspaceId}/repositories`, { cookie });
const existingMap = new Map((existingRes.data ?? []).map((r) => [r.fullName.toLowerCase(), r]));

const results = [];

for (const target of TARGET_REPOS) {
  let repo = existingMap.get(target.fullName.toLowerCase());
  if (!repo) {
    const imp = await req(`/workspaces/${workspaceId}/repositories/import`, {
      method: 'POST',
      cookie,
      body: { fullName: target.fullName },
    });
    if (imp.res.status !== 201) {
      console.log(`[FALLÓ] Import ${target.fullName}: HTTP ${imp.res.status} ${JSON.stringify(imp.data)}`);
      results.push({ ...target, status: 'IMPORT_FAILED', durationMs: 0, components: 0, findings: 0 });
      continue;
    }
    repo = imp.data;
  }

  console.log(`[INFO] Analizando ${repo.fullName} (${repo.defaultBranch}) con [${target.modules.join(', ')}]...`);
  const start = Date.now();
  const queued = await req(`/workspaces/${workspaceId}/repositories/${repo.id}/analyses`, {
    method: 'POST',
    cookie,
    body: {
      profile: 'standard',
      branch: repo.defaultBranch,
      modules: target.modules,
    },
  });

  if (queued.res.status !== 202) {
    console.log(`[FALLÓ] Queue ${repo.fullName}: HTTP ${queued.res.status}`);
    results.push({ ...target, status: 'QUEUE_FAILED', durationMs: Date.now() - start, components: 0, findings: 0 });
    continue;
  }

  const runId = queued.data.analysisRunId;
  let finalRun = null;
  for (let i = 0; i < 90; i += 1) {
    const poll = await req(`/workspaces/${workspaceId}/analyses/${runId}`, { cookie });
    if (['COMPLETED', 'PARTIAL', 'FAILED', 'CANCELLED'].includes(poll.data?.status)) {
      finalRun = poll.data;
      break;
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  const durationMs = Date.now() - start;
  const components = finalRun?.sbomArtifacts?.[0]?.componentCount ?? 0;
  const findings = finalRun?.findings?.length ?? 0;
  const status = finalRun?.status ?? 'TIMEOUT';
  console.log(
    `[${status === 'COMPLETED' || status === 'PARTIAL' ? 'PASÓ' : 'FALLÓ'}] ${repo.fullName} -> ${status} | ${durationMs}ms | SBOM=${components} | hallazgos=${findings}${finalRun?.errorMessage ? ` | ${finalRun.errorMessage}` : ''}`
  );
  results.push({
    fullName: repo.fullName,
    branch: repo.defaultBranch,
    ecosystem: target.ecosystem,
    modules: target.modules.join(', '),
    status,
    durationMs,
    components,
    findings,
  });
}

// Verificar overview, dependencies y exports JSON/CSV en el primer repo
const overview = await req(`/workspaces/${workspaceId}/overview`, { cookie });
const deps = await req(`/workspaces/${workspaceId}/dependencies`, { cookie });
console.log(`\nOverview: repos=${overview.data?.repositoriesCount}, runs=${overview.data?.analysisRunsCount}, sbomComponents=${overview.data?.totalDependencies}`);
console.log(`Dependencies rows: ${Array.isArray(deps.data) ? deps.data.length : 0}`);

// Habilitar AI Assistant y enviar una consulta real basada en evidencias
await req(`/workspaces/${workspaceId}/ai/settings`, {
  method: 'PATCH',
  cookie,
  body: { aiEnabled: true },
});
const conv = await req(`/workspaces/${workspaceId}/ai/conversations`, {
  method: 'POST',
  cookie,
  body: { title: 'Resumen multi-ecosistema' },
});
if (conv.res.status === 201) {
  const msg = await req(`/workspaces/${workspaceId}/ai/conversations/${conv.data.id}/messages`, {
    method: 'POST',
    cookie,
    body: { content: '¿Cuáles son los principales riesgos y componentes SBOM detectados?' },
  });
  console.log(`AI Assistant refs: ${msg.data?.assistantMessage?.references?.length ?? 0}`);
}

console.log('\n=== SUMMARY_JSON ===');
console.log(JSON.stringify(results, null, 2));
