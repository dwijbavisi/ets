/**
  * Unit Tests: On-Demand Schema Validation, parse, safeParse, parseJSON & serialize
  * @module tests/unittests/serialization
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies `EntityType.parse`, `EntityType.safeParse`, `EntityType.parseJSON`,
  * `EntityType.serialize`, `EntityInstance.serialize`, `EntityType.instance()`
  * payload validation, strict unknown-key rejection, `NaN`/`Infinity` guards,
  * and cloned constraint preservation across `universe.branch()`.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EntityType,
    EtsError,
    multiverse,
    type SafeParseResult,
    type Universe,
} from '../../index.ts';


describe('Schema Validation, Parsing & Serialization', () => {
    it('validates primitives, literals (with custom UEIs), and rejects NaN/Infinity', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, tuple, list } = universe.ets.attrib;

        assert.equal(str.parse('hello'), 'hello');
        assert.equal(num.parse(42), 42);
        assert.equal(bool.parse(false), false);

        assert.throws(
            () => str.parse(123),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected string, got number';
            },
        );
        assert.throws(
            () => num.parse(Number.NaN),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected finite number';
            },
        );
        assert.throws(
            () => num.parse(Number.POSITIVE_INFINITY),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected finite number';
            },
        );
        assert.throws(
            () => bool.parse('true'),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected boolean, got string';
            },
        );

        // Literal specializations (including custom UEIs)
        const Net30 = num(30, 'billing://types/net-30');
        const VipTier = str('vip', 'crm://types/vip-tier');
        assert.equal(Net30.parse(30), 30);
        assert.equal(VipTier.parse('vip'), 'vip');
        assert.throws(
            () => Net30.parse(15),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected 30, got 15';
            },
        );

        // Base unspecialized tuple/list and dogmatic/ntt-type
        assert.deepEqual(tuple.parse([1, 'a']), [1, 'a']);
        assert.deepEqual(list.parse([1, 2]), [1, 2]);
        assert.throws(
            () => tuple.parse('not-array'),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected array';
            },
        );
        assert.equal(universe.ets.dogmatic.parse('anything'), 'anything');
        assert.deepEqual(universe.ets['ntt-type'].parse({ a: 1 }), { a: 1 });
        assert.throws(
            () => universe.ets['ntt-type'].parse([]),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected an object for "ets://ntt-type"';
            },
        );

        // Subtype extending a primitive without extra struct attributes inherits validation
        const EmailType = str.extend('crm://types/email');
        assert.equal(EmailType.parse('a@b.com'), 'a@b.com');
        assert.throws(
            () => EmailType.parse(99),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected string, got number';
            },
        );

        // Empty struct subtype and standalone parentless EntityType
        const EmptySubStruct = universe.ets.attrib.struct({}).extend('crm://types/empty-sub');
        assert.deepEqual(EmptySubStruct.parse({}), {});
        const Standalone = new EntityType('crm://types/standalone', { universe });
        assert.equal(Standalone.parse('raw-value'), 'raw-value');
    });

    it('validates nested struct, tuple, list, uei, and strict extra/missing keys', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, tuple, list, struct } = universe.ets.attrib;

        const ItemType = struct(
            {
                id: universe.ets.uei,
                dims: tuple(num, num),
                tags: list(str),
                active: bool(true),
            },
            'catalog://types/item',
        );

        const validPayload = {
            id: { namespace: 'catalog', segments: ['items'], identifier: 'i-1' },
            dims: [10, 20],
            tags: ['hardware', 'sale'],
            active: true,
        };
        assert.deepEqual(ItemType.parse(validPayload), validPayload);

        // Reject non-object, missing attribute, extra attribute, invalid nested tuple/list/uei
        assert.throws(
            () => ItemType.parse(null),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected struct object';
            },
        );
        assert.throws(
            () => ItemType.parse({ ...validPayload, extra: 1 }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": unexpected attribute "extra"';
            },
        );
        assert.throws(
            () => ItemType.parse({ id: validPayload.id, dims: validPayload.dims, tags: validPayload.tags }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": missing required attribute "active"';
            },
        );
        assert.throws(
            () => ItemType.parse({ ...validPayload, dims: 'bad' }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.dims": expected tuple array';
            },
        );
        assert.throws(
            () => ItemType.parse({ ...validPayload, dims: [10] }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.dims": expected tuple of length 2, got 1';
            },
        );
        assert.throws(
            () => ItemType.parse({ ...validPayload, tags: 'bad' }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.tags": expected list array';
            },
        );
        assert.throws(
            () => ItemType.parse({ ...validPayload, tags: [123] }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.tags[0]": expected string, got number';
            },
        );
        assert.throws(
            () => universe.ets.uei.parse('not-an-object'),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": expected UEI object';
            },
        );
        assert.throws(
            () => universe.ets.uei.parse({ namespace: 'a', segments: [], identifier: 'b', extra: 1 }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$": unexpected UEI key "extra"';
            },
        );
        assert.throws(
            () => universe.ets.uei.parse({ namespace: 'a', segments: 'bad', identifier: 'b' }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.segments": expected string array';
            },
        );
    });

    it('supports safeParse, parseJSON, serialize (envelope vs raw), and instance validation', () => {
        const universe: Universe = multiverse.branch();
        const UserType = universe.ets.attrib.struct(
            {
                email: universe.ets.attrib.str,
                age: universe.ets.attrib.num,
            },
            'crm://types/user',
        );
        const OtherType = universe.ets.attrib.struct(
            { title: universe.ets.attrib.str },
            'crm://types/other',
        );

        // safeParse success and failure
        const ok: SafeParseResult<{ readonly email: string; readonly age: number }> =
            UserType.safeParse({ email: 'a@b.com', age: 25 });
        assert.equal(ok.success, true);
        if (ok.success) {
            assert.deepEqual(ok.data, { email: 'a@b.com', age: 25 });
        }

        const fail = UserType.safeParse({ email: 'a@b.com', age: '25' });
        assert.equal(fail.success, false);
        if (!fail.success) {
            assert.equal(fail.error instanceof EtsError, true);
            assert.equal(fail.error.message, 'Invalid value at "$.age": expected finite number');
        }

        // parseJSON valid and invalid inputs
        const parsed = UserType.parseJSON('{"email":"a@b.com","age":25}');
        assert.deepEqual(parsed, { email: 'a@b.com', age: 25 });
        assert.throws(
            () => UserType.parseJSON(123 as unknown as string),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid JSON input: expected a string';
            },
        );
        assert.throws(
            () => UserType.parseJSON('{bad json'),
            EtsError,
        );

        // Raw value serialization vs EntityInstance envelope serialization
        assert.equal(
            UserType.serialize({ email: 'a@b.com', age: 25 }),
            '{"email":"a@b.com","age":25}',
        );
        const alice = UserType.instance('crm://users/alice', { email: 'a@b.com', age: 25 });
        const expectedEnvelope =
            '{"uei":"crm://users/alice","type":"crm://types/user","attributes":{"email":"a@b.com","age":25}}';
        assert.equal(alice.serialize(), expectedEnvelope);
        assert.equal(UserType.serialize(alice), expectedEnvelope);
        assert.equal(UserType.parse(alice) !== undefined, true);

        // Dogmatic instance without attributes serializes envelope without attributes key
        const bare = universe.ets.dogmatic.instance('app://bare');
        assert.equal(bare.serialize(), '{"uei":"app://bare","type":"ets://dogmatic"}');

        // Reject mismatched EntityInstance type and invalid instance() payloads
        const other = OtherType.instance('crm://others/1', { title: 'Hi' });
        assert.throws(
            () => UserType.parse(other),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": entity "crm://others/1" is not an instance of "crm://types/user"';
            },
        );
        assert.throws(
            () => UserType.serialize(other as unknown as typeof alice),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": entity "crm://others/1" is not an instance of "crm://types/user"';
            },
        );
        assert.throws(
            () => UserType.instance('crm://users/bad', { email: 'a@b.com', age: Number.NaN }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.age": expected finite number';
            },
        );

        // Polymorphic subtype EntityInstance serializes cleanly via parent EntityType
        const AdminType = UserType.extend('crm://types/admin', {
            attributes: { level: universe.ets.attrib.num },
        });
        const admin = AdminType.instance('crm://users/admin-1', {
            email: 'admin@b.com',
            age: 30,
            level: 9,
        });
        assert.equal(
            UserType.serialize(admin),
            '{"uei":"crm://users/admin-1","type":"crm://types/admin","attributes":{"email":"admin@b.com","age":30,"level":9}}',
        );

        // EntityType.serialize() with 0 args serializes the EntityType itself as an EntityInstance
        assert.equal(
            JSON.parse(UserType.serialize()).uei,
            'crm://types/user',
        );
    });

    it('preserves on-demand schema constraints across universe.branch() cloning', () => {
        const parent: Universe = multiverse.branch();
        const { str, num, tuple, list, struct } = parent.ets.attrib;

        const ComplexType = struct(
            {
                tag: str('v1', 'app://types/tag-v1'),
                coords: tuple(num, num),
                scores: list(num),
            },
            'app://types/complex',
        );

        const child: Universe = parent.branch();
        const ClonedComplex = child.resolve('app://types/complex') as typeof ComplexType;

        assert.deepEqual(
            ClonedComplex.parse({ tag: 'v1', coords: [1, 2], scores: [10] }),
            { tag: 'v1', coords: [1, 2], scores: [10] },
        );
        assert.throws(
            () => ClonedComplex.parse({ tag: 'v2', coords: [1, 2], scores: [10] }),
            (err: unknown): boolean => {
                return err instanceof EtsError && err.message === 'Invalid value at "$.tag": expected "v1", got "v2"';
            },
        );
    });

    it('rehydrates serialized ETS envelopes via parse and parseJSON', () => {
        const sourceUniverse: Universe = multiverse.branch();
        const UserType = sourceUniverse.ets.attrib.struct(
            {
                email: sourceUniverse.ets.attrib.str,
                age: sourceUniverse.ets.attrib.num,
            },
            'crm://types/user',
        );
        const AdminType = UserType.extend('crm://types/admin', {
            attributes: { level: sourceUniverse.ets.attrib.num },
        });
        const UnrelatedType = sourceUniverse.ets.attrib.struct(
            { title: sourceUniverse.ets.attrib.str },
            'crm://types/unrelated',
        );

        const admin = AdminType.instance('crm://users/admin-1', {
            email: 'admin@example.com',
            age: 35,
            level: 10,
        });
        const bare = sourceUniverse.ets.dogmatic.instance('app://bare-1');
        const adminJson: string = admin.serialize();
        const bareJson: string = bare.serialize();

        // Rehydrate into a fresh branch that shares the schema definitions
        const targetUniverse: Universe = sourceUniverse.branch();
        const TargetUserType = targetUniverse.resolve('crm://types/user') as typeof UserType;
        const TargetAdminType = targetUniverse.resolve('crm://types/admin') as typeof AdminType;

        // Rehydrate into a clean universe where users/admin-1 is not yet registered
        const cleanUniverse: Universe = multiverse.branch();
        const CleanUserType = cleanUniverse.ets.attrib.struct(
            {
                email: cleanUniverse.ets.attrib.str,
                age: cleanUniverse.ets.attrib.num,
            },
            'crm://types/user',
        );
        const CleanAdminType = CleanUserType.extend('crm://types/admin', {
            attributes: { level: cleanUniverse.ets.attrib.num },
        });

        const rehydratedAdmin = CleanUserType.parseJSON<ReturnType<typeof CleanUserType.instance>>(adminJson);
        assert.equal(rehydratedAdmin instanceof EntityInstance, true);
        assert.equal(rehydratedAdmin.instanceof(CleanAdminType), true);
        assert.equal(rehydratedAdmin.instanceof(CleanUserType), true);
        assert.equal(cleanUniverse.resolve('crm://users/admin-1'), rehydratedAdmin);
        assert.deepEqual(rehydratedAdmin.attributes, {
            email: 'admin@example.com',
            age: 35,
            level: 10,
        });

        // Rehydrate dogmatic envelope without attributes
        const rehydratedBare = cleanUniverse.ets.dogmatic.parseJSON<EntityInstance>(bareJson);
        assert.equal(rehydratedBare.attributes, undefined);
        assert.equal(cleanUniverse.has('app://bare-1'), true);

        // Collision when UEI already exists in target universe
        assert.throws(
            () => TargetUserType.parseJSON(adminJson),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'UEI collision: "crm://users/admin-1" is already registered';
            },
        );

        // Unknown type, mismatched type hierarchy, missing attributes, and extra envelope keys
        assert.throws(
            () => TargetUserType.parse({ uei: 'crm://users/u2', type: 'crm://types/missing', attributes: {} }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot rehydrate entity "crm://users/u2": unknown entity type "crm://types/missing"';
            },
        );
        assert.throws(
            () => TargetAdminType.parse({ uei: 'crm://users/u3', type: 'crm://types/user', attributes: { email: 'a@b.com', age: 20 } }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": entity type "crm://types/user" is not an instance of "crm://types/admin"';
            },
        );
        assert.throws(
            () => TargetUserType.parse({ uei: 'crm://users/u4', type: 'crm://types/user' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": expected struct object';
            },
        );
        assert.throws(
            () => TargetUserType.parse({ uei: 'crm://users/u5', type: 'crm://types/user', attributes: {}, extra: 1 }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": unexpected attribute "uei"';
            },
        );

        // Struct that itself declares `uei` and `type` fields is parsed as a normal struct, not an envelope
        const EventMetaType = cleanUniverse.ets.attrib.struct(
            {
                uei: cleanUniverse.ets.attrib.str,
                type: cleanUniverse.ets.attrib.str,
            },
            'audit://types/event-meta',
        );
        assert.deepEqual(
            EventMetaType.parse({ uei: 'x', type: 'y' }),
            { uei: 'x', type: 'y' },
        );

        // Unbound EntityType rejects envelope rehydration
        const unbound = Object.create(EntityType.prototype) as EntityType;
        (unbound as unknown as { uei: typeof cleanUniverse.ets.dogmatic.uei }).uei =
            cleanUniverse.ets.dogmatic.uei;
        (unbound as unknown as { attributes: Record<string, never> }).attributes = {};
        assert.throws(
            () => unbound.parse({ uei: 'app://x', type: 'ets://dogmatic' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'EntityType "ets://dogmatic" is not bound to any universe';
            },
        );
        const unrelated = UnrelatedType.instance('crm://unrelated/1', { title: 'Note' });
        assert.throws(
            () => TargetUserType.parseJSON(unrelated.serialize()),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": entity type "crm://types/unrelated" is not an instance of "crm://types/user"';
            },
        );

        // Dogmatic instance whose own attributes happen to look like { uei, type } does not double-rehydrate
        const metaHolder = cleanUniverse.ets.dogmatic.instance('app://meta-holder', {
            uei: 'app://inner',
            type: 'ets://dogmatic',
        });
        assert.deepEqual(metaHolder.attributes, {
            uei: 'app://inner',
            type: 'ets://dogmatic',
        });
    });

    it('validates, serializes, and rehydrates nested structs and EntityType schemas', () => {
        const src: Universe = multiverse.branch();
        const { str, num, bool, tuple, list, struct } = src.ets.attrib;

        const AddressType = struct(
            {
                city: str,
                zip: str,
            },
            'crm://types/address',
        );
        const ProfileType = struct(
            {
                displayName: str,
                address: AddressType,
            },
            'crm://types/profile',
        );
        const AccountType = struct(
            {
                profile: ProfileType,
                coords: tuple(num, num),
                tags: list(str),
                tier: str('vip', 'crm://types/vip-tier'),
                active: bool(true),
            },
            'crm://types/account',
        );

        const validAccount = {
            profile: {
                displayName: 'Ada',
                address: { city: 'London', zip: 'SW1A' },
            },
            coords: [51.5, -0.1] as const,
            tags: ['founder'],
            tier: 'vip' as const,
            active: true as const,
        };
        assert.deepEqual(AccountType.parse(validAccount), validAccount);
        assert.throws(
            () =>
                AccountType.parse({
                    ...validAccount,
                    profile: { ...validAccount.profile, address: { city: 'London', zip: 123 } },
                }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$.profile.address.zip": expected string, got number';
            },
        );
        assert.throws(
            () =>
                AccountType.parse({
                    ...validAccount,
                    profile: {
                        ...validAccount.profile,
                        address: { city: 'London', zip: 'SW1A', extra: true },
                    },
                }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$.profile.address": unexpected attribute "extra"';
            },
        );

        const ada = AccountType.instance('crm://accounts/ada', validAccount);

        // Export all schemas (dependencies first) and the entity instance
        const schemaExports: string[] = [
            AccountType.attributes.coords.serialize(),
            AccountType.attributes.tags.serialize(),
            AccountType.attributes.tier.serialize(),
            AccountType.attributes.active.serialize(),
            AddressType.serialize(),
            ProfileType.serialize(),
            AccountType.serialize(),
        ];
        const adaJson: string = ada.serialize();

        // Rehydrate all schemas + nested struct entity into a clean universe
        const dst: Universe = multiverse.branch();
        for (const schemaJson of schemaExports) {
            dst.ets['ntt-type'].parseJSON<EntityType>(schemaJson);
        }
        // Re-importing a specialized ets://attrib/specialized/* schema returns the existing type
        const dupSpecialized = dst.ets['ntt-type'].parseJSON<EntityType>(schemaExports[1] as string);
        assert.equal(dupSpecialized, dst.resolve('ets://attrib/specialized/list/ets%3A%2F%2Fattrib%2Fstr'));

        const DstAccountType = dst.resolve('crm://types/account') as typeof AccountType;
        const DstAddressType = dst.resolve('crm://types/address') as typeof AddressType;
        assert.equal(DstAccountType.extends(dst.ets.attrib.struct), true);
        assert.equal(DstAccountType.attributes.profile.attributes.address, DstAddressType);

        const rehydratedAda = DstAccountType.parseJSON<ReturnType<typeof DstAccountType.instance>>(adaJson);
        assert.equal(rehydratedAda.instanceof(DstAccountType), true);
        assert.deepEqual(rehydratedAda.attributes, validAccount);

        // Schema rehydration validation errors
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/1', type: 'ets://ntt-type', attributes: 'bad' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid schema attributes for "crm://bad/1": expected record';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/2', type: 'ets://ntt-type', parent: 123 }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid parent entity type: expected UEI string';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/3', type: 'ets://ntt-type', parent: 'crm://missing' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Unknown parent entity type "crm://missing"';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/4', type: 'ets://ntt-type', constraint: 'bad' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid schema constraint for "crm://bad/4"';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/5', type: 'ets://ntt-type', constraint: { kind: 'literal', value: {} } }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Unknown schema constraint kind for "crm://bad/5"';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/6', type: 'ets://ntt-type', constraint: { kind: 'tuple', elements: 'bad' } }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid tuple constraint elements for "crm://bad/6"';
            },
        );
        assert.throws(
            () => dst.ets['ntt-type'].parse({ uei: 'crm://bad/7', type: 'ets://ntt-type', constraint: { kind: 'unknown' } }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Unknown schema constraint kind for "crm://bad/7"';
            },
        );
    });
});
