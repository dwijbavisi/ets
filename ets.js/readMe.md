# `@crabwire/ets.js`
An Entity Type Subsystem where everything is an `Entity`.

---

## Core ETS Model

- **Everything is an entity**: every value, type, and attribute is represented as an `Entity`.
- **Self-referential root**: `universe.ets.dogmatic` (`ets://dogmatic`) is an instance of itself and extends nothing; every entity is an instance of `dogmatic` or one of its subtypes.
- **Types are entities**: `EntityType` extends `Entity`, and `universe.ets['ntt-type']` (`ets://ntt-type`) is the base metatype for entity types.
- **Single inheritance**: an `EntityType` may extend a single `parent` type (`extends`), with automatic cycle detection.
- **Global UEI addressing**: every entity has a Unique Entity Identifier (`<namespace>://<segment>/[...<subsegment>/]<identifier>`) registered in `universe` with automatic collision prevention.

---

## Quick Start

```ts
import { universe, EtsError } from '@crabwire/ets.js';

// 1. Define entity types in federated namespaces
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

// 2. Instantiate entities (automatically registered in `universe`)
const alice = VipCustomerType.instance('crm://customers/alice', {
    email: 'alice@example.com',
    active: true,
    tier: 'vip',
    discountRate: 0.15,
});

// 3. Compile-time & runtime type checks
alice.instanceof(VipCustomerType);      // true
alice.instanceof(AccountType);          // true
VipCustomerType.extends(AccountType);   // true

// 4. Dynamic & safe lookup via `universe`
universe.has('crm://customers/alice');  // true
universe.crm.customers.alice === alice; // true
```

---

## Parametric Attribute Types

Built-in attribute types under `universe.ets.attrib` work both as `EntityType` instances and as callable factories for specialized schemas:

- **Primitives & Literals**: `str(value?, uei?)`, `num(value?, uei?)`, `bool(value?, uei?)`
- **Composites**: `tuple(...elements)`, `list(element)`, `struct(attributes, uei?)`
- **UEI**: `universe.ets.uei` (`{ namespace, segments, identifier }`)

Identical specializations without a custom UEI are memoized under `ets://attrib/specialized/...`, so independent domain schemas can reuse `universe.ets.attrib.list(universe.ets.uei)` or `universe.ets.attrib.str('vip')` without UEI collisions.

---

## UEIs & the `universe` Registry

- **UEI Utilities**: `parseUei(raw)`, `formatUei(uei)`, `ueiEquals(a, b)`, and `EtsError`.
- **Built-in Namespace (`universe.ets`)**:
  - `universe.ets.dogmatic` (`ets://dogmatic`)
  - `universe.ets.ntt` (`ets://ntt`)
  - `universe.ets['ntt-type']` (`ets://ntt-type`)
  - `universe.ets.attrib.{str, num, bool, tuple, list, struct}`
  - `universe.ets.uei` (`ets://uei`)
- **Collision Prevention**: registering duplicate UEIs or conflicting branch/leaf paths throws `EtsError`.
- **Existence Checks**: `universe` auto-vivifies (means automatically creating a missing object the moment you access it) intermediate `UniverseNode` branches on property reads so chained writes work smoothly; always use `universe.has(uei)` or `universe.resolve(uei)` to check whether an entity is registered.

---

## Package Exports

`@crabwire/ets.js` provides specialized export targets:

| Import Path              | Target            | Format                      |
| :----------------------- | :---------------- | :-------------------------- |
| `@crabwire/ets.js`       | `dist/index.js`   | ESM (`import`) + `.d.ts`    |
| `@crabwire/ets.js/types` | `dist/index.d.ts` | TypeScript declaration file |

---

## Scripts

```sh
# Type-check with TypeScript
npm run typecheck

# Build minified ESM JS and .d.ts into dist/
npm run build

# Run type-check + concrete e-commerce use-case tests
npm test

# Run tests with Node built-in coverage report
npm run test:coverage
```

---

## License

`GPL-3.0-or-later` - Dwij Bavisi (`dwij.bavisi@crabwire.net`)
