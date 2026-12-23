## Summary
Describe what this Pull Request changes and why.

## Linked Issue
Closes #

## Verification Checklist
- [ ] `npm run typecheck`, `npm test`, and `npm run build` pass across affected workspaces.
- [ ] Air-gap isolation (`--network=none`, `--read-only`, SHA-256 digest pinning) and secret redaction preserved.
- [ ] No secrets, `.env` files, or untrusted test payloads committed.
- [ ] ADR or docs updated in `docs/adr/` if architecture changed.
