export type CaseResult = { id: string; passed: boolean; failures: string[] };
export type Report = { passed: number; failed: number; results: CaseResult[] };
export type Filter = 'all' | 'failed' | 'passed';
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parseReport(raw: unknown): Report {
  if (!record(raw) || !Array.isArray(raw.results)) throw new Error('Expected a Tracebench report with a results array.');
  const results: CaseResult[] = raw.results.map((item, index) => {
    if (!record(item) || typeof item.id !== 'string' || typeof item.passed !== 'boolean' || !Array.isArray(item.failures) || !item.failures.every(f => typeof f === 'string')) {
      throw new Error(`Invalid case at index ${index}.`);
    }
    if (item.passed !== (item.failures.length === 0)) throw new Error(`Status does not match failures in case ${item.id}.`);
    return { id: item.id, passed: item.passed, failures: item.failures as string[] };
  });
  const passed = results.filter(r => r.passed).length;
  const failed = results.length - passed;
  if (raw.passed !== passed || raw.failed !== failed) throw new Error('Report totals do not match the case results.');
  return { passed, failed, results };
}

export function filterCases(report: Report, filter: Filter, query: string): CaseResult[] {
  const search = query.trim().toLowerCase();
  return report.results.filter(result => (filter === 'all' || result.passed === (filter === 'passed'))
    && [result.id, ...result.failures].some(text => text.toLowerCase().includes(search)));
}

export type FailureGroup = 'Tools' | 'Output' | 'Latency' | 'Cost' | 'Other';
export function failureGroup(text: string): FailureGroup {
  if (text.startsWith('tool ')) return 'Tools';
  if (text.startsWith('output ')) return 'Output';
  if (text.startsWith('latency_ms')) return 'Latency';
  if (text.startsWith('cost_usd')) return 'Cost';
  return 'Other';
}
export function budgetFailure(text: string) {
  const match = /^(latency_ms|cost_usd)( vs baseline \(\+[\d.]+%\))?: ([\d.eE+-]+) exceeds limit ([\d.eE+-]+)$/.exec(text);
  if (!match) return null;
  const actual = Number(match[3]), limit = Number(match[4]);
  if (!Number.isFinite(actual) || !Number.isFinite(limit) || actual < 0 || limit < 0 || actual <= limit) return null;
  return { actual, limit, unit: match[1] === 'latency_ms' ? 'ms' : 'USD', baseline: Boolean(match[2]) };
}
export function totals(report: Report) {
  const checks = report.results.flatMap(r => r.failures);
  return { failures: checks.length, budgets: checks.filter(f => budgetFailure(f) !== null).length };
}
