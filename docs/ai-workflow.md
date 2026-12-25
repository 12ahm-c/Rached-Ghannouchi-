# Rached Ghannouchi — AI Agent Workflow

**Phase:** Phase 7 — AI Workflow  
**Status:** Operating guide for implementation and review agents; this does not mean the application has been built or any test/deployment has occurred.  
**Phased implementation reference:** `master-plan.md`.  
**Boundary:** Applies to the public eight-page archive website and its specified technologies. It does not create product permissions or user roles.

## 1. Purpose and Flow

This guide standardizes how AI Agents receive small, reviewable tasks while preserving the exact sources for structural and content requirements. Work follows this sequence:

```text
Orchestrator → scoped implementation → independent tests/review → phase gate → handoff
                                          │
                                          └── Verification Agent (specification audit, read-only)
```

- `master-plan.md` is the product implementation roadmap. Before assigning work, the Orchestrator identifies the current phase and its completion criteria.
- The documents distinguish **Phases 1–7 for creating specifications** in `tasks.md` from **implementation phases 0–7** in `master-plan.md`. Do not confuse a document phase number with a product release number; always give the full phase name and identifier in an assignment.
- Multiple agents do not need to run for every task. The Orchestrator splits work into parallel contributions only when they are independent and have fixed contracts and file boundaries.
- The specification-document Verification Agent is independent and read-only according to `Agents.md`. Code-change reviewers inspect the diff and tests; one role does not replace the other.

## 2. Source Priority and Current Scope Decision

When sources conflict, follow this order:

1. `cahier_charge.md` for structure, organization, flow, and constraints. It is the highest-priority reference for this scope.
2. Files in `ressources/` for factual content, text, titles, links, and asset sources.
3. Supporting plans in `docs/` for implementation details, provided they do not conflict with the sources above. If they do, document the difference and align before implementing the affected feature.
4. Read `principales files/`, `tasks.md`, and `Agents.md` for methodology or working rules only; do not use prior-project files as requirements or content.

**Specific scope note:** `tasks.md`, `cahier_charge.md`, and the current supporting plans agree on the Rached Ghannouchi archive and its eight pages. The future content API route names still need alignment before content endpoints are implemented; the Phase 1 health route is aligned.

## 3. Agent Roles

| Role | Responsibility | Does not do |
|---|---|---|
| **Orchestrator** | Reads phase, contract, and dependencies; defines one task, allowed files, stop points, tests, and handoff gate; manages conflicts and requests human approval when needed. | Does not silently expand scope or pass off an assumption as a requirement. |
| **Build Agent** | Implements only the approved task and updates related tests/docs when needed within the assignment. May work on an API, frontend, or authorized project setup. | Does not change schema, API, stack, secrets, or deployment beyond authorization. |
| **Data/Content Reviewer** (when needed) | Reviews mapping, attribution, and accuracy of text/links/images against original resources; reports gaps, duplicates, or differences. | Does not invent missing content or import/change a production database without approval. |
| **Code Review / QA Agent** | Read-only review of changes and tests: scope, contract, security, accessibility, reasonable performance, error and empty states. | Does not fix files as part of a review task; fixes require a separate assignment. |
| **Verification Agent** | Audits a phase document after creation according to `Agents.md`; checks structure, content, consistency, and leakage and reports PASS / PASS WITH NOTES / FAIL. | Does not implement, author specifications, or edit files. |

Implementation or review tasks may be combined when practical, but read-only specification verification remains independent from authoring the document under review.

## 4. Assignment Setup and Context Loading

Before every task, the Orchestrator defines:

1. **Phase:** Number and phase title from `master-plan.md` (for example, “Product implementation, Phase 3 — Read API”), not only the specification Phase number.
2. **Outcome:** Testable behavior or change, acceptance criteria, and completed dependencies.
3. **Files:** Files allowed and prohibited for modification, plus relevant resource paths. Do not request every file without cause.
4. **Required context:** Relevant section of `cahier_charge.md`, the actual content resource, and affected architecture/API/plan files. The agent reads full dependency files when a change crosses multiple modules or the contract is unclear.
5. **Test plan:** Relevant existing tests; do not assume scripts/tools exist. If a test cannot run, explain why and describe alternative verification without claiming it passed.
6. **Change class:** Local code, mapping/data, API/DTO, schema/index, setting/secret, external dependency, or deployment. The class determines whether an approval gate applies.

### Context Loading Matrix

| Task type | Read first | Read when needed | Core verification |
|---|---|---|---|
| Page/route UI | `cahier_charge.md` for purpose/elements; `frontend-plan.md` and `architecture.md` | The page's specific resource and `api-contract.md` for its data endpoint | RTL, route, states, and no undocumented behavior |
| Read API/service | `api-contract.md`, `backend-plan.md`, `architecture.md` | Actual source feeding the DTO; `cahier_charge.md` for purpose | Method/path/params/DTO/status match, validation, and contract test |
| Content import/mapping | Original resource itself (Markdown/TXT/CSV/image), `backend-plan.md`, `api-contract.md` | `cahier_charge.md` for presentation function, `infra-plan.md` for file location | Provenance, preserved text/links, duplicates/missing fields, before/after comparison |
| Search | `cahier_charge.md`, API Contract, Frontend/Backend plans | Resources for each type and verified database fields | `q` and filters supported by contract/data; no invented language enhancement |
| DB/Atlas/schema | Architecture, API Contract, Backend Plan, Infra Plan | Atlas inventory and relevant source files | Change plan review, least privilege, non-production test, suitable rollback/backup |
| Hosting/deployment/settings | `infra-plan.md`, `master-plan.md`, Architecture | HTTPS/CORS/secret requirements from contract/specifications | Staging/health/smoke; approval before production or external cost/account |
| Specification edit | `cahier_charge.md`, relevant resources, prior Phase files | Prior document methodology, if needed | Independent check from `Agents.md`; do not edit an old file to hide a conflict |

An implementation task does not need unrelated resources reread. The Verification Agent follows `Agents.md` precisely and rereads relevant requirements and sources for every Phase before judging.

## 5. Task Assignment and Dependencies

- Split work into a small unit with one outcome, such as an endpoint with a contract test, a page with its states, or mapping review for a specific resource.
- Do not start before the dependency in `master-plan.md` is complete. A shell UI or contract-matching test fixtures may be built, but fixtures must be labeled and prevented from appearing as real records.
- The Orchestrator maintains the Backend/Frontend contract. Any DTO or endpoint change requires a documented update to the contract, plans, and affected tests before consumers are merged.
- Parallel work is allowed only after defining the shared interface and non-conflicting file boundaries. Data imports or production DB changes are not uncoordinated parallel tasks.
- Creating a plan/report/test is not evidence of deployment or a real connection unless a runtime record proves it.

### Phase Gates from `master-plan.md`

1. **Phase 0 — Scope and inventory:** Check file/image sources, mapping, available Atlas schema/access, and gaps. Record the image path mismatch between `resources/images/` in the specification and actual `ressources/ghannouchi_all_images/` folder. Do not guess schemas or counts.
2. **Phase 1 — Foundation:** React + Vite, Node.js + Express, MongoDB Atlas, API client, eight routes, and health, without secret exposure.
3. **Phase 2 — Content:** Approved mapping/schema/import and fidelity, rights, and source review. No broad production writes before review.
4. **Phase 3 — API:** Agreed read endpoints and contract/state tests, with no public write endpoint or CMS.
5. **Phase 4 — Interfaces:** Eight pages with their goals, loading/error/empty states, RTL, and approved links.
6. **Phase 5 — Search:** Only types, fields, and filters established by contract and data; no external search service without a decision.
7. **Phase 6 — Acceptance:** Integration, security, accessibility, and quality reviews with tests and gaps documented.
8. **Phase 7 — Deployment:** Staging then public deployment after owner approval, health/smoke check, and rollback plan.

After each gate, the Orchestrator documents changes, tests, and open defects and prevents dependent work from starting if a required criterion remains unmet.

## 6. Build and Anti-hallucination Rules

The Build Agent follows these rules on every task:

- Implement only what was requested. Do not add pages, user roles, CMS, news, login, uploads, comments, APIs, or infrastructure services just because they are familiar or appeared in an earlier template.
- Do not invent a title, date, quotation, speaker attribution, book cover, link, filename, or bibliographic detail. Actual content comes from `ressources/` after matching. If a field is absent, leave it absent/show an appropriate state and record an Open Question.
- Preserve original attribution when available. A source link does not prove it works or that the material is licensed for publication; do not modify it or rehost the material without verification.
- Do not treat placeholder examples or fixtures as historical text or source data; never mix them into production records.
- Do not add an endpoint, parameter, status, DTO field, validation rule, or sorting behavior beyond `api-contract.md`. If the request is not covered by the contract, stop and raise a change request before implementation.
- Do not add a collection, field, index, or migration without inspecting the resource/Atlas, documenting the need, reviewing dependencies, and preparing suitable verification/rollback.
- Do not change React/Vite, Node/Express, or MongoDB Atlas or add a framework, dependency, or service (cache/queue/CDN/storage/analytics) merely as a preference. Provide rationale/comparison and request approval first.
- Never put a secret, URI, or credentials in Git, frontend bundle, logs, or prompts; do not use production data in local tests.
- Preserve Arabic, RTL direction, phone/desktop requirements, and loading/empty/error states where applicable.
- When sources conflict, record both filenames and locations and follow source priority. Do not resolve conflicting factual content from memory or personal preference.

## 7. Review, Tests, and Verification

### Implementation Code Review

At handoff, the Build Agent summarizes changed files, behavior, tests and results, any authorized new settings, and what was not verified. QA/Code Reviewer checks read-only:

- Task scope matches the phase and assignment files.
- API request/response/status matches contract and separates user errors from internal errors.
- Secrets are safe and database access remains server-side, unavailable to the browser.
- Content source, attribution, links, and image paths are preserved and test records are absent from production.
- Loading/error/empty states, RTL, responsiveness, navigation, and keyboard access for the relevant UI.
- Available tests cover the change, and warnings/gaps beyond tool coverage are clear.

Classify each finding as blocking, medium, or minor, with file/line, evidence, impact, and suggested action. The reviewer does not make implicit fixes; create a separate fix assignment if needed.

### Specification File Audit

After creating or editing an implementation-plan document in `docs/`, the Verification Agent reads `Agents.md`, `cahier_charge.md`, relevant resources, the document, and its dependencies. The audit is read-only and returns a clear verdict:

- **PASS:** No confirmed conflict, invention, or omission.
- **PASS WITH NOTES:** Compatible, with notes that do not block the next phase.
- **FAIL:** Confirmed conflict/invention/omission; fix the file and rerun the audit before proceeding.

Separate structural, content, consistency, and prior-project leakage findings; show assumptions and open questions. Do not measure the file against `principales files/` requirements or prior-project content. Unresolved questions are not confirmed violations.

## 8. Human Approval and Change Management

The Orchestrator pauses and requests an owner decision before:

- Changing page/feature scope or accepting new undocumented content/rules.
- Changing the contract, schema, or data; performing a bulk import or any operation that may affect production.
- Adding a dependency/service/paid account, host/domain/CORS origin, or changing a security setting.
- Creating/rotating credentials, expanding access permissions, or changing backup/recovery policy.
- Public deployment, production changes, or deletion/rewriting data.

Scoped reversible work within scope, such as improving display of a documented field or adding a unit test, does not need a user question unless it reveals an out-of-scope decision.

### Change Request Flow

1. Record the reason, supporting `cahier_charge.md` requirement or resource item, impact on Architecture/API/Backend/Frontend/Infra/Master Plan, tests, and rollback.
2. Classify as contract-preserving fix, requirement/interface/data change, or infrastructure decision.
3. The Orchestrator checks dependencies and determines needed approvals. The Build Agent does not implement category two/three changes before the decision.
4. After approval, update the dependent source document first, then files, consumers, and affected tests; rerun independent verification for changed specification files.
5. Record version, files, evidence, and decision. If rejected, the current specification remains in force.

## 9. Error Handling and Rollback

- **Test or contract failure:** Stop dependent merge/handoff, attach concise error and reproduction steps, and identify whether the cause is data, implementation, or specification mismatch. Do not weaken the test or change the contract just to pass.
- **Missing data/link/image:** Return to the source and record a clear state or open question; do not replace the item with invented content.
- **Atlas connection failure:** Show the end user an understandable error without sensitive details; do not replace production results with fixtures. Check URI, network, and permissions in a secure location.
- **Reversible harmful change:** Use diff/version control to revert the specific change, rerun tests, and record the decision; do not erase unrelated work.
- **Database change or public deployment:** Stop and escalate immediately; do not restore production, delete data, or rotate secrets on the owner's behalf without authorization. Follow the approved plan version and record action effects.
- **Document conflict:** Record each reference/location and follow the source order in §2. If conflicting factual data cannot be resolved by priority, log an Open Question and do not present an unsupported claim.

## 10. Assignment Deliverables and Prompt Templates

### Implementation Task Template

```text
Task: <one behavior/change>
Phase: <implementation phase and number from master-plan.md, not specification document Phase>
Type: <Frontend | Backend | Data | Integration | Infrastructure | Test>
Relevant requirements: <section/location in cahier_charge.md>
Content/source: <actual resource path or: not applicable>
Required documents: <relevant new files>
Dependencies/gate: <what must pass first>
Allowed files: <exact paths>
Prohibited files: <exact paths>
Acceptance criteria: <verifiable outcomes>
Expected tests: <existing test names/verification; do not assume unknown scripts>
Constraints: do not add an unapproved endpoint/schema/feature/dependency; do not invent content; stop on conflict or out-of-scope need.
Before implementation: restate scope and dependencies, and list files to touch.
After implementation: summarize diff, actual tests/results, and limits/open questions.
```

### Read-only Review Template

```text
Review the change read-only against the assignment and listed documents.
Return: (1) findings by severity with file/line, (2) scope/contract gaps, (3) test gaps, (4) remaining risks.
Do not fix files in the review task, and do not treat principales files as a requirements source.
```

### Specification Audit Template

```text
Read Agents.md, cahier_charge.md, all relevant ressources, and the current Phase document and its dependencies.
Check structure against cahier_charge.md and content against ressources, then consistency, Phase boundaries, and prior-project leakage.
Do not edit any file. Return PASS / PASS WITH NOTES / FAIL, specific locations/references, assumptions, and open questions.
```

## 11. Handoff Documentation and Task Completion

Every handoff states: phase/task ID, approved scope, changed files, requirements/resource references, tests run and results, tests not run and why, notes/risks/open questions, and review decision. Do not say “verified,” “deployed,” or “connected to database” without evidence from an actual run.

Before closing a `master-plan.md` phase gate, the Orchestrator confirms its criteria, not merely that agent tasks ended, and retains links to suitable evidence/test logs. Do not move to a later gate while a blocking defect or required approval remains open.

## 12. Assumptions and Open Questions

### Declared Operational Assumptions

- Orchestrator, Build, Review, and Verification are AI workflow roles, not end-user roles or product permissions.
- Default workflow is scoped assignment and independent review; agent count and AI provider are not prescribed.
- Any tests/fixtures used before real data is available are isolated and labeled.

### Open Questions for the Implementation Team

- What repository/environment, commands, and actual tests are available?
- Is non-production Atlas access available, and what is the actual data/schema status?
- Which asset path is approved between `resources/images/` and `ressources/ghannouchi_all_images/`, and what rights apply to each item?
- What host/domain/deployment environments and secret/backup/recovery policies are approved?
- Is there a data-backed rule for featured/recent content or advanced Arabic search? If not, an Agent must not create a substitute rule.
- A consistency note in `api-contract.md` previously called for reconciling old wording; under the resolved source priority, this is not an open question about the current release's page count and does not block the `cahier_charge.md` scope.
