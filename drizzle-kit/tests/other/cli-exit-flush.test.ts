import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

// Regression test for https://github.com/drizzle-team/drizzle-orm/issues/6829:
// `drizzle-kit export --sql` wrote only part of its SQL when stdout was a pipe,
// because the handler called process.exit() while the pipe write was still
// pending. Node writes to pipes asynchronously, so exiting immediately after
// printing discards whatever has not reached the reader yet.
describe('exitAfterFlush', () => {
	test('large stdout and stderr writes reach a pipe in full before exiting', () => {
		const utilsPath = resolve(process.cwd(), 'src/cli/utils.ts');
		const size = 1024 * 1024;
		const script = `
			import { exitAfterFlush } from ${JSON.stringify(utilsPath)};
			process.stdout.write('x'.repeat(${size}));
			process.stderr.write('y'.repeat(${size}));
			await exitAfterFlush(3);
		`;

		const result = spawnSync(process.execPath, ['--import', 'tsx', '--input-type=module', '--eval', script], {
			cwd: process.cwd(),
			encoding: 'utf8',
			maxBuffer: 4 * 1024 * 1024,
		});

		expect(result.status).toBe(3);
		expect(result.stdout).toBe('x'.repeat(size));
		expect(result.stderr).toBe('y'.repeat(size));
	});
});
