# `@crabwire/ets.js`

An Entity Type Subsystem (ETS) for TypeScript and JavaScript where everything
is an `Entity`.

---

## Overview

`@crabwire/ets.js` is a data modeling and type subsystem built around a single
uniform model: values, schemas, and types are all entities addressed by
Unique Entity Identifiers (UEIs).

- **Compile-time & runtime alignment**: Define schemas once and get both
  TypeScript type inference (`_infer`, `Entity<T>`) and runtime hierarchy
  checks (`instanceof`, `extends`).
- **Isolated universes**: Applications start by branching a clean `Universe`
  from `multiverse` (`const universe = multiverse.branch()`), with support for
  cloning universes into isolated child branches (`universe.branch()`).
- **Ergonomic `Entity<T>` values**: `Entity<T>` accepts both raw unboxed
  values (e.g. `'hello'`, `{ email, active }`) and registered `EntityInstance`
  objects.
- **Federated UEI addressing**: Every registered entity and type lives under a
  `<namespace>://<segment>/[...<subsegment>/]<identifier>` address with
  automatic collision detection.

---

## Installation

```sh
npm install @crabwire/ets.js
```

> `@crabwire/ets.js` is an ESM-only package and ships with TypeScript
> declarations (`.d.ts`).

---

## Quick Start

```ts
import {
    multiverse,
    type Entity,
    type _str,
} from '@crabwire/ets.js';

// 1. Branch an isolated universe for your application
const universe = multiverse.branch();

// 2. Raw values are directly assignable to Entity<T>
const greeting: Entity<_str> = 'hello world';

// 3. Define domain entity types in federated namespaces
const AccountType = universe.ets.attrib.struct(
    {
        email: universe.ets.attrib.str,
        active: universe.ets.attrib.bool,
    },
    'crm://types/account',
);

const VipCustomerType = AccountType.extend(
    'crm://types/vip-customer',
    {
        attributes: {
            tier: universe.ets.attrib.str('vip'),
            discountRate: universe.ets.attrib.num,
        },
    },
);

// Entity<typeof AccountType> accepts raw payloads or registered instances
const draftAccount: Entity<typeof AccountType> = {
    email: 'draft@example.com',
    active: true,
};

// 4. Instantiate registered entities (automatically stored in `universe`)
const alice = VipCustomerType.instance('crm://customers/alice', {
    email: 'alice@example.com',
    active: true,
    tier: 'vip',
    discountRate: 0.15,
});

// 5. Compile-time & runtime type checks
alice.instanceof(VipCustomerType);      // true
alice.instanceof(AccountType);          // true
VipCustomerType.extends(AccountType);   // true

// 6. Safe lookups via `universe`
universe.has('crm://customers/alice');                  // true
universe.resolve('crm://customers/alice') === alice;    // true
```

---

## Core Concepts

### Multiverse & Universe Branching

- **`multiverse.branch()`**: Creates a fresh `Universe` containing only the
  built-in `ets://` ontology.
- **`universe.branch()`**: `Universe` is a subtype of `Multiverse`. Calling
  `.branch()` on an existing `Universe` clones all registered types and
  entities into a new isolated child `Universe`, so changes in the child
  never mutate the parent.
- **Cross-universe protection**: Passing a type or entity from one `Universe`
  into another throws `EtsError`.

```ts
const base = multiverse.branch();
const UserType = base.ets.attrib.struct(
    { name: base.ets.attrib.str },
    'app://types/user',
);

const sandbox = base.branch();
const ClonedUserType = sandbox.resolve('app://types/user') as typeof UserType;
ClonedUserType.instance('app://users/test', { name: 'Test User' });

sandbox.has('app://users/test');    // true
base.has('app://users/test');       // false
```

### Dual `Entity<T>` & Type Hierarchy

- **`Entity<T>`**: A union of the raw unboxed value type (`_infer<T>`) and a
  registered `EntityInstance<T>`. You can pass either a schema (like `_str`)
  or a type descriptor (`typeof AccountType`) as `T`.
- **Root ontology**:
  - `universe.ets.dogmatic` (`ets://dogmatic`): self-referential root entity
    type (`dogmatic.type === dogmatic`, `dogmatic.parent === undefined`).
  - `universe.ets.ntt` (`ets://ntt`): base first-order entity instance.
  - `universe.ets['ntt-type']` (`ets://ntt-type`): base metatype for entity
    types.
- **Single inheritance**: `EntityType.extend(uei, options?)` creates a subtype
  with inherited attributes and automatic cycle detection.
- **Instantiation**: `EntityType.instance(uei?, attributes?)` creates and
  registers an `EntityInstance`. When `uei` is omitted, a collision-free UEI
  is generated automatically under `<namespace>://_instances/...`.

### Parametric Attribute Types

Built-in attribute types under `universe.ets.attrib` work both as `EntityType`
instances and as callable factories for specialized schemas:

| Factory                    | Description                                              | Example                                                |
| :------------------------- | :------------------------------------------------------- | :----------------------------------------------------- |
| `str(value?, uei?)`        | String, literal (`eq`), or `RegExp` (`regex`) type       | `universe.ets.attrib.str(/^[a-z]+$/)`                  |
| `num(value?, uei?)`        | Number, literal (`eq`), or `[min, max]` (`range`) type   | `universe.ets.attrib.num([0, 100])`                    |
| `bool(value?, uei?)`       | Boolean or narrowed boolean literal type                 | `universe.ets.attrib.bool(true)`                       |
| `tuple(...elements)`       | Fixed-length heterogeneous tuple type                    | `universe.ets.attrib.tuple(attrib.num, attrib.str)`    |
| `list(element)`            | Homogeneous readonly array type                          | `universe.ets.attrib.list(universe.ets.uei)`           |
| `struct(attributes, uei?)` | Compound record type with named attribute definitions    | `universe.ets.attrib.struct({ id: attrib.str }, uei)`  |

Specializations without a custom `uei` are memoized per `Universe` under
`ets://attrib/specialized/...`, so independent schemas can reuse common types
like `universe.ets.attrib.str('vip')` or
`universe.ets.attrib.list(universe.ets.uei)` without UEI collisions.

### Declarative Predicates (`where`)

Predicates are modeled as ETS entities (extending `ets://predicate/base`) where
each `EntityType` declares and inherits its own `predicates`:

- **Universal (`ntt-type`)**: `eq`, `in`, `and`, `or`, `not`
- **`str`**: `regex` (`pattern`, `flags`), `length` (`min`, `max`)
- **`num`**: `range` (`min`, `max`), `min` (`value`), `max` (`value`), `int`
- **`list` & `tuple`**: `length` (`min`, `max`)

Use `Type.where(predicate, uei?)` (or `str(/regex/)` / `num([min, max])`) to
derive constrained, serializable subtypes:

```ts
const Email = universe.ets.attrib.str.where(
    { kind: 'regex', pattern: '^[^@]+@[^@]+\\.[^@]+$', flags: 'i' },
    'crm://types/email',
);
const PositiveInt = universe.ets.attrib.num
    .where({ kind: 'min', value: 1 })
    .where({ kind: 'int' });
```

### Validation, Parsing & Serialization

`EntityType` provides on-demand runtime validation and JSON serialization
directly from its schema definition (no extra setup required):

- **`MyType.parse(input)`**: Validates an unknown value (or `EntityInstance`)
  and returns `_infer<TSchema>`, or rehydrates a serialized ETS envelope
  (`{ uei, type, attributes? }`) into a registered `EntityInstance` in `MyType`'s
  `Universe`; throws `EtsError` on failure.
- **`MyType.safeParse(input)`**: Non-throwing variant returning
  `{ success: true, data }` or `{ success: false, error }`.
- **`MyType.parseJSON(json)`**: Parses a JSON string and validates it against
  `MyType` (supporting both raw payloads and ETS envelopes).
- **`MyType.serialize(value)`**: Validates `value` and returns a JSON string
  (raw payload for unboxed values, `{ uei, type, attributes? }` envelope for
  `EntityInstance`, or `{ uei, type, parent?, attributes, constraint? }` for
  `EntityType`).
- **`entity.serialize()`**: Validates and serializes an `EntityInstance` or
  `EntityType` as a JSON ETS envelope, which can be rehydrated into another
  `Universe` via `parse` / `parseJSON` (use `universe.ets['ntt-type'].parseJSON`
  for schemas).

```ts
const parsed = VipCustomerType.parseJSON(
    '{"email":"bob@example.com","active":true,"tier":"vip","discountRate":0.1}',
);
const result = VipCustomerType.safeParse({ email: 'bob@example.com' });
const rawJson = VipCustomerType.serialize(parsed);
const envelopeJson = alice.serialize();
```

### UEI Addressing & Registry Lookups

- **UEI Format**: `<namespace>://<segment>/[...<subsegment>/]<identifier>`
  (for example, `crm://customers/alice` or `ets://attrib/str`).
- **Collision Prevention**: Duplicate UEIs, nesting under an existing leaf
  entity, or registering a leaf that conflicts with an existing branch all
  throw `EtsError`.
- **Read Safety**: Reading an unregistered namespace or path (e.g.
  `universe.crm`) returns `undefined` without mutating the registry. Use
  `universe.has(uei)` and `universe.resolve(uei)` for direct lookups.
- **UEI Helpers**: `parseUei(raw)`, `formatUei(uei)`, and `ueiEquals(a, b)`
  validate and compare structured UEIs (`{ namespace, segments, identifier }`).

---

## API Reference

### Runtime Exports

| Export           | Kind     | Description                                                                   |
| :--------------- | :------- | :---------------------------------------------------------------------------- |
| `multiverse`     | Constant | Root `Multiverse` instance; call `multiverse.branch()` to start a `Universe`. |
| `EntityInstance` | Class    | Runtime class for registered entities (`x instanceof EntityInstance`).        |
| `EntityType`     | Class    | Runtime class for entity types (`x instanceof EntityType`).                   |
| `EtsError`       | Class    | Error thrown for invalid UEIs, collisions, cycles, and validation failures.   |
| `parseUei`       | Function | Parses a canonical UEI string into `{ namespace, segments, identifier }`.     |
| `formatUei`      | Function | Formats a structured UEI object back into its canonical string form.          |
| `ueiEquals`      | Function | Checks exact equality between two structured UEI objects.                     |

### Type Exports

| Export                                                | Description                                                           |
| :---------------------------------------------------- | :-------------------------------------------------------------------- |
| `Multiverse`, `Universe`, `UniverseNode`              | Registry and namespace traversal types.                               |
| `Entity<T>`                                           | Dual unboxed (`_infer<T>`) or `EntityInstance<T>` entity type.        |
| `EntityDescriptorBase`, `EntityTypeDescriptorBase`    | Variance-safe base contracts for generic helpers and constraints.     |
| `EntityDescriptor<T>`, `EntityTypeDescriptor<T>`      | Schema-preserving descriptor contracts.                               |
| `EntityInstanceOptions`, `EntityTypeOptions`          | Configuration option types for entity and entity-type metadata.       |
| `SafeParseResult<T>`                                  | Discriminated result returned by `EntityType.safeParse`.              |
| `_schema`, `_infer<T>`, `_schema_of<D>`               | Schema constraint, value inference, and descriptor schema extraction. |
| `_dogmatic`, `_ntt`, `_ntt_type`, `_uei`              | Core ontology schema types.                                           |
| `_str`, `_num`, `_bool`, `_tuple`, `_list`, `_struct` | Built-in attribute schema types.                                      |

---

## Package Exports

| Import Path                      | Target              | Format                      |
| :------------------------------- | :------------------ | :-------------------------- |
| `@crabwire/ets.js`               | `dist/index.min.js` | ESM (`import`) + `.d.ts`    |
| `@crabwire/ets.js/types`         | `dist/index.d.ts`   | TypeScript declaration file |
| `@crabwire/ets.js/source`        | `index.ts`          | TypeScript source           |
| `@crabwire/ets.js/package.json`  | `package.json`      | Package manifest            |

---

## Development & Scripts

```sh
# Type-check source, scripts, and tests
npm run typecheck

# Build minified ESM bundle and .d.ts declarations into dist/
npm run build

# Run unit tests (tests/unittests/*.test.ts)
npm run test:unit

# Run example tests (tests/examples/*.test.ts)
npm run test:examples

# Run all tests with Node coverage report
npm run test:coverage

# Run type-check + all tests with coverage
npm test
```

---

## License

`GPL-3.0-or-later` - Dwij Bavisi `<dwij.bavisi@crabwire.net>`
