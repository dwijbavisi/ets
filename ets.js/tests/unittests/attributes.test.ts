/**
  * Unit Tests: Parametric Attribute Types, Specialization Caching & Function Prototype
  * @module tests/unittests/attributes
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies `str`, `num`, `bool`, `tuple`, `list`, and `struct` parametric
  * factories, `EntityType` + `Function.prototype` preservation (`in`, `call`, `bind`),
  * canonical specialization memoization, and cross-namespace collision prevention.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EntityType,
    EtsError,
    multiverse,
    type Universe,
} from '../../index.ts';


describe('Parametric Attribute Types', () => {
    it('preserves EntityType and Function.prototype semantics on callable attributes', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, tuple, list, struct } = universe.ets.attrib;

        for (const attribType of [str, num, bool, tuple, list, struct]) {
            assert.equal(typeof attribType, 'function');
            assert.equal(attribType instanceof EntityType, true);
            assert.equal(attribType instanceof EntityInstance, true);
            assert.equal(typeof attribType.call, 'function');
            assert.equal(typeof attribType.bind, 'function');
            assert.equal('uei' in attribType, true);
            assert.equal('call' in attribType, true);
            assert.equal('nonexistentProp' in attribType, false);
        }

        const calledViaCall = (str as (value?: string) => ReturnType<typeof str>).call(undefined, 'vip');
        assert.equal(calledViaCall.extends(str), true);
        assert.equal(calledViaCall, str('vip'));
    });

    it('memoizes canonical specializations and isolates empty vs literal "empty"', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, tuple, list, struct } = universe.ets.attrib;

        assert.equal(str(), str());
        assert.equal(num(), num());
        assert.equal(bool(), bool());
        assert.equal(tuple(), tuple());
        assert.equal(struct({}), struct({}));

        assert.notEqual(str(''), str('empty'));
        assert.equal(str('vip'), str('vip'));
        assert.equal(num(30), num(30));
        assert.equal(bool(true), bool(true));
        assert.equal(list(universe.ets.uei), list(universe.ets.uei));
        assert.equal(tuple(num, str), tuple(num, str));
        assert.equal(
            struct({ code: str, count: num }),
            struct({ code: str, count: num }),
        );

        // Custom UEI bypasses specialized cache and registers in domain namespace
        const CustomNum = num(30, 'billing://types/net-30');
        assert.notEqual(CustomNum, num(30));
        assert.equal(CustomNum.extends(num), true);
        assert.equal(universe.has('billing://types/net-30'), true);
    });

    it('prevents cross-namespace specialized UEI collisions on matching identifiers', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, tuple, list, struct } = universe.ets.attrib;

        const CrmId = str(undefined, 'crm://types/id');
        const CatalogId = str(undefined, 'catalog://types/id');

        const CrmIdList = list(CrmId);
        const CatalogIdList = list(CatalogId);
        assert.notEqual(CrmIdList, CatalogIdList);

        const PairA = tuple(CrmId, num);
        const PairB = tuple(CatalogId, num);
        assert.notEqual(PairA, PairB);

        const StructA = struct({ 'a/b': CrmId });
        const StructB = struct({ 'a/b': CatalogId });
        assert.notEqual(StructA, StructB);
    });

    it('validates runtime arguments to parametric attribute factories', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, tuple, list, struct } = universe.ets.attrib;

        assert.throws(() => str(123 as unknown as string), EtsError);
        assert.throws(() => num('123' as unknown as number), EtsError);
        assert.throws(() => bool('true' as unknown as boolean), EtsError);
        assert.throws(() => str('ok', 123 as unknown as string), EtsError);
        assert.throws(() => list('not-a-type' as unknown as EntityType), EtsError);
        assert.throws(() => tuple('not-a-type' as unknown as EntityType), EtsError);
        assert.throws(() => struct(null as unknown as Record<string, EntityType>), EtsError);
        assert.throws(() => struct({ bad: {} as unknown as EntityType }), EtsError);

        // Guard against incompatible entity occupying a specialized UEI
        universe.ets.dogmatic.instance('ets://attrib/specialized/str/default');
        assert.throws(
            () => str(),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Specialized UEI "ets://attrib/specialized/str/default" is occupied by an incompatible entity';
            },
        );
    });
});
