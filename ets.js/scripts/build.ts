/**
  * Build Script for `@crabwire/ets.js`
  * @module scripts/build
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Emits the distributable package artifacts into `dist/`:
  * - Minified ESM JavaScript (`dist/index.min.js`)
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
        treeShaking: true,
        legalComments: 'none',
        drop: ['debugger'],
        banner: {
            js: '/*! @crabwire/ets.js | GPL-3.0-or-later */',
        },
        sourcemap: false,
        outfile: join(outDir, 'index.min.js'),
        logLevel: 'info',
    });

    const tscScript: string = join('node_modules', 'typescript', 'bin', 'tsc');

    execFileSync(
        process.execPath,
        [
            tscScript,
            '--project',
            'tsconfig.build.json',
        ],
        {
            stdio: 'inherit',
        },
    );
}

await runBuild();
