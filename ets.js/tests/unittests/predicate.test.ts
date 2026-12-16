/**
  * Unit Tests: ETS-Modeled Declarative Predicates & Specialized Primitives
  * @module tests/unittests/predicate
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Verifies per-`EntityType` predicate definitions (`ets://predicate/*`),
  * `EntityType.where(...)` with both raw predicate payloads and `EntityInstance`
  * predicates, `str(RegExp)` and `num([min, max])` shortcuts, chained
  * narrowing, incompatible predicate rejection, and schema export/import.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityType,
    EtsError,
    multiverse,
    type Universe,
} from '../../index.ts';


describe('ETS-Modeled Declarative Predicates', () => {
    it('supports str(RegExp), num([min, max]), and per-type predicate kinds', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool, list, tuple } = universe.ets.attrib;

        // str(RegExp) shortcut
        const SlugType = str(/^[a-z0-9-]+$/i);
        assert.equal(SlugType.parse('ets-js-v2'), 'ets-js-v2');
        assert.throws(
            () => SlugType.parse('invalid slug!'),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": string "invalid slug!" does not match /^[a-z0-9-]+$/i';
            },
        );

        // num([min, max]) range shortcut
        const PercentType = num([0, 100]);
        assert.equal(PercentType.parse(0), 0);
        assert.equal(PercentType.parse(100), 100);
        assert.throws(
            () => PercentType.parse(101),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": 101 is outside range [0, 100]';
            },
        );

        // min, max, int on num
        const PositiveInt = num
            .where({ kind: 'min', value: 1 })
            .where({ kind: 'max', value: 50 })
            .where({ kind: 'int' });
        assert.equal(PositiveInt.parse(25), 25);
        assert.throws(
            () => PositiveInt.parse(0),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": 0 is less than minimum 1';
            },
        );
        assert.throws(
            () => PositiveInt.parse(60),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": 60 exceeds maximum 50';
            },
        );
        assert.throws(
            () => PositiveInt.parse(12.5),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": expected integer, got 12.5';
            },
        );

        // length on str and list/tuple
        const ShortCode = str.where({ kind: 'length', min: 2, max: 4 });
        assert.equal(ShortCode.parse('US'), 'US');
        assert.throws(
            () => ShortCode.parse('A'),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": length 1 is outside [2, 4]';
            },
        );

        const NonEmptyTags = list(str).where({ kind: 'length', min: 1, max: 3 });
        assert.deepEqual(NonEmptyTags.parse(['a', 'b']), ['a', 'b']);
        assert.throws(
            () => NonEmptyTags.parse([]),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": length 0 is outside [1, 3]';
            },
        );

        const Pair = tuple(num, str).where({ kind: 'length', min: 2, max: 2 });
        assert.deepEqual(Pair.parse([1, 'x']), [1, 'x']);

        // in, and, or, not combinators
        const RoleType = str.where({ kind: 'in', values: ['admin', 'editor', 'viewer'] });
        assert.equal(RoleType.parse('editor'), 'editor');
        assert.throws(
            () => RoleType.parse('guest'),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": expected one of ["admin","editor","viewer"], got "guest"';
            },
        );

        const EvenOrTen = num.where({
            kind: 'or',
            predicates: [
                { kind: 'eq', value: 10 },
                { kind: 'and', predicates: [{ kind: 'int' }, { kind: 'range', min: 0, max: 4 }] },
            ],
        });
        assert.equal(EvenOrTen.parse(10), 10);
        assert.equal(EvenOrTen.parse(3), 3);
        assert.throws(
            () => EvenOrTen.parse(99),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": did not satisfy any "or" predicate';
            },
        );

        const NotFalse = bool.where({ kind: 'not', predicate: { kind: 'eq', value: false } });
        assert.equal(NotFalse.parse(true), true);
        assert.throws(
            () => NotFalse.parse(false),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$": violated "not" predicate';
            },
        );
    });

    it('accepts EntityInstance predicates and rejects incompatible or invalid predicates', () => {
        const universe: Universe = multiverse.branch();
        const { str, num, bool } = universe.ets.attrib;

        // Create a registered EntityInstance of str.predicates.regex
        const RegexPredType = str.predicates.regex as EntityType;
        const emailRegexPred = RegexPredType.instance('app://predicates/email', {
            kind: 'regex',
            pattern: '^[^@]+@[^@]+\\.[^@]+$',
            flags: 'i',
        });
        const EmailType = str.where(emailRegexPred, 'app://types/email');
        assert.equal(EmailType.parse('Ada@Example.COM'), 'Ada@Example.COM');

        // Reject unsupported predicate kind for type
        assert.throws(
            () => num.where({ kind: 'regex', pattern: '.*', flags: '' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Predicate kind "regex" is not supported on "ets://attrib/num"';
            },
        );
        assert.throws(
            () => bool.where({ kind: 'int' }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Predicate kind "int" is not supported on "ets://attrib/bool"';
            },
        );

        // Reject invalid regex syntax, invalid range bounds, non-predicate EntityInstance, and bad shapes
        assert.throws(
            () => str.where({ kind: 'regex', pattern: '[unclosed', flags: '' }),
            EtsError,
        );
        assert.throws(
            () => num([10, 5]),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid range predicate: min (10) cannot exceed max (5)';
            },
        );
        assert.throws(
            () => num([1] as unknown as readonly [number, number]),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid num range specialization: expected [min, max] number tuple';
            },
        );
        const nonPredicate = universe.ets.dogmatic.instance('app://not-a-pred');
        assert.throws(
            () => str.where(nonPredicate),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid predicate entity "app://not-a-pred": expected an instance of "ets://predicate/base"';
            },
        );
        assert.throws(
            () => str.where(null as unknown as Record<string, unknown>),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid predicate: expected a predicate object or EntityInstance with string "kind"';
            },
        );
        assert.throws(
            () => new EntityType('app://bad-preds', {
                universe,
                predicates: 'bad' as unknown as Record<string, EntityType>,
            }),
            EtsError,
        );

        // Unbound EntityType rejects where()
        const unbound = Object.create(EntityType.prototype) as EntityType;
        (unbound as unknown as { uei: typeof universe.ets.dogmatic.uei }).uei = universe.ets.dogmatic.uei;
        assert.throws(
            () => unbound.where({ kind: 'eq', value: 1 }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'EntityType "ets://dogmatic" is not bound to any universe';
            },
        );
    });

    it('serializes, rehydrates, and branch-clones predicate-constrained EntityTypes', () => {
        const src: Universe = multiverse.branch();
        const { num, struct } = src.ets.attrib;

        const ScoreType = num([0, 100], 'app://types/score');
        const PlayerType = struct({ score: ScoreType }, 'app://types/player');

        // Schema serialize -> rehydrate into clean universe
        const dst: Universe = multiverse.branch();
        dst.ets['ntt-type'].parseJSON<EntityType>(ScoreType.serialize());
        dst.ets['ntt-type'].parseJSON<EntityType>(PlayerType.serialize());

        const DstPlayerType = dst.resolve('app://types/player') as typeof PlayerType;
        assert.deepEqual(DstPlayerType.parse({ score: 80 }), { score: 80 });
        assert.throws(
            () => DstPlayerType.parse({ score: 150 }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$.score": 150 is outside range [0, 100]';
            },
        );

        // Re-importing specialized ets://attrib/where/* returns existing type
        const AutoBounded = src.ets.attrib.num([1, 10]);
        const autoJson = AutoBounded.serialize();
        dst.ets['ntt-type'].parseJSON<EntityType>(autoJson);
        const dup = dst.ets['ntt-type'].parseJSON<EntityType>(autoJson);
        assert.equal(dup, dst.resolve(AutoBounded.uei.namespace + '://' + AutoBounded.uei.segments.join('/') + '/' + AutoBounded.uei.identifier));

        // universe.branch() preserves predicates
        const branched: Universe = dst.branch();
        const BranchedPlayer = branched.resolve('app://types/player') as typeof PlayerType;
        assert.throws(
            () => BranchedPlayer.parse({ score: -1 }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$.score": -1 is outside range [0, 100]';
            },
        );
    });
});
