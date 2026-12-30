import { describe, it, expect } from 'vitest';
import { parseReport, filterCases, totals, failureGroup, budgetFailure } from '../src/report';
import demo from '../src/demo.json';
describe('Tracebench reports', () => {
  const report = parseReport(demo);
  it('uses the actual CLI totals', () => { expect(report.passed).toBe(1); expect(report.failed).toBe(2); expect(totals(report)).toEqual({failures:11,budgets:4}); });
  it('matches statuses and failure content', () => { expect(filterCases(report,'passed','').map(x=>x.id)).toEqual(['unknown-account']); expect(filterCases(report,'failed','BASELINE')).toHaveLength(1); });
  it('rejects malformed or contradictory results', () => { expect(()=>parseReport({passed:0,failed:1,results:[{id:'foo',passed:true,failures:[]}]})).toThrow(); expect(()=>parseReport({results:[{id:'foo',passed:false,failures:[3]}]})).toThrow(); });
  it('accepts empty reports', () => { expect(parseReport({passed:0,failed:0,results:[]}).results).toEqual([]); });
  it('parses baseline comparisons without inferring passing budgets', () => { expect(budgetFailure('latency_ms vs baseline (+20%): 1920 exceeds limit 1260')).toEqual({actual:1920,limit:1260,unit:'ms',baseline:true}); expect(budgetFailure('cost_usd: 0.001 exceeds limit 0.002')).toBeNull(); expect(failureGroup('tool sequence: expected []')).toBe('Tools'); });
});
