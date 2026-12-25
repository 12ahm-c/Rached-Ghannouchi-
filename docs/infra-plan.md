# Rached Ghannouchi — Infrastructure Plan

**Phase:** Phase 5 — Infrastructure Plan  
**Status:** Design plan; no runtime environment or hosting service has been created or approved at this stage.  
**Sources of truth:** `cahier_charge.md`, files in `ressources/`, `architecture.md`, `backend-plan.md`, and `api-contract.md`.  
**Scope:** Hosting the public eight-page archive website using React + Vite, Node.js + Express, and MongoDB Atlas. This plan does not select a provider, purchase a service, or perform a deployment.

## 1. Principles and Boundaries

1. Keep the approved technologies: React + Vite for the frontend, Node.js + Express for the REST API, and MongoDB Atlas for the database. Do not replace the database or backend framework.
2. Keep the runtime simple: one static frontend application, one modular API service, and managed Atlas database. There is no demonstrated need for microservices, WebSockets, queues, or caching.
3. The website is public and read-only; accounts, an editing dashboard, and visitor file uploads are outside the initial scope.
4. Do not store archive or media resources on a new service before verifying their location and usage rights. External links remain external; do not turn the service into a download or streaming proxy.
5. Hosting values, domain, CORS origins, Atlas plan, and recovery objectives are not yet specified. Record decisions before deployment; do not invent hostnames or credentials.
6. This is a planning document, not evidence that MongoDB or source files have been deployed, imported, or backed up.

## 2. Service Diagram and Relationships

```text
Browser visitor
   │ HTTPS in deployed environments
   ├── loads static React + Vite files from the frontend host
   │
   └── HTTP/JSON requests to Express REST API under /api/v1
                    │ secure server-side database connection
                    ▼
              MongoDB Atlas

External book/image/media links ── opened directly by the browser when available
```

- The browser does not connect to MongoDB Atlas and never receives its URI or a secret.
- Express is the only database access point. It validates requests and returns limited DTOs according to the API contract.
- No operational relationship with other external services is required. File hosting/CDN/search/analytics services are not part of the approved design.
- The platform may host static frontend files, but the full resource archive or compressed archive (currently around 324 MB locally) must not be included in the production bundle. Include only assets whose match and usage rights have been verified and approved.

## 3. Runtime Components

| Component | Technology/role | Development environment | Production |
|---|---|---|---|
| Website frontend | React + Vite; static, Arabic RTL, responsive bundle | Vite development server; port to be set by project configuration | Static file hosting; domain not yet approved |
| API | Node.js + Express; REST/JSON under `/api/v1` | Local API at `http://localhost:3001/api/v1` per API contract | One Node.js service initially; URL and hosting provider are unspecified |
| Database | MongoDB Atlas | Approved non-production database/cluster; details and access are not available in the files | Atlas; plan/region/backups/access accounts require approval |
| Media content | Source links and matched local image paths | Inspect existing resources; do not assume they are deployed | No new file storage until rights/hosting decision; external links open directly |

Keep module boundaries as defined in the architecture and Backend plan. Do not add a separate runtime service for each content module.

## 4. Networks, Ports, and URLs

### Development

- Browser → Vite dev server: set the port when configuring the project; current requirements do not establish a frontend port.
- Browser → Express: `http://localhost:3001/api/v1`, as documented in `api-contract.md`.
- Express → MongoDB Atlas: encrypted outbound connection through a server-side URI. Allow access only from the authorized development environment; do not use production credentials for development.
- The application does not open a database port on the developer's machine, and Atlas does not need an inbound connection from the internet.

### Deployed Environments

- Frontend → API over HTTPS only.
- API → Atlas over a server-side TLS/URI connection, with limited database permissions and allowed addresses/networks as supported by the approved environment.
- Do not set a domain, API URL, or CORS origin before selecting a deployment environment. Do not present example URLs as real.
- No WebSocket, real-time connection, or extra port is required in the current scope.

## 5. Environment Settings and Secrets

The following names represent the expected minimum for server and client setup. Align them with the actual application structure before adding them to code:

| Setting | Location | Purpose | Rule |
|---|---|---|---|
| `MONGODB_READ_URI` | API runtime only | MongoDB Atlas connection for public reads | Secret; use a dedicated `read` user on `ghannouchi` |
| `MONGODB_WRITE_URI` | `backend/.env.operator`; manual import tools only | MongoDB Atlas connection for approved imports/rollback | Secret; use a separate `readWrite` user on `ghannouchi`; the API does not load this file |
| `PORT` | Server | Express listening port; development value compatible with contract is `3001` | Do not hard-code a production port into requests |
| `CORS_ALLOWED_ORIGINS` | Server | Approved frontend origins per environment | Do not allow all origins in production |
| `NODE_ENV` | Server | Distinguish development/test/production | Must not contain secrets |
| `VITE_API_BASE_URL` | Frontend build configuration | Public API URL called by the browser | Public value only; no private keys or database URI |

- Manage secrets locally outside Git and in the selected platform's secret manager for deployed environments. Do not select a secret-manager product before choosing a host.
- `TRUST_PROXY_IPS` is an optional comma-separated list of exact proxy IPs/CIDRs. Configure it only from the selected host's documented proxy ranges; never set a wildcard or trust an arbitrary client-supplied `X-Forwarded-For` value.
- A later example environment file may document non-secret key names and placeholder values, but do not create configuration files or real secrets as part of Phase 5.
- Rotate a secret if exposure is suspected; do not copy it into prompts, CI logs, or error reports.

## 6. Environments and Deployment Strategy

### Artifact boundaries

- Deploy the frontend static artifact from `frontend/dist/` only. Vite builds from `frontend/src/` and `frontend/public/`; do not upload the workspace root.
- The backend runtime package allowlists `backend/src/**` through `backend/package.json`. Operator scripts and tests remain in the source workspace and are not part of that npm package.
- Keep `backend/.env`, every other real `.env` file, the root `backups/` directory, `node_modules/`, screenshots, design archives, source catalogs, and development-only files out of deployment artifacts. Git ignore rules alone do not determine what a manually uploaded host receives.
- No provider-specific deploy manifest exists yet. Verify the selected host's final artifact listing before release.

### Local

- Run Vite and Express separately on the machine according to project configuration.
- Connect the server to a development Atlas database only after authorized access is provided. Until then, use isolated tests/fixtures labeled as test data and never present them as real archive content.
- Treat `ressources/` as import and review sources; do not assume the current MongoDB contains all of them.

### Staging / Pre-production

- A separate verification environment with isolated non-production credentials and data is recommended if the host/Atlas account provides it.
- Test frontend/API compatibility, assets, links, RTL, and empty/error states before any public deployment.
- Do not copy personal/confidential data or a full production dataset into test without an authorized decision.

### Production

- Static Frontend bundle and Express service available over HTTPS, with MongoDB Atlas inaccessible from the browser.
- Verify content, links, and image/book/media rights before release according to `cahier_charge.md`.
- An explicit promotion from staging to production is recommended, with project-owner approval before public deployment. A later deployment decision will set host, domain, and TLS certificate details.

### Suggested Deployment Steps

1. Inventory the actual repository, data, and dependencies, and confirm existing build/test commands; do not assume script names that are not present.
2. Build the Vite frontend and set the public API URL for the target environment.
3. Deploy the API with its secret settings and check `GET /api/v1/health` without exposing internal configuration.
4. Configure Atlas connection, CORS, HTTPS, and approved domains.
5. Deploy the frontend, then smoke-test all eight page routes, core API endpoints, and missing-data states.
6. Promote to production after reviewing tests, content, and assets and receiving project-owner approval.

Hosting provider, CI/CD method, and commands are undecided. Do not add a pipeline, platform, or new deployment tool until it is approved and the existing project is checked.

## 7. Data, Files, and Backups

- MongoDB Atlas is the content-record store for published records according to requirements. Actual collections, fields, and indexes are determined only after inventorying Atlas and the sources.
- Local sources include Markdown, TXT, and CSV files and images in `ressources/ghannouchi_all_images/`. `cahier_charge.md` describes a different expected asset path (`resources/images/`); reconcile paths and match the CSV to actual files before setting up a static deployment path. Do not guess image names or paths.
- Bibliographic and media files may contain external links. Do not move them to object storage or automatically proxy them; link validity and usage rights require separate verification.
- The website does not require visitor uploads, session storage, or temporary file storage.
- Use MongoDB Atlas backups if they are available on the selected plan. The project owner will set frequency, retention, and recovery objectives after understanding preservation and cost requirements. No RPO/RTO values are established.
- Before production launch, document a backup restore in an isolated environment and record the test result. A backup's existence alone does not prove restoration will succeed.

## 8. Performance, Scaling, and Availability

- Start with one Express service, static frontend, and Atlas; source files establish no usage numbers or SLA targets that justify a particular configuration or availability guarantee.
- Use pagination/progressive loading in the API/frontend and optimize display images as required.
- Do not add Redis, a CDN, queues, or workers. Reconsider them only after measuring a proven bottleneck and reviewing the contract and architecture.
- If multiple API instances are needed later, verify the application is stateless and account for Atlas connection and index limits; no load balancer or microservices are currently required.
- p95 monitoring, numerical alert limits, and availability targets require later operational requirements and load data; do not invent thresholds.

## 9. Logs, Monitoring, and Health

- Use available server/platform logs without installing a new monitoring provider. Log operational errors and request timing without secrets, URIs, or unnecessary sensitive content.
- Use the health endpoint `GET /api/v1/health` as defined by the API contract. Do not expose internal database state or sensitive dependencies.
- After approving the runtime platform, add basic measurements for API errors, response time, Atlas connection failures, and deployment status. Do not send unnecessary personal visitor data to an analytics service.
- Keep public user messages separate from internal operational details.

## 10. Security and Privacy

- HTTPS is required in production; keep Atlas secrets on the server only, never in the frontend bundle or Git.
- Restrict CORS to approved frontend origins. Validate inputs in Express and return generic errors that do not expose implementation or database details.
- Limit the Atlas account to the application's actual read needs once collections are known; do not give the website service broad administrative permissions.
- Do not allow direct inbound database connections from the browser or static frontend.
- Review licenses and rights for books, images, and media before publishing; a source link does not prove permission or playback availability.
- Do not rely on local persistent storage on the server instance and do not accept uploads, which are outside scope.

## 11. Risks and Rollback Plan

| Risk | Mitigation before/during deployment | Rollback/impact reduction |
|---|---|---|
| Host or domain not selected | Defer URL/CORS setup and environment selection until deployment decision | Do not publish a public frontend until URLs are approved |
| Documented image path differs from actual folder | Inventory paths and match CSV records to files before build | Hide unmatched image and use a neutral fallback |
| Atlas schema/records unknown | Read-only inventory, then approve mapping and review DB changes | Stop promotion; do not make arbitrary production data changes |
| URI or secret exposure | Check build settings, logs, and Git before deployment | Revoke/rotate secret, stop affected release, then redeploy |
| API outage or unexpected empty results | Smoke-test health, read endpoints, and empty/error states | Redeploy prior version; do not replace real data with placeholders |
| Links/materials lack rights or are unavailable | Verify rights, validity, and link status | Remove link/material or show unavailable state according to contract |
| Release or CORS configuration error | Test staging from the approved frontend origin | Roll back to previous artifact and release settings |

Do not roll back database state by restoring production data except through an authorized restore procedure; do not change content just to roll back an application bundle.

## 12. Assumptions and Open Questions

### Limited Assumptions

- Static frontend hosting and a persistent Node.js service for Express are suitable runtime patterns for the approved technologies; this is not a provider choice or a statement about current hosting.
- Staging is recommended for verification, but availability, data, and cost must be confirmed.
- Environment variable names in §5 are implementation suggestions that must be aligned with the actual application before approval.

### Genuine Open Questions

1. Which host/platform, domain, and region are approved for each environment?
2. Is there a MongoDB Atlas database to inspect, and what are its plan, collections, indexes, access policy, and backup policy?
3. Will separate Atlas environments be available for development and staging? What access permissions can be provided?
4. Which files and images will be published? Should the `resources/images/` path in the brief match the current `ressources/ghannouchi_all_images/` folder, and are rights confirmed?
5. What are the actual build and test commands? Is there existing CI/CD or a secret manager to retain?
6. What retention, recovery, and availability requirements should be applied to Atlas?
7. Which frontend origin should CORS allow?
The current tasks.md and cahier_charge.md agree on the eight-page archive scope; future content endpoint naming remains a pre-implementation alignment item.

## 13. Phase 5 Acceptance Gate

- Approved technologies have not been replaced and no unjustified service has been added.
- Frontend, API, and Atlas boundaries and traffic direction are clear, without exposing secrets or unnecessary ports.
- The plan distinguishes established facts from decisions awaiting approval and does not assume a database schema, hosting provider, or asset rights.
- Environments, deployment, health, logs, backups, security, scaling, and rollback are covered, with clear MVP boundaries.
- `master-plan.md` can be prepared directly from the pre-deployment requirements, acceptance gates, and open questions above.
