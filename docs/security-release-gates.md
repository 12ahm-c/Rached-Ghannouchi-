# Security release gates

This checklist records the deployment decisions that cannot be made from this
workspace. The frontend is a Vite static artifact (`frontend/dist/`) and the
Express API is a separate Node service. No hosting provider, public hostname,
or reverse-proxy address is configured here.

## MongoDB credential rotation and role separation

The workspace previously emitted a MongoDB credential in a tool result. Treat
the credential that was active at that time as exposed. Do not reuse it.

1. In Atlas, identify the database user associated with the exposed credential
   without copying its password into notes, chat, shell history, or logs.
2. Create a new runtime user with the built-in `read` role scoped only to the
   `ghannouchi` database. Generate a new password and save it directly in the
   approved runtime secret store.
3. Create a different operator user with `readWrite` scoped only to
   `ghannouchi`. Store its URI only in `backend/.env.operator` on the trusted
   machine used for manual imports. The running API does not load that file.
4. Verify the new runtime user has only the intended `read` role and the new
   operator user has only the intended `readWrite` role. Do not grant Atlas
   project or cluster administration to either account.
5. Revoke/delete the exposed old database user in Atlas after the new runtime
   account is ready. If a user account must be retained, rotate its password
   and verify old credentials are revoked. Do not change production credentials
   until the new runtime secret is installed, to avoid an outage.
6. Set `MONGODB_READ_URI` in the API runtime secret store. Set
   `MONGODB_WRITE_URI` only in `backend/.env.operator` for the operator. Keep
   `MONGODB_DB_NAME=ghannouchi`. Never put either URI in `VITE_*` variables.
7. Restart the API and verify its health endpoint and read-only content routes.
   Do not run an import as a credential test.

Atlas role and credential changes are manual and were not performed from this
workspace. The exact Atlas network access list and available role options must
be confirmed in the target Atlas project.

## Redacted schema / allowlist review

The reviewed evidence is the field-name inventory in `docs/atlas-inventory.md`
and current frontend use in `frontend/src/archive-view.js` and
`frontend/src/App.jsx`. No live database connection or record-value inspection
was performed for this release gate. Current tests check representative
allowlist projection and frontend section fields. Before any new Atlas fields
are added, update the sanitized field/type inventory and add a projection test.
The inventory does not record every nested value type; do not infer that an
unknown nested object is safe to serialize. If a required nested field is
filtered, add only its documented public child keys to
`PUBLIC_NESTED_FIELDS` and cover them with a fixture containing synthetic data.

## HTTPS, reverse proxy, and rate-limit client IP

- Serve both frontend and API through HTTPS. Redirect HTTP to HTTPS at the
  selected TLS terminator. MongoDB connections remain server-side.
- `TRUST_PROXY_IPS` is empty by default. Keep it empty when clients connect
  directly to Express. Behind a proxy, set only the exact proxy source IPs or
  CIDRs documented by the selected host, comma-separated. Never use `*`, a
  public client range, or a guessed range.
- Confirm requests from the proxy arrive from an address within that list and
  that the proxy overwrites/sets `X-Forwarded-For` and `X-Forwarded-Proto`.
  Otherwise rate limiting can group visitors under one proxy address and the
  API will not reliably detect HTTPS for HSTS.
- The limiter is in-memory and per process. Use one API process for this
  configuration. If the host runs several replicas, put a supported shared or
  edge limiter in front before launch; do not assume the per-process counters
  form a global limit.

## Response header requirements

The API now sends `X-Content-Type-Options`, `X-Frame-Options`,
`Referrer-Policy`, a deny-by-default API CSP, and a restrictive
`Permissions-Policy`. Express emits `Strict-Transport-Security` only when the
request is recognized as HTTPS, including through an explicitly trusted proxy.
The API test suite verifies these behaviors.

The static frontend host must add response headers to HTML and static assets;
the provider is not identified, so no provider-specific header file is added.
Configure at least:

```text
Content-Security-Policy: default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://i.ytimg.com https://upload.wikimedia.org; connect-src 'self' <HTTPS_API_ORIGIN>; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; upgrade-insecure-requests
Strict-Transport-Security: max-age=31536000
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
```

Replace `<HTTPS_API_ORIGIN>` with the actual API origin before deployment. Check
all observed image/media URL hosts and the production browser console against
the policy; add only required HTTPS origins. The inline theme bootstrap in
`frontend/index.html` is why this initial compatible policy includes
`'unsafe-inline'` for scripts. Removing that exception requires changing how
the theme bootstrap is delivered. Do not add `includeSubDomains` to HSTS unless
all subdomains are HTTPS-ready. Verify final response headers on the deployed
site and API with a normal browser or non-invasive header request.

## Git and artifact checklist

The current workspace does not contain a Git worktree (`git rev-parse` did not
return a root), so history and tags cannot be verified here. Run these checks
in the canonical repository and ensure output is limited to file names/status,
not secret values:

1. Check tracked files and ignored local files: `git status --short --ignored`.
   Confirm `.env`, `.env.*` except examples, `.env.operator`, `backups/`, and
   generated/local archives are not tracked or included in release artifacts.
2. Inspect all branches and tags for secret-bearing file names and suspicious
   key names without printing matching lines. Use a secret scanner in a mode
   that redacts findings; review its report privately. Include deleted files
   and all refs, not only the current tree.
3. Check prior releases, CI artifacts, package registries, logs, and hosting
   build artifacts for accidentally uploaded environment files or backups.
   Git ignore rules do not remove previously published copies.
4. Confirm the frontend build includes only intended `frontend/dist/` files
   and the backend package contains only its approved `src/**` allowlist.
   Never upload the workspace root.
5. If credentials appear in Git history or an artifact, revoke/rotate them
   first, remove the affected artifacts, and follow the repository host's
   approved history-rewrite procedure. History rewriting alone does not revoke
   a credential.

Do not paste raw scanner output, Git blobs, environment files, or package
contents into issue trackers or chat. Record only filenames, finding counts,
and remediation status.
