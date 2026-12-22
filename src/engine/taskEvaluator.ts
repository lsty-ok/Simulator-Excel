import type {
  CriterionCheckResult,
  TaskDefinition,
  TaskEvaluationResult,
  WorkbookState,
} from '../types/game';
import { cellKey, computeWorkbook, fromA1 } from './spreadsheetEngine';

function valuesMatch(
  actual: string | number | boolean | null,
  expected: number | string | undefined,
  expectedType: 'number' | 'text' | 'nonEmpty',
  tolerance = 0.01
): boolean {
  if (expectedType === 'nonEmpty') {
    return actual !== null && actual !== undefined && String(actual).trim() !== '';
  }
  if (expected === undefined) return false;
  if (expectedType === 'number') {
    const num = typeof actual === 'number' ? actual : Number(actual);
    if (Number.isNaN(num)) return false;
    const expNum = Number(expected);
    return Math.abs(num - expNum) <= Math.max(tolerance, Math.abs(expNum) * 0.0001);
  }
  if (expectedType === 'text') {
    return String(actual ?? '').trim().toLowerCase() === String(expected).trim().toLowerCase();
  }
  return false;
}

export function evaluateTaskSubmission(
  task: TaskDefinition,
  workbook: WorkbookState,
  hintsUsedCount = 0
): TaskEvaluationResult {
  const computed = computeWorkbook(workbook);
  const criteriaResults: CriterionCheckResult[] = [];

  let earnedPoints = 0;
  let maxPoints = 0;
  let formulaScoreSum = 0;
  let valueScoreSum = 0;
  let tidyScoreSum = 0;

  for (const criterion of task.criteria) {
    maxPoints += criterion.points;
    const targetSheet =
      workbook.sheets.find((s) => s.name.toLowerCase() === criterion.sheetName.toLowerCase()) ||
      workbook.sheets[0];

    const coords = fromA1(criterion.cellAddress);
    if (!targetSheet || !coords) {
      criteriaResults.push({
        criterionId: criterion.id,
        label: criterion.label,
        cellAddress: criterion.cellAddress,
        passed: false,
        formulaOk: false,
        valueOk: false,
        actualFormula: '',
        actualValue: null,
        message: `Sheet "${criterion.sheetName}" atau sel ${criterion.cellAddress} tidak ditemukan.`,
        pointsEarned: 0,
        maxPoints: criterion.points,
      });
      continue;
    }

    const k = cellKey(coords.row, coords.col);
    const cell = targetSheet.cells[k];
    const raw = cell?.raw?.trim() ?? '';
    const computedSheet = computed.bySheetId[targetSheet.id];
    const actualVal = computedSheet?.values[k] ?? null;
    const hasError = Boolean(computedSheet?.errors[k]);

    // Check formula requirements
    let formulaOk = true;
    const requiredKeywords = criterion.requiredFormulaKeywords ?? [];
    if (requiredKeywords.length > 0) {
      if (!raw.startsWith('=')) {
        formulaOk = false;
      } else {
        const upperRaw = raw.toUpperCase();
        formulaOk = requiredKeywords.every((kw) => upperRaw.includes(kw.toUpperCase()));
      }
    }

    // Check computed value
    const valueOk =
      !hasError &&
      valuesMatch(actualVal, criterion.expectedValue, criterion.expectedType, criterion.tolerance ?? 0.5);

    // Check formatting tidiness
    const formatOk = !criterion.requireFormatted || Boolean(cell?.style?.numberFormat && cell.style.numberFormat !== 'general');

    const passed = formulaOk && valueOk;
    let pts = 0;
    if (passed) {
      pts = criterion.points;
    } else if (valueOk && !formulaOk) {
      pts = Math.round(criterion.points * 0.4); // Partial credit if hardcoded right answer without formula
    }

    earnedPoints += pts;
    formulaScoreSum += formulaOk ? 1 : 0;
    valueScoreSum += valueOk ? 1 : 0;
    tidyScoreSum += formatOk ? 1 : 0;

    let message = '';
    if (hasError) {
      message = `Terjadi error formula (${String(actualVal)}) pada ${criterion.cellAddress}.`;
    } else if (passed) {
      message = `Tepat! ${criterion.cellAddress} menggunakan formula dan menghasilkan nilai yang benar.`;
    } else if (!formulaOk && valueOk) {
      message = `Nilai benar, tetapi belum menggunakan formula wajib (${requiredKeywords.join(', ')}).`;
    } else if (formulaOk && !valueOk) {
      message = `Formula sudah menggunakan ${requiredKeywords.join(', ') || 'sintaks'}, namun hasilnya belum sesuai target.`;
    } else {
      message = `Sel ${criterion.cellAddress} masih kosong atau belum menggunakan formula yang tepat.`;
    }

    criteriaResults.push({
      criterionId: criterion.id,
      label: criterion.label,
      cellAddress: criterion.cellAddress,
      passed,
      formulaOk,
      valueOk,
      actualFormula: raw,
      actualValue: actualVal,
      message,
      pointsEarned: pts,
      maxPoints: criterion.points,
    });
  }

  const count = Math.max(1, task.criteria.length);
  const accuracy = Math.round((valueScoreSum / count) * 100);
  const completeness = Math.round(
    (criteriaResults.filter((c) => c.actualValue !== null && c.actualValue !== '').length / count) * 100
  );
  const efficiencyBase = Math.round((formulaScoreSum / count) * 100);
  const efficiency = Math.max(40, efficiencyBase - hintsUsedCount * 5);
  const tidiness = Math.round((tidyScoreSum / count) * 100);
  const timeliness = 100;

  const totalScore =
    maxPoints > 0 ? Math.min(100, Math.round((earnedPoints / maxPoints) * 100)) : 0;

  const passed = totalScore >= 75 && criteriaResults.every((r) => r.valueOk || r.passed);
  const grade: 'S' | 'A' | 'B' | 'C' =
    totalScore >= 95 ? 'S' : totalScore >= 85 ? 'A' : totalScore >= 75 ? 'B' : 'C';

  const multiplier = passed ? (totalScore >= 95 ? 1.15 : 1.0) : 0;
  const xpEarned = Math.round(task.xpReward * multiplier);
  const salaryEarned = Math.round(task.salaryReward * multiplier);
  const reputationEarned = passed ? task.reputationReward : 0;

  const feedbackSummary = passed
    ? totalScore >= 95
      ? 'Luar biasa! Semua perhitungan dan formula dikerjakan dengan akurat dan efisien.'
      : 'Kerja bagus! Laporan sudah memenuhi standar perusahaan dan siap dilaporkan ke atasan.'
    : 'Beberapa sel atau formula belum tepat. Periksa catatan kriteria di bawah dan gunakan petunjuk bila perlu.';

  return {
    passed,
    totalScore,
    grade,
    breakdown: {
      accuracy,
      completeness,
      efficiency,
      tidiness,
      timeliness,
    },
    criteriaResults,
    xpEarned,
    salaryEarned,
    reputationEarned,
    feedbackSummary,
  };
}
