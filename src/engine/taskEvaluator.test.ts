import test from 'node:test';
import assert from 'node:assert/strict';
import { createSeedDatabase } from '../data/seedData';
import { cellKey, cloneWorkbook } from './spreadsheetEngine';
import { evaluateTaskSubmission } from './taskEvaluator';
import { getCareerTierForXp } from './careerProgression';

test('Scenario 1 (Data_Penjualan_November.xlsx) passes when solved with real Excel formulas', () => {
  const db = createSeedDatabase();
  const task = db.tasks.find((t) => t.id === 'task_nov_sales')!;
  const ds = db.datasets.find((d) => d.id === task.datasetId)!;

  assert.ok(task);
  assert.ok(ds);
  // Check 150 rows exist (row 0 header + 150 rows = row 1..150)
  assert.ok(ds.sheets[0].cells[cellKey(150, 0)]);

  const wb = cloneWorkbook({
    sheets: ds.sheets,
    activeSheetId: ds.sheets[0].id,
  });

  // Incomplete submission fails
  const failResult = evaluateTaskSubmission(task, wb, 0);
  assert.equal(failResult.passed, false);

  // Fill required formulas in K3, K4, K7, K8, K9, K11
  wb.sheets[0].cells[cellKey(2, 10)] = { raw: '=SUM(H2:H151)', style: { numberFormat: 'currency' } };
  wb.sheets[0].cells[cellKey(3, 10)] = { raw: '=AVERAGE(H2:H151)', style: { numberFormat: 'currency' } };
  wb.sheets[0].cells[cellKey(6, 10)] = { raw: '=SUMIF(E2:E151,"Elektronik",H2:H151)', style: { numberFormat: 'currency' } };
  wb.sheets[0].cells[cellKey(7, 10)] = { raw: '=SUMIF(E2:E151,"Furnitur",H2:H151)', style: { numberFormat: 'currency' } };
  wb.sheets[0].cells[cellKey(8, 10)] = { raw: '=SUMIF(E2:E151,"ATK & Perlengkapan",H2:H151)', style: { numberFormat: 'currency' } };
  wb.sheets[0].cells[cellKey(10, 10)] = { raw: '=COUNTIF(E2:E151,"Elektronik")', style: { numberFormat: 'number' } };

  const passResult = evaluateTaskSubmission(task, wb, 0);
  assert.equal(passResult.passed, true);
  assert.equal(passResult.totalScore, 100);
  assert.equal(passResult.grade, 'S');
  assert.ok(passResult.xpEarned >= task.xpReward);
});

test('Career progression promotes Junior Admin to Staff Administrasi at 350 XP', () => {
  assert.equal(getCareerTierForXp(120).title, 'Junior Admin');
  assert.equal(getCareerTierForXp(350).title, 'Staff Administrasi');
  assert.equal(getCareerTierForXp(3200).title, 'Office Manager');
});
