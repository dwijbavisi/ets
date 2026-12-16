/**
  * Unit Tests: Multiverse, Universe Branching, Isolation & Registry Proxy
  * @module tests/unittests/multiverse
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies `multiverse.branch()`, `Universe` as a subtype of `Multiverse`,
  * parent-to-child entity/type cloning without parent mutation, cross-universe
  * isolation guards, and `UniverseNode` proxy read/write safety.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EntityType,
    EtsError,
    formatUei,
    multiverse,
    type Multiverse,
    type Universe,
    type UniverseNode,
} from '../../index.ts';


describe('Multiverse & Universe', () => {
    it('branches an isolated Universe from multiverse with built-in ets ontology', () => {
        const universe: Universe = multiverse.branch();
        const asMultiverse: Multiverse = universe;
        assert.equal(asMultiverse, universe);

        assert.equal(universe.has('ets://dogmatic'), true);
        assert.equal(universe.has('ets://ntt'), true);
        assert.equal(universe.has('ets://ntt-type'), true);
        assert.equal(universe.has('ets://attrib/str'), true);
        assert.equal(universe.has('ets://attrib/num'), true);
        assert.equal(universe.has('ets://attrib/bool'), true);
        assert.equal(universe.has('ets://attrib/tuple'), true);
        assert.equal(universe.has('ets://attrib/list'), true);
        assert.equal(universe.has('ets://attrib/struct'), true);
        assert.equal(universe.has('ets://uei'), true);

        // Built-in singletons are isolated per branch
        assert.notEqual(universe.ets.dogmatic, multiverse.ets.dogmatic);
        assert.notEqual(universe.ets.attrib.str, multiverse.ets.attrib.str);

        const custom = universe.ets.dogmatic.instance('app://boot');
        assert.equal(universe.has('app://boot'), true);
        assert.equal(multiverse.has('app://boot'), false);
        assert.equal(universe.resolve('app://boot'), custom);
    });

    it('clones parent entities and types on universe.branch() without mutating parent', () => {
        const parent: Universe = multiverse.branch();
        const PersonType = parent.ets.attrib.struct(
            {
                name: parent.ets.attrib.str,
                role: parent.ets.attrib.str('member'),
            },
            'org://types/person',
        );
        const EmployeeType = PersonType.extend('org://types/employee', {
            attributes: {
                level: parent.ets.attrib.num,
            },
        });
        const alice = EmployeeType.instance('org://people/alice', {
            name: 'Alice',
            role: 'member',
            level: 3,
        });
        const anon = EmployeeType.instance(undefined, {
            name: 'Anon',
            role: 'member',
            level: 1,
        });

        const child: Universe = parent.branch();
        assert.equal(child.has('org://types/person'), true);
        assert.equal(child.has('org://types/employee'), true);
        assert.equal(child.has('org://people/alice'), true);
        assert.equal(child.has(formatUei(PersonType.attributes.role.uei)), true);

        const clonedPersonType = child.resolve('org://types/person') as typeof PersonType;
        const clonedEmployeeType = child.resolve('org://types/employee') as typeof EmployeeType;
        const clonedAlice = child.resolve('org://people/alice') as typeof alice;

        assert.notEqual(clonedPersonType, PersonType);
        assert.notEqual(clonedEmployeeType, EmployeeType);
        assert.notEqual(clonedAlice, alice);
        assert.equal(clonedEmployeeType.extends(clonedPersonType), true);
        assert.equal(clonedAlice.instanceof(clonedEmployeeType), true);
        assert.equal(clonedAlice.instanceof(clonedPersonType), true);
        assert.deepEqual(clonedAlice.attributes, alice.attributes);

        // Child mutations do not leak to parent
        const ContractorType = clonedPersonType.extend('org://types/contractor', {
            attributes: {
                hourlyRate: child.ets.attrib.num,
            },
        });
        const bob = ContractorType.instance('org://people/bob', {
            name: 'Bob',
            role: 'member',
            hourlyRate: 100,
        });
        assert.equal(child.has('org://types/contractor'), true);
        assert.equal(child.has('org://people/bob'), true);
        assert.equal(parent.has('org://types/contractor'), false);
        assert.equal(parent.has('org://people/bob'), false);
        assert.equal(bob.instanceof(clonedPersonType), true);

        // Auto-generated instance IDs continue past parent's counter without collision
        const childAnon = clonedEmployeeType.instance(undefined, {
            name: 'ChildAnon',
            role: 'member',
            level: 2,
        });
        assert.notEqual(childAnon.uei.identifier, anon.uei.identifier);
    });

    it('rejects cross-universe type references and cross-universe registration', () => {
        const u1: Universe = multiverse.branch();
        const u2: Universe = multiverse.branch();

        const u1Type = u1.ets.attrib.struct({ name: u1.ets.attrib.str }, 'u1://types/item');
        const u1Entity = u1Type.instance('u1://items/one', { name: 'One' });

        assert.throws(
            () => new EntityInstance('u2://items/bad', { universe: u2, type: u1Type }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cross-universe entity type "u1://types/item" is not allowed';
            },
        );
        assert.throws(
            () => new EntityType('u2://types/bad', { universe: u2, extends: u1Type }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cross-universe parent entity type "u1://types/item" is not allowed';
            },
        );
        assert.throws(
            () => u2.register(u1Entity),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cross-universe registration of "u1://items/one" is not allowed';
            },
        );
        assert.throws(
            () => u1Entity.instanceof(u2.ets.dogmatic),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cross-universe target entity type "ets://dogmatic" is not allowed';
            },
        );
        assert.throws(
            () => u1Type.extends(u2.ets.dogmatic),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cross-universe target entity type "ets://dogmatic" is not allowed';
            },
        );
    });

    it('returns undefined for missing paths without auto-vivifying and validates writes', () => {
        const universe: Universe = multiverse.branch();

        // Reading missing namespaces/segments must not pollute the registry
        assert.equal(universe.crm, undefined);
        assert.equal(universe.has('crm://nonexistent'), false);

        const first = new EntityInstance('crm://customers/alice', { universe });
        const crmAfterFirst = universe.resolve('crm://customers/alice');
        assert.equal(crmAfterFirst, first);
        assert.equal((universe['crm'] as unknown as UniverseNode | undefined)?.nonexistent, undefined);

        // Registering at a previously-read missing segment must succeed without false sub-branch collision
        const second = new EntityInstance('crm://nonexistent', { universe });
        assert.equal(universe.resolve('crm://nonexistent'), second);
        const crmNode = universe['crm'] as unknown as UniverseNode;
        assert.equal(crmNode.customers !== undefined, true);
        assert.equal((crmNode.customers as UniverseNode).alice, first);

        // Symbol reads return undefined; non-string/invalid has/resolve return false/undefined
        assert.equal((universe as unknown as Record<symbol, unknown>)[Symbol.toStringTag], undefined);
        assert.equal((universe.crm as unknown as Record<symbol, unknown>)[Symbol.toStringTag], undefined);
        assert.equal(universe.has(123 as unknown as string), false);
        assert.equal(universe.resolve(123 as unknown as string), undefined);

        // Reject root namespace overwrites, symbol writes, non-entity writes, and mismatched paths
        assert.throws(
            () => {
                (universe as unknown as Record<string, unknown>).crm = {};
            },
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot overwrite root namespace "crm" directly; register entities via UEI or assign to a child path';
            },
        );
        assert.throws(
            () => {
                (universe.crm as unknown as Record<symbol, unknown>)[Symbol('bad')] = first;
            },
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Universe keys must be strings';
            },
        );
        assert.throws(
            () => {
                (universe.crm as unknown as Record<string, unknown>).rogue = { fake: true };
            },
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot assign non-entity value at "crm://rogue"';
            },
        );
        assert.throws(
            () => {
                (universe.crm as unknown as Record<string, unknown>).wrongName = first;
            },
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot assign entity "crm://customers/alice" at mismatched path "crm://wrongName"';
            },
        );
        assert.throws(
            () => {
                universe.register({ fake: true } as unknown as EntityInstance);
            },
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Cannot register non-entity value in universe';
            },
        );

        // Assigning an unbound EntityInstance at its matching path registers it cleanly
        const unboundEntity = Object.create(EntityInstance.prototype) as EntityInstance;
        (unboundEntity as unknown as { uei: typeof first.uei; type: typeof universe.ets.dogmatic }).uei = {
            namespace: 'crm',
            segments: ['customers'],
            identifier: 'carol',
        };
        (unboundEntity as unknown as { type: typeof universe.ets.dogmatic }).type = universe.ets.dogmatic;
        ((universe['crm'] as unknown as UniverseNode)['customers'] as unknown as Record<string, unknown>).carol = unboundEntity;
        assert.equal(universe.resolve('crm://customers/carol'), unboundEntity);
    });
});
