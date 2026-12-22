# Contributing to DevVault

Thank you for your interest in contributing to **DevVault**.

## Local Setup

```bash
npm install
docker compose up -d
npm run prisma:generate --workspace=@devvault/api
npm run prisma:migrate --workspace=@devvault/api
```

## Verification

```bash
npm run typecheck
npm run test
npm run build
```

## Guidelines

1. Branch from `main` and use **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `ci:`).
2. Never commit `.env` files, API tokens, or unredacted secrets.
3. Preserve Docker air-gap constraints (`--network=none`, `--read-only`) and symlink protections.
4. For security vulnerabilities, please follow [SECURITY.md](SECURITY.md).
