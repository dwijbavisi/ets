/**
  * Unit Tests: UEI Parsing, Formatting, Equality & Collision Detection
  * @module tests/unittests/uei
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies `parseUei`, `formatUei`, `ueiEquals`, malformed UEI and non-object
  * runtime validation, and UEI collision guards (duplicate leaf, leaf-under-branch,
  * and branch-under-leaf).
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EtsError,
    formatUei,
    multiverse,
    parseUei,
    ueiEquals,
    type Universe,
} from '../../index.ts';


describe('UEI Utilities & Collision Prevention', () => {
    it('parses and formats valid UEIs with and without segments', () => {
        const flat = parseUei('crm://alice');
        assert.deepEqual(flat, {
            namespace: 'crm',
            segments: [],
            identifier: 'alice',
        });
        assert.equal(formatUei(flat), 'crm://alice');

        const nested = parseUei('fulfillment://orders/2026/ord-1001');
        assert.deepEqual(nested, {
            namespace: 'fulfillment',
            segments: ['orders', '2026'],
            identifier: 'ord-1001',
        });
        assert.equal(formatUei(nested), 'fulfillment://orders/2026/ord-1001');
    });

    it('compares UEIs for exact equality', () => {
        assert.equal(ueiEquals(parseUei('crm://a/x'), parseUei('crm://a/x')), true);
        assert.equal(ueiEquals(parseUei('crm://a/x'), parseUei('catalog://a/x')), false);
        assert.equal(ueiEquals(parseUei('crm://a/x'), parseUei('crm://a/b/x')), false);
        assert.equal(ueiEquals(parseUei('crm://a/x'), parseUei('crm://b/x')), false);
        assert.equal(ueiEquals(parseUei('crm://a/x'), parseUei('crm://a/y')), false);
    });

    it('rejects malformed UEIs and invalid runtime arguments with EtsError', () => {
        assert.throws(() => parseUei(''), EtsError);
        assert.throws(() => parseUei(null as unknown as string), EtsError);
        assert.throws(() => parseUei('no-scheme'), EtsError);
        assert.throws(() => parseUei('://id'), EtsError);
        assert.throws(() => parseUei('crm://'), EtsError);
        assert.throws(() => parseUei('crm://customers//alice'), EtsError);
        assert.throws(() => parseUei('crm://customers/'), EtsError);
        assert.throws(() => parseUei('c rm://alice'), EtsError);
        assert.throws(() => parseUei('c:m://alice'), EtsError);
        assert.throws(() => parseUei('crm://bad segment/alice'), EtsError);

        assert.throws(() => formatUei(null as unknown as ReturnType<typeof parseUei>), EtsError);
        assert.throws(() => formatUei({ namespace: '', segments: [], identifier: 'id' }), EtsError);
        assert.throws(() => formatUei({ namespace: 'crm', segments: ['s'], identifier: '' }), EtsError);
        assert.throws(() => formatUei({ namespace: 'crm', segments: [''], identifier: 'id' }), EtsError);
        assert.throws(() => formatUei({ namespace: 'crm', segments: ['a/b'], identifier: 'id' }), EtsError);
        assert.throws(
            () => formatUei({ namespace: 'crm', segments: 'not-array' as unknown as string[], identifier: 'id' }),
            EtsError,
        );

        assert.throws(
            () => ueiEquals(null as unknown as ReturnType<typeof parseUei>, parseUei('crm://a')),
            EtsError,
        );
    });

    it('prevents duplicate UEIs, leaf-under-branch, and branch-under-leaf collisions', () => {
        const universe: Universe = multiverse.branch();
        new EntityInstance('crm://customers/alice', { universe });

        // Exact duplicate
        assert.throws(
            () => new EntityInstance('crm://customers/alice', { universe }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'UEI collision: "crm://customers/alice" is already registered';
            },
        );

        // Nested under existing leaf
        assert.throws(
            () => new EntityInstance('crm://customers/alice/profile', { universe }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'UEI collision: segment "alice" in "crm://customers/alice/profile" conflicts with existing entity "crm://customers/alice"';
            },
        );

        // Leaf colliding with existing sub-branch
        assert.throws(
            () => new EntityInstance('crm://customers', { universe }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'UEI collision: identifier "customers" in "crm://customers" conflicts with existing sub-branch';
            },
        );
    });
});
