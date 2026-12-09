/**
  * Build script for `@crabwire/ets.js`.
  *
  * Emits:
  * - ESM JavaScript (`dist/index.min.js`)
  * - TypeScript declarations (`dist/index.d.ts`)
  */

'use strict';

import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { build } from 'esbuild';

/**
  * Execute the package build into `dist/`.
  *
  * Returns
  * -------
  * @returns {Promise<void>}
  *     Resolves once ESM JS and declaration outputs are emitted.
  */
async function runBuild(): Promise<void> {
    const outDir: string = 'dist';
    rmSync(outDir, { recursive: true, force: true });
    mkdirSync(outDir, { recursive: true });

    await build({
        entryPoints: ['index.ts'],
        bundle: false,
        platform: 'neutral',
        target: 'esnext',
        format: 'esm',
        minify: true,
        sourcemap: false,
        outfile: join(outDir, 'index.min.js'),
        logLevel: 'info',
    });

    const tscBinary: string = process.platform === 'win32'
        ? join('node_modules', '.bin', 'tsc.cmd')
        : join('node_modules', '.bin', 'tsc');

    execFileSync(
        tscBinary,
        [
            'index.ts',
            '--ignoreConfig',
            '--declaration',
            '--emitDeclarationOnly',
            '--outDir',
            outDir,
            '--strict',
            '--noUncheckedIndexedAccess',
            '--erasableSyntaxOnly',
            '--target',
            'ESNext',
            '--module',
            'NodeNext',
            '--moduleResolution',
            'NodeNext',
            '--skipLibCheck',
            '--types',
            'node',
        ],
        {
            stdio: 'inherit',
            shell: process.platform === 'win32',
        },
    );
}

await runBuild();
