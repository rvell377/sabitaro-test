/**
 * Sabitaro Core Regression Test Runner
 * Executes the 7 core regression suites + test_version_integrity.js,
 * prints a clean pass/fail summary table, and exits with code 1 if any suite fails.
 */

const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');

const TEST_SUITES = [
    'scratch/test_version_integrity.js',
    'scratch/test_priority1_bugs.js',
    'scratch/test_remaining_priority1_2_bugs.js',
    'scratch/test_step1_balance.js',
    'scratch/test_step2_cm_rebalance.js',
    'scratch/test_step3_pacing_validation.js',
    'scratch/test_step4_scale_audit.js',
    'scratch/qa_independent_audit_v016.js',
    'scratch/test_phase2_ui_bugfixes.js',
    'scratch/test_phase3_pre_cryst_pacing.js',
    'scratch/test_phaseA_p0_audit_fixes.js',
    'scratch/test_phaseB_p1_audit_fixes.js',
    'scratch/test_phaseC_new_features.js',
    'scratch/test_bgm_expansion.js',
    'scratch/test_stats_and_news_tracking.js',
    'scratch/test_precision_input.js',
    'scratch/test_rps_consistency_and_ic_cleanup.js',
    'scratch/test_sacrifice_and_timewarp.js',
    'scratch/test_audit_v2_and_user_fixes.js',
    'scratch/test_v017_final_content.js',
    'scratch/test_v01612_idle_and_ct_caps.js',
    'scratch/test_v01618_audit_remediation.js'
];

console.log('========================================================================');
console.log('  Sabitaro Core Regression Test Runner');
console.log('========================================================================\n');

const results = [];
const totalStart = Date.now();

for (const suite of TEST_SUITES) {
    const start = Date.now();
    const proc = spawnSync(process.execPath, [suite], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 120000
    });
    const elapsedMs = Date.now() - start;
    const ok = proc.status === 0 && !proc.error;

    results.push({
        suite,
        ok,
        status: proc.status,
        elapsedMs,
        stdout: proc.stdout || '',
        stderr: proc.stderr || '',
        error: proc.error ? proc.error.message : null
    });

    const tag = ok ? '[PASS]' : '[FAIL]';
    console.log(`${tag} ${suite} (${elapsedMs}ms)`);

    if (!ok) {
        console.log('--- Failure Output ---');
        if (proc.error) console.log(`Error: ${proc.error.message}`);
        if (proc.stdout) console.log(proc.stdout.trim());
        if (proc.stderr) console.log(proc.stderr.trim());
        console.log('----------------------\n');
    }
}

const totalMs = Date.now() - totalStart;
const passCount = results.filter(r => r.ok).length;
const failCount = results.length - passCount;

console.log('\n========================================================================');
console.log('  Summary');
console.log('========================================================================');
console.log(`${'Suite'.padEnd(48)} | ${'Status'.padEnd(6)} | Time`);
console.log(`${'-'.repeat(48)}-+-${'-'.repeat(6)}-+--------`);
for (const r of results) {
    const statusStr = r.ok ? 'PASS' : 'FAIL';
    console.log(`${r.suite.padEnd(48)} | ${statusStr.padEnd(6)} | ${r.elapsedMs}ms`);
}
console.log('========================================================================');
console.log(`Total: ${passCount}/${results.length} passed, ${failCount} failed (${totalMs}ms)`);

process.exit(failCount > 0 ? 1 : 0);
