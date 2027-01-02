<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## AR-IMMS Engineering Policy

- **Mandatory Policy:** Before implementing or modifying features, read `AR-IMMS/shared-docs` (`engineering/AI_CODING_POLICY.md` — mirrored locally under peer repos at `docs/shared/engineering/AI_CODING_POLICY.md`) along with the relevant frontend guides (`guides/web-frontend/`).
- **Dual Sources of Truth (Code & Docs):** Code and documentation (`docs/`, OpenAPI contracts, and `guides/web-frontend/` in `AR-IMMS/shared-docs`) are **dual sources of truth** and must always stay synchronized. Whenever UI flows, API contracts, routes, env vars, or permission requirements change, update the matching repository `docs/` and paired `shared-docs` guides/contracts in the same task.
