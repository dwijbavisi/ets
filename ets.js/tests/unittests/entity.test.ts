/**
  * Unit Tests: Entity Dual Type, EntityInstance, EntityType & Hierarchy Validation
  * @module tests/unittests/entity
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies `Entity<T>` dual unboxed/wrapped assignability, `dogmatic`
  * self-reference, multi-level `extends`/`instanceof`, collision-free auto UEI
  * generation, cycle detection without zombie registration, and unbound-type guards.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EntityType,
    EtsError,
    multiverse,
    parseUei,
    type Entity,
    type Universe,
    type _str,
} from '../../index.ts';


describe('Entity, EntityInstance & EntityType', () => {
    it('allows raw unboxed values and EntityInstance to satisfy Entity<T>', () => {
        const universe: Universe = multiverse.branch();

        // Raw primitive assignable directly to Entity<_str>
        const rawStr: Entity<_str> = 'some string';
        assert.equal(rawStr, 'some string');

        const AccountType = universe.ets.attrib.struct(
            {
                email: universe.ets.attrib.str,
                active: universe.ets.attrib.bool,
            },
            'crm://types/account',
        );

        // Raw object assignable to Entity<typeof AccountType>
        const rawAccount: Entity<typeof AccountType> = {
            email: 'raw@example.com',
            active: true,
        };
        assert.deepEqual(rawAccount, { email: 'raw@example.com', active: true });

        // EntityInstance also assignable to Entity<typeof AccountType>
        const wrappedAccount: Entity<typeof AccountType> = AccountType.instance(
            'crm://accounts/a1',
            { email: 'wrapped@example.com', active: false },
        );
        assert.equal(wrappedAccount instanceof EntityInstance, true);
        assert.equal(wrappedAccount.instanceof(AccountType), true);
    });

    it('supports dogmatic self-reference, multi-level extends, and instanceof', () => {
        const universe: Universe = multiverse.branch();
        const { dogmatic, ntt, 'ntt-type': nttType } = universe.ets;

        assert.equal(dogmatic.type, dogmatic);
        assert.equal(dogmatic.parent, undefined);
        assert.equal(dogmatic.instanceof(dogmatic), true);
        assert.equal(dogmatic.extends(dogmatic), false);
        assert.equal(ntt.instanceof(dogmatic), true);
        assert.equal(nttType.extends(dogmatic), true);

        const BaseType = universe.ets.attrib.struct({}, 'app://types/base');
        const ChildType = BaseType.extend('app://types/child', {
            attributes: {
                label: universe.ets.attrib.str,
            },
        });
        const GrandChildType = ChildType.extend('app://types/grandchild', {
            attributes: {
                count: universe.ets.attrib.num,
            },
        });

        assert.equal(GrandChildType.extends(ChildType), true);
        assert.equal(GrandChildType.extends(BaseType), true);
        assert.equal(GrandChildType.extends(dogmatic), true);
        assert.equal(BaseType.extends(GrandChildType), false);

        const item = GrandChildType.instance('app://items/g1', {
            label: 'hello',
            count: 7,
        });
        assert.equal(item.instanceof(GrandChildType), true);
        assert.equal(item.instanceof(ChildType), true);
        assert.equal(item.instanceof(BaseType), true);
        assert.equal(item.instanceof(dogmatic), true);
        assert.equal(item.instanceof(universe.ets.attrib.str), false);
    });

    it('generates collision-free auto UEIs when instance() is called without a UEI', () => {
        const universe: Universe = multiverse.branch();
        const TagType = universe.ets.attrib.struct(
            { name: universe.ets.attrib.str },
            'tags://tag',
        );

        // Pre-register instance-1 to verify auto-generation skips collisions
        TagType.instance('tags://_instances/tag/instance-1', { name: 'manual' });
        const auto1 = TagType.instance(undefined, { name: 'auto1' });
        const auto2 = TagType.instance(undefined, { name: 'auto2' });

        assert.equal(auto1.uei.identifier, 'instance-2');
        assert.equal(auto2.uei.identifier, 'instance-3');
    });

    it('validates constructor options, cycle detection without zombie registration, and method args', () => {
        const universe: Universe = multiverse.branch();

        assert.throws(
            () => new EntityInstance('app://no-opts', undefined as unknown as never),
            EtsError,
        );
        assert.throws(
            () => new EntityInstance('app://no-universe', {}),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot construct entity without an owning universe, type, or parent';
            },
        );
        assert.throws(
            () => new EntityInstance('app://bad-universe', { universe: {} as unknown as Universe }),
            EtsError,
        );
        assert.throws(
            () => new EntityType('app://bad-opts', null as unknown as never),
            EtsError,
        );
        assert.throws(
            () => new EntityType('app://bad-attrs', {
                universe,
                attributes: { x: 'not-a-type' as unknown as EntityType },
            }),
            EtsError,
        );
        assert.throws(
            () => new EntityType('app://bad-attrs-shape', {
                universe,
                attributes: [] as unknown as Record<string, EntityType>,
            }),
            EtsError,
        );

        // Cycle detection must NOT leave 'app://types/cycle-c' registered in universe
        const nodeA = new EntityType('app://types/cycle-a', { universe });
        const nodeB = nodeA.extend('app://types/cycle-b');
        (nodeA as unknown as { parent: EntityType }).parent = nodeB;

        assert.throws(
            () => new EntityType('app://types/cycle-c', { extends: nodeB }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Circular extension detected for entity type "app://types/cycle-c"';
            },
        );
        assert.equal(universe.has('app://types/cycle-c'), false);

        // instanceof / extends reject invalid non-EntityType targets
        const entity = new EntityInstance('app://e1', { universe });
        assert.throws(() => entity.instanceof({} as unknown as EntityType), EtsError);
        assert.throws(() => nodeB.extends({} as unknown as EntityType), EtsError);

        // Unbound EntityType (not registered in any universe) is rejected consistently
        const unboundType = Object.create(EntityType.prototype) as EntityType;
        (unboundType as unknown as { uei: ReturnType<typeof parseUei> }).uei = parseUei('app://types/unbound');
        assert.throws(
            () => new EntityInstance('app://unbound-inst', { type: unboundType }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid entity type "app://types/unbound": not bound to any universe';
            },
        );
        assert.throws(
            () => unboundType.instance('app://unbound-inst'),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'EntityType "app://types/unbound" is not bound to any universe';
            },
        );
        assert.throws(
            () => unboundType.extend('app://types/unbound-child'),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'EntityType "app://types/unbound" is not bound to any universe';
            },
        );
    });
});
