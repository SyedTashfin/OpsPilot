# Security policy

OpsPilot v1 is a local engineering prototype for synthetic incident investigation, not a production incident-response service. It has no production authentication or authorization, tenant isolation, or automatic remediation. The public GitHub Pages demo is a read-only recorded replay and does not expose the API, database or model.

## Local trust boundary

- Use a fresh disposable local development database. The example database credentials, Langfuse bootstrap secrets and API are not suitable for public systems.
- The Compose stack publishes six development endpoints to IPv4 loopback (`127.0.0.1`) only. This avoids direct LAN exposure under normal Docker networking; it is not user authentication, a production firewall, or a full host sandbox. Do not bind these services to public addresses. The API also rejects foreign browser-origin requests before route handlers run and allows the two documented dashboard origins; originless local and container clients remain allowed. This is not authentication or a complete CSRF guarantee. A per-client-IP request budget (120/minute) limits repeated work in the single local API process. Forwarded-IP headers are not trusted. It is not a distributed limiter, authentication system, or DDoS guarantee.
- The independent MCP evidence reviewer reads one explicitly selected saved JSON report and offers read-only tools. It cannot run commands, repair services or access arbitrary files through those tools. Saved free text can still contain sensitive records; only provide authorized data to the reviewer or an external model.
- Optional Gemini and Langfuse integrations can transmit data depending on the configuration. Disable remote providers and tracing for local-only work and do not provide production credentials or logs to this demo.
- CI uses read-only repository permissions for source checks, immutable action and database-image pins, and a separate least-privilege Pages deployment. The npm advisory gate rejects high or critical findings; lower-severity findings still require review. Advisory results are point-in-time and do not assess container images, source-level flaws, or production security.

## Current advisory baseline

The 26 December 2026 lockfile audit found no high or critical npm advisories and no production-dependency advisories. Two moderate findings remain in the development-only `minimatch@10.2.5` path through `typescript-eslint`: [GHSA-g3hv-75wg-m249](https://github.com/advisories/GHSA-g3hv-75wg-m249) and [GHSA-c859-jr93-m5j4](https://github.com/advisories/GHSA-c859-jr93-m5j4). Their fixes require a new minimatch major version; upgrade via compatible upstream tooling rather than force an untested override. The audit gate does not ignore or suppress them. Recheck with `pnpm audit` and `pnpm audit --prod`.

## Reporting a vulnerability

Please use GitHub's private vulnerability reporting feature if available from the repository's **Security** tab. Otherwise contact the repository owner privately through the professional contact details on the profile. Do not publish credentials, customer records, or an actionable exploit in a public issue. Provide the affected version, a minimal synthetic reproduction, impact and proposed safer behavior. This project has no guaranteed response-time SLA.
