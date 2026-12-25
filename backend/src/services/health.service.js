// Phase 1 health reports application readiness only; Atlas connectivity is not configured or implied.
export function getApplicationReadiness() {
  return { status: 'ok' };
}
