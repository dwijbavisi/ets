/**
  * Entity Type Subsystem
  * @module @crabwire/ets.js
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * The Entity Type Subsystem (ETS) is a data representation model in which,
  * - everything is an entity (`Entity<T>` accepts both raw values and `EntityInstance<T>`)
  * - every application starts by branching an isolated `Universe` from `multiverse`
  * - `Universe` is itself a subtype of `Multiverse` and supports isolated sub-branching
  * - an entity may have attributes, and each attribute is an entity
  * - each entity is an instance of an entity type, and each entity type is also an entity
  * - an entity type may extend another entity type
  * - each registered entity is identifiable via a Unique Entity Identifier (UEI)
  * - the dogmatic entity type is an instance of itself, extends nothing,
  *   and every entity is an instance of dogmatic entity type or its subtype.
  */

'use strict';


/**
  * ============================================================================
  * Core ETS Type-Level Model
  * ============================================================================
  */

/**
  * Phantom marker identifying the dogmatic root entity type.
  */
interface _dogmatic_marker {
    readonly _ets_dogmatic?: true
}

/**
  * Phantom marker representing an ETS entity type schema.
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Inner value or payload schema type.
  * @template TExtends -
  *     Parent ETS schema type that this type extends.
  */
interface _ntt_type_marker<
    T extends unknown = unknown,
    TExtends extends unknown = unknown,
> {
    readonly _ets_type?: T
    readonly _ets_extends?: TExtends
}

/**
  * The dogmatic entity type.
  *
  * - ETS role: dogmatic-entity-type
  * - ETS UEI: ets://dogmatic
  * - ETS instanceof: ets://dogmatic
  * - ETS extends: nothing
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Underlying value type.
  * @template TExtends -
  *     Extended parent schema type, or `never` when extending nothing.
  */
export type _dogmatic<
    T extends unknown = never,
    TExtends extends unknown = never,
> = (
        [T] extends [never]
        ? (
            [TExtends] extends [never]
            ? _dogmatic_marker
            : TExtends
        )
        : (
            [TExtends] extends [never]
            ? T
            : (T & TExtends)
        )
    )

/**
  * First-order entity.
  *
  * - ETS role: entity-instance
  * - ETS UEI: ets://ntt
  * - ETS instanceof: ets://dogmatic
  * - ETS extends: nothing
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Underlying runtime value type of the entity.
  */
export type _ntt<T extends unknown = unknown> = _dogmatic<T, never>

/**
  * First-order entity type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://ntt-type
  * - ETS instanceof: ets://dogmatic
  * - ETS extends: ets://dogmatic
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Inner payload or attribute schema type.
  * @template TExtends -
  *     Parent entity type schema.
  */
export type _ntt_type<
    T extends unknown = never,
    TExtends extends _ntt_type_marker | _dogmatic = _dogmatic,
> = (
        (
            [T] extends [never]
            ? unknown
            : (
                T extends _ntt_type_marker
                ? Omit<T, keyof _ntt_type_marker>
                : T
            )
        ) & _ntt_type_marker<T, TExtends>
    )


/**
  * ============================================================================
  * Attribute Definitions
  * ============================================================================
  */

/**
  * String attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/str
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Narrowed string literal or `string`.
  */
export type _str<T extends string = string> = _ntt_type<T, _ntt_type>

/**
  * Number attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/num
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Narrowed numeric literal or `number`.
  */
export type _num<T extends number = number> = _ntt_type<T, _ntt_type>

/**
  * Boolean attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/bool
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Narrowed boolean literal or `boolean`.
  */
export type _bool<T extends boolean = boolean> = _ntt_type<T, _ntt_type>

/**
  * Tuple attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/tuple
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Readonly tuple of ETS attribute schemas.
  */
export type _tuple<
    T extends readonly _ntt_type_marker[] = readonly _ntt_type[],
> = _ntt_type<T, _ntt_type>

/**
  * Homogeneous typed list attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/list
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     ETS schema of the list elements.
  */
export type _list<
    T extends _ntt_type_marker = _ntt_type,
> = _ntt_type<readonly T[], _ntt_type>

/**
  * Compound / structured attribute type.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://attrib/struct
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://ntt-type
  * - ETS attributes: {}
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Record mapping attribute names to ETS attribute schemas.
  */
export type _struct<
    T extends Record<string, _ntt_type_marker> = Record<string, _ntt_type>,
> = _ntt_type<T, _ntt_type>


/**
  * ============================================================================
  * UEI Schema & Type Inference Utilities
  * ============================================================================
  */

/**
  * Unique Entity Identifier (UEI) entity type.
  *
  * Structured as `<namespace>://<segment>/[...<subsegment>/]<identifier>`.
  *
  * - ETS role: entity-type
  * - ETS UEI: ets://uei
  * - ETS instanceof: ets://ntt-type
  * - ETS extends: ets://attrib/struct
  * - ETS attributes: {
  *     namespace: _str,
  *     segments: _list<_str>,
  *     identifier: _str
  * }
  *
  * Type Parameters
  * ---------------
  * @template TNamespace -
  *     UEI namespace schema.
  * @template TPaths -
  *     UEI path segments schema.
  * @template TIdentifier -
  *     UEI terminal identifier schema.
  */
export type _uei<
    TNamespace extends _str = _str,
    TPaths extends _list<_str> = _list<_str>,
    TIdentifier extends _str = _str,
> =
    _ntt_type<
        _struct<{
            namespace: TNamespace
            segments: TPaths
            identifier: TIdentifier
        }>,
        _struct
    >

/**
  * Check whether `T` is one of the unspecialized base ETS schemas whose
  * extension chain terminates structural attribute inference.
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Candidate ETS schema type to test.
  *
  * See Also
  * --------
  * {@link _infer}
  * {@link _infer_attribute_definitions}
  */
type _is_base_schema<T> = (
    (
        _equal<T, _dogmatic> |
        _equal<T, _ntt_type> |
        _equal<T, _struct> |
        _equal<T, _tuple> |
        _equal<T, _list> |
        _equal<T, _str> |
        _equal<T, _num> |
        _equal<T, _bool>
    ) extends false
    ? false
    : true
)

/**
  * Infer the runtime value type from an inner schema payload `TType`.
  *
  * Type Parameters
  * ---------------
  * @template TType -
  *     Inner schema payload type extracted from `_ntt_type_marker`.
  *
  * See Also
  * --------
  * {@link _infer}
  */
type _infer_payload<TType> = (
    TType extends _ntt_type_marker
    ? _infer<TType>
    : (
        TType extends readonly _ntt_type_marker[]
        ? { readonly [K in keyof TType]: _infer<TType[K]> }
        : (
            TType extends Record<string, _ntt_type_marker>
            ? { readonly [K in keyof TType]: _infer<TType[K]> }
            : TType
        )
    )
)

/**
  * Infer the runtime entity value type from an ETS entity type schema.
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     ETS schema type to infer.
  */
export type _infer<T> =
    _ntt<
        (
            [T] extends [never]
            ? never
            : (
                (
                    _equal<T, _schema> |
                    _equal<T, _dogmatic> |
                    _equal<T, _ntt_type> |
                    _equal<T, _struct>
                ) extends false
                ? (
                    T extends _ntt_type_marker<infer TType, infer TExtends>
                    ? (
                        [TExtends] extends [never]
                        ? _infer_payload<TType>
                        : (
                            _is_base_schema<TExtends> extends true
                            ? _infer_payload<TType>
                            : (_infer_payload<TType> & _infer<TExtends>)
                        )
                    )
                    : T
                )
                : Record<string, unknown>
            )
        )
    >


/**
  * ============================================================================
  * Entity and EntityType Type-Checking Utilities
  * ============================================================================
  */

/**
  * Top-level constraint covering any ETS schema type.
  */
export type _schema = _ntt_type_marker | _dogmatic

/**
  * Compile-time equality check between two types `A` and `B`.
  *
  * Type Parameters
  * ---------------
  * @template A -
  *     First type to compare.
  * @template B -
  *     Second type to compare.
  */
type _equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false

/**
  * Infer the extended parent schema `TExtends` from an ETS schema.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Source ETS schema.
  */
type _infer_extends<TSchema extends _schema> = (
    TSchema extends _ntt_type_marker<infer _TType, infer TExtends>
    ? (
        [unknown] extends [TExtends]
        ? _schema
        : (
            TExtends extends _schema
            ? TExtends
            : never
        )
    )
    : never
)

/**
  * Infer the `parent` descriptor type from an ETS schema's `TExtends` parameter.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Source ETS schema.
  */
type _infer_parent<TSchema extends _schema> = (
    [TSchema] extends [never]
    ? undefined
    : (
        [_infer_extends<TSchema>] extends [never]
        ? undefined
        : (EntityTypeDescriptor<_infer_extends<TSchema>> | undefined)
    )
)

/**
  * Infer own attribute descriptor definitions from an inner payload type.
  *
  * Type Parameters
  * ---------------
  * @template TType -
  *     Inner schema payload type to inspect for attribute definitions.
  *
  * See Also
  * --------
  * {@link _infer_attribute_definitions}
  */
type _infer_own_attribute_definitions<TType> = (
    TType extends _ntt_type_marker
    ? _infer_attribute_definitions<TType>
    : (
        TType extends readonly _schema[]
        ? Record<never, never>
        : (
            TType extends Record<string, _ntt_type_marker>
            ? (
                string extends keyof TType
                ? Record<string, EntityTypeDescriptor>
                : { readonly [K in keyof TType]: EntityTypeDescriptor<TType[K]> }
            )
            : Record<never, never>
        )
    )
)

/**
  * Infer the attribute descriptor map for an ETS entity type schema,
  * combining own and inherited attribute definitions.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Source ETS schema.
  */
type _infer_attribute_definitions<TSchema extends _schema> = (
    [TSchema] extends [never]
    ? Record<never, never>
    : (
        TSchema extends _ntt_type_marker<infer TType, infer TExtends>
        ? (
            [unknown] extends [TType]
            ? Record<string, EntityTypeDescriptor>
            : (
                [TExtends] extends [never]
                ? _infer_own_attribute_definitions<TType>
                : (
                    _is_base_schema<TExtends> extends true
                    ? _infer_own_attribute_definitions<TType>
                    : (
                        TExtends extends _schema
                        ? (_infer_own_attribute_definitions<TType> & _infer_attribute_definitions<TExtends>)
                        : _infer_own_attribute_definitions<TType>
                    )
                )
            )
        )
        : Record<never, never>
    )
)

/**
  * Recursively check at compile time whether `TCurrent` (starting from the
  * parent of the source schema) matches or extends `TTarget`.
  *
  * Type Parameters
  * ---------------
  * @template TCurrent -
  *     Current ancestor ETS schema being inspected.
  * @template TTarget -
  *     Target ETS schema to match in the extension chain.
  *
  * See Also
  * --------
  * {@link _is_extending}
  * {@link _is_instanceof}
  */
type _extends_chain<
    TCurrent extends _schema,
    TTarget extends _schema,
> = (
        [TCurrent] extends [never]
        ? false
        : (
            [_schema] extends [TCurrent]
            ? boolean
            : (
                _equal<TCurrent, TTarget> extends true
                ? true
                : (
                    TCurrent extends TTarget
                    ? true
                    : _extends_chain<_infer_extends<TCurrent>, TTarget>
                )
            )
        )
    )

/**
  * Compute the compile-time `extends` result (`true`, `false`, or `boolean`
  * when either schema is unspecialized).
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Candidate subtype schema.
  * @template TTargetSchema -
  *     Candidate ancestor schema.
  */
type _is_extending<
    TSchema extends _schema,
    TTargetSchema extends _schema,
> = (
        [_schema] extends [TSchema]
        ? boolean
        : (
            [_schema] extends [TTargetSchema]
            ? boolean
            : (
                [TSchema] extends [never]
                ? false
                : (
                    [TTargetSchema] extends [never]
                    ? false
                    : (
                        [_dogmatic] extends [TSchema]
                        ? false
                        : _extends_chain<_infer_extends<TSchema>, TTargetSchema>
                    )
                )
            )
        )
    )

/**
  * Compute the compile-time `instanceof` result (`true`, `false`, or `boolean`
  * when either schema is unspecialized).
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Candidate entity schema.
  * @template TTargetSchema -
  *     Target entity type schema.
  */
type _is_instanceof<
    TSchema extends _schema,
    TTargetSchema extends _schema,
> = (
        [_schema] extends [TSchema]
        ? boolean
        : (
            [_schema] extends [TTargetSchema]
            ? boolean
            : (
                [TSchema] extends [never]
                ? false
                : (
                    [TTargetSchema] extends [never]
                    ? false
                    : (
                        [_dogmatic] extends [TTargetSchema]
                        ? true
                        : (
                            TSchema extends TTargetSchema
                            ? true
                            : _extends_chain<_infer_extends<TSchema>, TTargetSchema>
                        )
                    )
                )
            )
        )
    )

/**
  * Extract the underlying schema type `TSchema` from an {@link EntityDescriptor}.
  *
  * Type Parameters
  * ---------------
  * @template TDescriptor -
  *     Descriptor to inspect.
  */
export type _schema_of<TDescriptor extends EntityDescriptorBase> =
    TDescriptor extends { readonly _schema?: readonly [infer TSchema extends _schema] }
    ? TSchema
    : _schema


/**
  * ============================================================================
  * Errors & UEI Runtime Helpers
  * ============================================================================
  */

/**
  * Error thrown for invalid ETS operations, malformed UEIs, or invalid
  * type hierarchy definitions.
  */
export class EtsError extends Error {
    /**
      * Create a new {@link EtsError}.
      *
      * Parameters
      * ----------
      * @param {string} message -
      *     Human-readable description of the error condition.
      */
    constructor(message: string) {
        super(message)
        this.name = 'EtsError'
    }
}

/**
  * Validate a single UEI component (`namespace`, `segment`, or `identifier`).
  *
  * Parameters
  * ----------
  * @param {unknown} value -
  *     Candidate component value to validate.
  * @param {string} label -
  *     Descriptive label for error messages.
  * @param {boolean} allowColon -
  *     Whether `:` is allowed inside the component (`false` for `namespace`).
  *
  * Returns
  * -------
  * @returns {string}
  *     Validated non-empty component string.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `value` is not a non-empty string or contains invalid characters.
  */
function assertValidUeiPart(
    value: unknown,
    label: string,
    allowColon: boolean = true,
): string {
    if (typeof value !== 'string' || value.length === 0) {
        throw new EtsError(`Invalid UEI: empty or non-string ${label}`)
    }
    if (/\s/.test(value)) {
        throw new EtsError(`Invalid UEI: whitespace is not allowed in ${label} "${value}"`)
    }
    if (value.includes('/')) {
        throw new EtsError(`Invalid UEI: "/" is not allowed in ${label} "${value}"`)
    }
    if (!allowColon && value.includes(':')) {
        throw new EtsError(`Invalid UEI: ":" is not allowed in ${label} "${value}"`)
    }
    return value
}

/**
  * Parse a raw UEI string into its structured components.
  *
  * Structured as `<namespace>://<segment>/[...<subsegment>/]<identifier>`.
  *
  * Parameters
  * ----------
  * @param {string} raw -
  *     Raw UEI string to parse.
  *
  * Returns
  * -------
  * @returns {_infer<_uei>}
  *     Parsed UEI object containing `namespace`, `segments`, and `identifier`.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If the UEI string is malformed or missing a namespace or identifier.
  */
export function parseUei(raw: string): _infer<_uei> {
    if (typeof raw !== 'string' || raw.length === 0) {
        throw new EtsError('Invalid UEI: expected a non-empty string')
    }

    const schemeIndex: number = raw.indexOf('://')
    if (schemeIndex <= 0) {
        throw new EtsError(`Invalid UEI "${raw}": missing or empty namespace before "://"`)
    }

    const namespace: string = assertValidUeiPart(
        raw.slice(0, schemeIndex),
        'namespace',
        false,
    )
    const rest: string = raw.slice(schemeIndex + 3)

    if (rest.length === 0) {
        throw new EtsError(`Invalid UEI "${raw}": missing identifier after "://"`)
    }

    const splits: string[] = rest.split('/')
    for (const part of splits) {
        if (part.length === 0) {
            throw new EtsError(`Invalid UEI "${raw}": empty path segment`)
        }
        assertValidUeiPart(part, 'path segment')
    }

    const identifier: string = splits[splits.length - 1] ?? ''
    const segments: readonly string[] = Object.freeze(splits.slice(0, -1))

    return Object.freeze({
        namespace,
        segments,
        identifier,
    })
}

/**
  * Check whether `value` is a non-null, non-array plain record object.
  *
  * Parameters
  * ----------
  * @param {unknown} value -
  *     Candidate runtime value to inspect.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `value` is a non-null, non-array object.
  */
function isPlainRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
  * Validate a structured UEI object and return a frozen normalized copy.
  *
  * Parameters
  * ----------
  * @param {unknown} value -
  *     Candidate structured UEI object.
  * @param {boolean} rejectExtraKeys -
  *     Whether to reject keys other than `namespace`, `segments`, `identifier`.
  * @param {string} [path] -
  *     Optional JSON path prefix for schema-validation error messages.
  *
  * Returns
  * -------
  * @returns {_infer<_uei>}
  *     Frozen, validated UEI object.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `value` is not a valid UEI object.
  */
function validateUeiObject(
    value: unknown,
    rejectExtraKeys: boolean = false,
    path?: string,
): _infer<_uei> {
    if (!isPlainRecord(value)) {
        throw new EtsError(
            path !== undefined
                ? `Invalid value at "${path}": expected UEI object`
                : 'Invalid UEI object: expected a non-null object',
        )
    }
    if (rejectExtraKeys) {
        for (const key of Object.keys(value)) {
            if (key !== 'namespace' && key !== 'segments' && key !== 'identifier') {
                throw new EtsError(`Invalid value at "${path}": unexpected UEI key "${key}"`)
            }
        }
    }
    const namespace: string = assertValidUeiPart(value.namespace, 'namespace', false)
    const identifier: string = assertValidUeiPart(value.identifier, 'identifier')
    if (!Array.isArray(value.segments)) {
        throw new EtsError(
            path !== undefined
                ? `Invalid value at "${path}.segments": expected string array`
                : 'Invalid UEI object: segments must be an array',
        )
    }
    const segments: readonly string[] = Object.freeze(
        value.segments.map((segment: unknown): string => {
            return assertValidUeiPart(segment, 'path segment')
        }),
    )
    return Object.freeze({
        namespace,
        segments,
        identifier,
    })
}

/**
  * Format a structured UEI object back into its canonical string form.
  *
  * Parameters
  * ----------
  * @param {_infer<_uei>} uei -
  *     Structured UEI object to format.
  *
  * Returns
  * -------
  * @returns {string}
  *     Canonical UEI string `<namespace>://[...<segments>/]<identifier>`.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `uei` is not a valid structured UEI object.
  */
export function formatUei(uei: _infer<_uei>): string {
    const validated: _infer<_uei> = validateUeiObject(uei)
    if (validated.segments.length > 0) {
        return `${validated.namespace}://${validated.segments.join('/')}/${validated.identifier}`
    }
    return `${validated.namespace}://${validated.identifier}`
}

/**
  * Compare two structured UEIs for exact equality.
  *
  * Parameters
  * ----------
  * @param {_infer<_uei>} a -
  *     First UEI to compare.
  * @param {_infer<_uei>} b -
  *     Second UEI to compare.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `namespace`, `identifier`, and all `segments` match.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If either `a` or `b` is not a valid structured UEI object.
  */
export function ueiEquals(a: _infer<_uei>, b: _infer<_uei>): boolean {
    if (
        typeof a !== 'object' || a === null ||
        typeof b !== 'object' || b === null ||
        !Array.isArray(a.segments) || !Array.isArray(b.segments)
    ) {
        throw new EtsError('Invalid UEI comparison: expected valid UEI objects')
    }
    if (a.namespace !== b.namespace || a.identifier !== b.identifier) {
        return false
    }
    if (a.segments.length !== b.segments.length) {
        return false
    }
    return a.segments.every((segment, index) => segment === b.segments[index])
}


/**
  * ============================================================================
  * Entity and EntityType Contracts & Runtime Classes
  * ============================================================================
  */

/**
  * Result returned by {@link EntityType.safeParse}.
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     Inferred payload type on successful validation.
  */
export type SafeParseResult<T> =
    | {
        readonly success: true
        readonly data: T
    }
    | {
        readonly success: false
        readonly error: EtsError
    }

/**
  * Internal symbol storing on-demand schema constraint metadata directly on
  * specialized {@link EntityType} definitions without external maps.
  */
const SCHEMA_CONSTRAINT: unique symbol = Symbol('ets.schemaConstraint')

/**
  * Internal symbol storing a declarative, ETS-validated predicate directly on
  * an {@link EntityType} definition without external maps.
  */
const SCHEMA_PREDICATE: unique symbol = Symbol('ets.schemaPredicate')

/**
  * Internal specialization constraint attached directly to an {@link EntityType}
  * for tuple or list schemas.
  */
type SchemaConstraint =
    | {
        readonly kind: 'tuple'
        readonly elements: readonly EntityTypeDescriptorBase[]
    }
    | {
        readonly kind: 'list'
        readonly element: EntityTypeDescriptorBase
    }

/**
  * Internal {@link EntityType} view exposing optional {@link SCHEMA_CONSTRAINT}
  * and {@link SCHEMA_PREDICATE}.
  */
interface ConstrainedEntityType extends EntityTypeDescriptorBase {
    readonly [SCHEMA_CONSTRAINT]?: SchemaConstraint
    readonly [SCHEMA_PREDICATE]?: Record<string, unknown>
}

/**
  * Attach a {@link SchemaConstraint} directly to an {@link EntityType} as a
  * non-enumerable symbol property.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} target -
  *     Target {@link EntityType} definition.
  * @param {SchemaConstraint} constraint -
  *     Constraint metadata to attach.
  */
function attachSchemaConstraint(
    target: EntityTypeDescriptorBase,
    constraint: SchemaConstraint,
): void {
    Object.defineProperty(target, SCHEMA_CONSTRAINT, {
        value: constraint,
        enumerable: false,
        configurable: true,
        writable: false,
    })
}

/**
  * Attach a validated predicate payload directly to an {@link EntityType} as
  * a non-enumerable symbol property.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} target -
  *     Target {@link EntityType} definition.
  * @param {Record<string, unknown>} predicate -
  *     Validated predicate entity payload.
  */
function attachSchemaPredicate(
    target: EntityTypeDescriptorBase,
    predicate: Record<string, unknown>,
): void {
    Object.defineProperty(target, SCHEMA_PREDICATE, {
        value: Object.freeze(predicate),
        enumerable: false,
        configurable: true,
        writable: false,
    })
}

/**
  * Validate a candidate predicate entity or raw payload against `targetType`'s
  * own and inherited `predicates` definitions.
  *
  * Parameters
  * ----------
  * @param {UniverseStore} store -
  *     Owning universe store.
  * @param {EntityTypeDescriptorBase} targetType -
  *     {@link EntityType} whose `predicates` registry governs allowed kinds.
  * @param {unknown} input -
  *     Raw predicate object or {@link EntityInstance} extending `ets://predicate/base`.
  *
  * Returns
  * -------
  * @returns {Record<string, unknown>}
  *     Validated, normalized predicate payload.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `input` is invalid, unsupported on `targetType`, or has invalid bounds/regex.
  */
function validatePredicateForType(
    store: UniverseStore,
    targetType: EntityTypeDescriptorBase,
    input: unknown,
): Record<string, unknown> {
    let raw: unknown = input
    if (raw instanceof EntityInstance) {
        const predBase: EntityDescriptorBase | undefined = store.resolve('ets://predicate/base')
        if (!(predBase instanceof EntityType) || !raw.instanceof(predBase)) {
            throw new EtsError(
                `Invalid predicate entity "${formatUei(raw.uei)}": expected an instance of "ets://predicate/base"`,
            )
        }
        raw = raw.attributes
    }
    if (!isPlainRecord(raw) || typeof raw.kind !== 'string') {
        throw new EtsError('Invalid predicate: expected a predicate object or EntityInstance with string "kind"')
    }
    const kind: string = raw.kind
    const predType: EntityTypeDescriptorBase | undefined = targetType.predicates[kind]
    if (predType === undefined) {
        throw new EtsError(
            `Predicate kind "${kind}" is not supported on "${formatUei(targetType.uei)}"`,
        )
    }
    const validated: Record<string, unknown> =
        validateAgainstEntityType(predType, raw, '$', false) as Record<string, unknown>

    if (kind === 'regex') {
        try {
            new RegExp(validated.pattern as string, validated.flags as string)
        } catch (err: unknown) {
            const detail: string = err instanceof Error ? err.message : String(err)
            throw new EtsError(`Invalid regex predicate: ${detail}`)
        }
    } else if (kind === 'range' || kind === 'length') {
        const minVal: number = validated.min as number
        const maxVal: number = validated.max as number
        if (minVal > maxVal) {
            throw new EtsError(
                `Invalid ${kind} predicate: min (${minVal}) cannot exceed max (${maxVal})`,
            )
        }
    } else if (kind === 'and' || kind === 'or') {
        const innerList: readonly unknown[] = validated.predicates as readonly unknown[]
        return {
            kind,
            predicates: Object.freeze(
                innerList.map((item: unknown): Record<string, unknown> => {
                    return validatePredicateForType(store, targetType, item)
                }),
            ),
        }
    } else if (kind === 'not') {
        return {
            kind,
            predicate: validatePredicateForType(store, targetType, validated.predicate),
        }
    }

    return validated
}

/**
  * Check whether `value` satisfies `predicate` at `path`, returning `undefined`
  * on success or a diagnostic error message on failure.
  *
  * Parameters
  * ----------
  * @param {Record<string, unknown>} predicate -
  *     Validated predicate entity payload.
  * @param {unknown} value -
  *     Runtime value to check.
  * @param {string} path -
  *     JSON path for diagnostic error messages.
  *
  * Returns
  * -------
  * @returns {string | undefined}
  *     `undefined` if satisfied, or a human-readable failure message.
  */
function checkPredicate(
    predicate: Record<string, unknown>,
    value: unknown,
    path: string,
): string | undefined {
    const kind: string = predicate.kind as string
    if (kind === 'eq') {
        if (value !== predicate.value) {
            return `Invalid value at "${path}": expected ${JSON.stringify(predicate.value)}, got ${JSON.stringify(value)}`
        }
        return undefined
    }
    if (kind === 'in') {
        const values: readonly unknown[] = predicate.values as readonly unknown[]
        if (!values.includes(value)) {
            return `Invalid value at "${path}": expected one of ${JSON.stringify(values)}, got ${JSON.stringify(value)}`
        }
        return undefined
    }
    if (kind === 'regex') {
        const re: RegExp = new RegExp(predicate.pattern as string, predicate.flags as string)
        if (!re.test(value as string)) {
            return `Invalid value at "${path}": string ${JSON.stringify(value)} does not match /${predicate.pattern as string}/${predicate.flags as string}`
        }
        return undefined
    }
    if (kind === 'range') {
        const numVal: number = value as number
        const minVal: number = predicate.min as number
        const maxVal: number = predicate.max as number
        if (numVal < minVal || numVal > maxVal) {
            return `Invalid value at "${path}": ${numVal} is outside range [${minVal}, ${maxVal}]`
        }
        return undefined
    }
    if (kind === 'min') {
        const numVal: number = value as number
        const minVal: number = predicate.value as number
        if (numVal < minVal) {
            return `Invalid value at "${path}": ${numVal} is less than minimum ${minVal}`
        }
        return undefined
    }
    if (kind === 'max') {
        const numVal: number = value as number
        const maxVal: number = predicate.value as number
        if (numVal > maxVal) {
            return `Invalid value at "${path}": ${numVal} exceeds maximum ${maxVal}`
        }
        return undefined
    }
    if (kind === 'int') {
        if (!Number.isInteger(value as number)) {
            return `Invalid value at "${path}": expected integer, got ${value}`
        }
        return undefined
    }
    if (kind === 'length') {
        const len: number = typeof value === 'string'
            ? value.length
            : (value as readonly unknown[]).length
        const minLen: number = predicate.min as number
        const maxLen: number = predicate.max as number
        if (len < minLen || len > maxLen) {
            return `Invalid value at "${path}": length ${len} is outside [${minLen}, ${maxLen}]`
        }
        return undefined
    }
    if (kind === 'and') {
        for (const sub of predicate.predicates as readonly Record<string, unknown>[]) {
            const err: string | undefined = checkPredicate(sub, value, path)
            if (err !== undefined) {
                return err
            }
        }
        return undefined
    }
    if (kind === 'or') {
        const subs: readonly Record<string, unknown>[] =
            predicate.predicates as readonly Record<string, unknown>[]
        for (const sub of subs) {
            if (checkPredicate(sub, value, path) === undefined) {
                return undefined
            }
        }
        return `Invalid value at "${path}": did not satisfy any "or" predicate`
    }
    if (checkPredicate(predicate.predicate as Record<string, unknown>, value, path) === undefined) {
        return `Invalid value at "${path}": violated "not" predicate`
    }
    return undefined
}

/**
  * Evaluate a validated predicate payload against a runtime value at `path`.
  *
  * Parameters
  * ----------
  * @param {Record<string, unknown>} predicate -
  *     Validated predicate entity payload.
  * @param {unknown} value -
  *     Runtime value to check.
  * @param {string} path -
  *     JSON path for diagnostic error messages.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `value` does not satisfy `predicate`.
  */
function evaluatePredicate(
    predicate: Record<string, unknown>,
    value: unknown,
    path: string,
): void {
    const failure: string | undefined = checkPredicate(predicate, value, path)
    if (failure !== undefined) {
        throw new EtsError(failure)
    }
}

/**
  * Check whether `input` at root `$` is a serialized ETS envelope
  * (`{ uei, type, attributes? }`) for a target type that does not itself
  * declare `uei` and `type` struct attributes.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} targetType -
  *     Target {@link EntityType} being parsed against.
  * @param {unknown} input -
  *     Candidate root input value.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `input` should be rehydrated as an ETS envelope.
  */
function isEtsEnvelope(
    targetType: EntityTypeDescriptorBase,
    input: unknown,
): input is {
    readonly uei: string
    readonly type: string
    readonly attributes?: unknown
} {
    if (!isPlainRecord(input)) {
        return false
    }
    if (
        Object.prototype.hasOwnProperty.call(targetType.attributes, 'uei') &&
        Object.prototype.hasOwnProperty.call(targetType.attributes, 'type')
    ) {
        return false
    }
    if (typeof input.uei !== 'string' || typeof input.type !== 'string') {
        return false
    }
    for (const key of Object.keys(input)) {
        if (
            key !== 'uei' &&
            key !== 'type' &&
            key !== 'parent' &&
            key !== 'attributes' &&
            key !== 'constraint' &&
            key !== 'predicate'
        ) {
            return false
        }
    }
    return true
}

/**
  * Resolve an {@link EntityType} from a UEI string in `store`, throwing
  * {@link EtsError} if missing or not an {@link EntityType}.
  *
  * Parameters
  * ----------
  * @param {UniverseStore} store -
  *     Owning universe store.
  * @param {unknown} uei -
  *     Candidate UEI string.
  * @param {string} role -
  *     Role label for error messages.
  *
  * Returns
  * -------
  * @returns {EntityType}
  *     Resolved {@link EntityType}.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `uei` is not a string or does not resolve to an {@link EntityType}.
  */
function resolveEntityTypeByUei(
    store: UniverseStore,
    uei: unknown,
    role: string,
): EntityType {
    if (typeof uei !== 'string') {
        throw new EtsError(`Invalid ${role}: expected UEI string`)
    }
    const resolved: EntityDescriptorBase | undefined = store.resolve(uei)
    if (!(resolved instanceof EntityType)) {
        throw new EtsError(`Unknown ${role} "${uei}"`)
    }
    return resolved
}

/**
  * Rehydrate a serialized ETS envelope (`{ uei, type, parent?, attributes?, constraint? }`)
  * into a registered {@link EntityInstance} or {@link EntityType} in `targetType`'s
  * owning universe.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} targetType -
  *     Expected {@link EntityType} (or ancestor) of the rehydrated entity.
  * @param {{ readonly uei: string; readonly type: string; readonly parent?: unknown; readonly attributes?: unknown; readonly constraint?: unknown }} envelope -
  *     Parsed ETS envelope object.
  *
  * Returns
  * -------
  * @returns {EntityInstance}
  *     Newly registered {@link EntityInstance} or {@link EntityType}.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `envelope.type` is unknown, does not match/extend `targetType`,
  *     `envelope.attributes` fails validation, or `envelope.uei` collides.
  */
function rehydrateEnvelope(
    targetType: EntityTypeDescriptorBase,
    envelope: {
        readonly uei: string
        readonly type: string
        readonly parent?: unknown
        readonly attributes?: unknown
        readonly constraint?: unknown
        readonly predicate?: unknown
    },
): EntityInstance {
    const store: UniverseStore | undefined = entityStoreMap.get(targetType)
    if (store === undefined) {
        throw new EtsError(`EntityType "${formatUei(targetType.uei)}" is not bound to any universe`)
    }
    parseUei(envelope.uei)
    const resolvedType: EntityDescriptorBase | undefined = store.resolve(envelope.type)
    if (!(resolvedType instanceof EntityType)) {
        throw new EtsError(
            `Cannot rehydrate entity "${envelope.uei}": unknown entity type "${envelope.type}"`,
        )
    }
    if (resolvedType !== targetType && !resolvedType.extends(targetType)) {
        throw new EtsError(
            `Invalid value at "$": entity type "${envelope.type}" is not an instance of "${formatUei(targetType.uei)}"`,
        )
    }

    if (
        resolvedType === store.nttType ||
        envelope.parent !== undefined ||
        envelope.constraint !== undefined ||
        envelope.predicate !== undefined
    ) {
        if (
            envelope.uei.startsWith('ets://attrib/specialized/') ||
            envelope.uei.startsWith('ets://attrib/where/')
        ) {
            const existing: EntityDescriptorBase | undefined = store.resolve(envelope.uei)
            if (existing instanceof EntityType) {
                return existing
            }
        }
        const resolvedParent: EntityType | undefined = envelope.parent !== undefined
            ? resolveEntityTypeByUei(store, envelope.parent, 'parent entity type')
            : undefined
        const resolvedAttributes: Record<string, EntityTypeDescriptorBase> = {}
        if (envelope.attributes !== undefined) {
            if (!isPlainRecord(envelope.attributes)) {
                throw new EtsError(`Invalid schema attributes for "${envelope.uei}": expected record`)
            }
            for (const [key, attrUei] of Object.entries(envelope.attributes)) {
                resolvedAttributes[key] = resolveEntityTypeByUei(
                    store,
                    attrUei,
                    `attribute "${key}" entity type`,
                )
            }
        }
        const rehydratedType: EntityType = new EntityType(envelope.uei, {
            universe: store.proxy,
            type: resolvedType,
            extends: resolvedParent,
            attributes: resolvedAttributes,
        })
        if (envelope.constraint !== undefined) {
            if (!isPlainRecord(envelope.constraint)) {
                throw new EtsError(`Invalid schema constraint for "${envelope.uei}"`)
            }
            const rawConstraint: Record<string, unknown> = envelope.constraint
            if (rawConstraint.kind === 'tuple') {
                if (!Array.isArray(rawConstraint.elements)) {
                    throw new EtsError(`Invalid tuple constraint elements for "${envelope.uei}"`)
                }
                attachSchemaConstraint(rehydratedType, {
                    kind: 'tuple',
                    elements: rawConstraint.elements.map((elUei: unknown, idx: number): EntityType => {
                        return resolveEntityTypeByUei(store, elUei, `tuple element at index ${idx}`)
                    }),
                })
            } else if (rawConstraint.kind === 'list') {
                attachSchemaConstraint(rehydratedType, {
                    kind: 'list',
                    element: resolveEntityTypeByUei(store, rawConstraint.element, 'list element type'),
                })
            } else {
                throw new EtsError(`Unknown schema constraint kind for "${envelope.uei}"`)
            }
        }
        if (envelope.predicate !== undefined) {
            const validatedPred: Record<string, unknown> =
                validatePredicateForType(store, rehydratedType, envelope.predicate)
            attachSchemaPredicate(rehydratedType, validatedPred)
        }
        return rehydratedType
    }

    if (envelope.attributes === undefined) {
        if (formatUei(resolvedType.uei) === 'ets://dogmatic') {
            return resolvedType.instance(envelope.uei)
        }
        validateAgainstEntityType(resolvedType, undefined, '$', false)
    }
    return resolvedType.instance(envelope.uei, envelope.attributes)
}

/**
  * Validate a runtime value on-demand against an {@link EntityType} definition.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} targetType -
  *     Target {@link EntityType} schema to validate against.
  * @param {unknown} input -
  *     Candidate runtime value (raw payload or {@link EntityInstance}).
  * @param {string} path -
  *     JSON-path string used for diagnostic error messages.
  * @param {boolean} [allowEnvelope=false] -
  *     Whether a root `$` ETS envelope should be rehydrated into an {@link EntityInstance}.
  *
  * Returns
  * -------
  * @returns {unknown}
  *     Validated payload value.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `input` violates `targetType`'s schema or belongs to another universe.
  */
function validateAgainstEntityType(
    targetType: EntityTypeDescriptorBase,
    input: unknown,
    path: string = '$',
    allowEnvelope: boolean = false,
): unknown {
    if (allowEnvelope && path === '$' && isEtsEnvelope(targetType, input)) {
        return rehydrateEnvelope(targetType, input)
    }
    let raw: unknown = input
    if (raw instanceof EntityInstance) {
        if (!raw.instanceof(targetType)) {
            throw new EtsError(
                `Invalid value at "${path}": entity "${formatUei(raw.uei)}" is not an instance of "${formatUei(targetType.uei)}"`,
            )
        }
        raw = raw.attributes
    }

    const canonical: string = formatUei(targetType.uei)
    if (canonical === 'ets://dogmatic') {
        return raw
    }
    if (canonical === 'ets://ntt-type') {
        if (!isPlainRecord(raw)) {
            throw new EtsError(`Invalid value at "${path}": expected an object for "${canonical}"`)
        }
        return raw
    }
    if (canonical === 'ets://attrib/str') {
        if (typeof raw !== 'string') {
            throw new EtsError(`Invalid value at "${path}": expected string, got ${typeof raw}`)
        }
        return raw
    }
    if (canonical === 'ets://attrib/num') {
        if (typeof raw !== 'number' || !Number.isFinite(raw)) {
            throw new EtsError(`Invalid value at "${path}": expected finite number`)
        }
        return raw
    }
    if (canonical === 'ets://attrib/bool') {
        if (typeof raw !== 'boolean') {
            throw new EtsError(`Invalid value at "${path}": expected boolean, got ${typeof raw}`)
        }
        return raw
    }
    if (canonical === 'ets://attrib/tuple' || canonical === 'ets://attrib/list') {
        if (!Array.isArray(raw)) {
            throw new EtsError(`Invalid value at "${path}": expected array`)
        }
        return raw
    }
    if (canonical === 'ets://uei') {
        return validateUeiObject(raw, true, path)
    }

    let result: unknown = raw
    const constraint: SchemaConstraint | undefined =
        (targetType as ConstrainedEntityType)[SCHEMA_CONSTRAINT]
    if (constraint !== undefined) {
        if (constraint.kind === 'tuple') {
            if (!Array.isArray(raw)) {
                throw new EtsError(`Invalid value at "${path}": expected tuple array`)
            }
            if (raw.length !== constraint.elements.length) {
                throw new EtsError(
                    `Invalid value at "${path}": expected tuple of length ${constraint.elements.length}, got ${raw.length}`,
                )
            }
            result = Object.freeze(
                constraint.elements.map((elType: EntityTypeDescriptorBase, index: number): unknown => {
                    return validateAgainstEntityType(elType, raw[index], `${path}[${index}]`)
                }),
            )
        } else {
            if (!Array.isArray(raw)) {
                throw new EtsError(`Invalid value at "${path}": expected list array`)
            }
            result = Object.freeze(
                raw.map((item: unknown, index: number): unknown => {
                    return validateAgainstEntityType(constraint.element, item, `${path}[${index}]`)
                }),
            )
        }
    } else {
        const attrEntries: [string, EntityTypeDescriptorBase][] = Object.entries(targetType.attributes)
        if (attrEntries.length > 0 || canonical === 'ets://attrib/struct' || isExtendingUei(targetType, 'ets://attrib/struct')) {
            if (!isPlainRecord(raw)) {
                throw new EtsError(`Invalid value at "${path}": expected struct object`)
            }
            const record: Record<string, unknown> = raw as Record<string, unknown>
            for (const key of Object.keys(record)) {
                if (!Object.prototype.hasOwnProperty.call(targetType.attributes, key)) {
                    throw new EtsError(`Invalid value at "${path}": unexpected attribute "${key}"`)
                }
            }
            const validated: Record<string, unknown> = {}
            for (const [key, attrType] of attrEntries) {
                if (!Object.prototype.hasOwnProperty.call(record, key)) {
                    throw new EtsError(`Invalid value at "${path}": missing required attribute "${key}"`)
                }
                validated[key] = validateAgainstEntityType(attrType, record[key], `${path}.${key}`)
            }
            result = Object.freeze(validated)
        } else if (targetType.parent !== undefined) {
            result = validateAgainstEntityType(targetType.parent, raw, path)
        }
    }

    const predicate: Record<string, unknown> | undefined =
        (targetType as ConstrainedEntityType)[SCHEMA_PREDICATE]
    if (predicate !== undefined) {
        evaluatePredicate(predicate, result, path)
    }

    return result
}

/**
  * Check on-demand whether `targetType` has an ancestor with UEI `ancestorUei`.
  *
  * Parameters
  * ----------
  * @param {EntityTypeDescriptorBase} targetType -
  *     Entity type whose `parent` chain is inspected.
  * @param {string} ancestorUei -
  *     Canonical UEI of the ancestor type to match.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `ancestorUei` appears in `targetType`'s `parent` chain.
  */
function isExtendingUei(
    targetType: EntityTypeDescriptorBase,
    ancestorUei: string,
): boolean {
    let current: EntityTypeDescriptorBase | undefined = targetType.parent
    while (current !== undefined) {
        if (formatUei(current.uei) === ancestorUei) {
            return true
        }
        current = current.parent
    }
    return false
}

/**
  * Non-generic base contract for any ETS entity instance, providing a
  * variance-safe supertype across all specialized {@link EntityDescriptor}s.
  */
export interface EntityDescriptorBase {
    readonly uei: _infer<_uei>
    readonly type: EntityTypeDescriptorBase

    /**
      * Check whether this entity is an instance of the given target entity type.
      *
      * Parameters
      * ----------
      * @param {EntityTypeDescriptorBase} target -
      *     Target entity type to check in the instance chain.
      *
      * Returns
      * -------
      * @returns {boolean}
      *     `true` if this entity is an instance of `target` or any subtype of
      *     `target`, `false` otherwise.
      */
    instanceof(target: EntityTypeDescriptorBase): boolean

    /**
      * Validate and serialize this entity instance as a JSON ETS envelope
      * (`{ uei, type, attributes? }`).
      *
      * Returns
      * -------
      * @returns {string}
      *     Canonical JSON string representation of this entity instance.
      */
    serialize(): string
}

/**
  * Non-generic base contract for any ETS entity type, providing a
  * variance-safe supertype across all specialized {@link EntityTypeDescriptor}s.
  */
export interface EntityTypeDescriptorBase extends EntityDescriptorBase {
    readonly parent: EntityTypeDescriptorBase | undefined
    readonly attributes: Record<string, EntityTypeDescriptorBase>
    readonly predicates: Record<string, EntityTypeDescriptorBase>

    /**
      * Check whether this entity type extends the given target entity type.
      *
      * Parameters
      * ----------
      * @param {EntityTypeDescriptorBase} target -
      *     Target entity type to check in the extension chain.
      *
      * Returns
      * -------
      * @returns {boolean}
      *     `true` if `target` is an ancestor of this entity type, `false` otherwise.
      */
    extends(target: EntityTypeDescriptorBase): boolean
}

/**
  * Variance-safe structural contract for any ETS entity instance,
  * derived from `TSchema` by inferring its inner type `T` and `TExtends`.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity.
  */
export interface EntityDescriptor<
    TSchema extends _schema = _schema,
> extends EntityDescriptorBase {
    readonly uei: _infer<_uei>
    readonly type: EntityTypeDescriptorBase

    /**
      * Phantom marker preserving `TSchema` for type inference without runtime cost.
      */
    readonly _schema?: readonly [TSchema]

    /**
      * Check whether this entity is an instance of the given target entity type.
      *
      * Type Parameters
      * ---------------
      * @template TTarget -
      *     Descriptor type of the target entity type.
      *
      * Parameters
      * ----------
      * @param {TTarget} target -
      *     Target entity type to check in the instance chain.
      *
      * Returns
      * -------
      * @returns {_is_instanceof<TSchema, _schema_of<TTarget>>}
      *     `true` if this entity is an instance of `target` or any subtype of
      *     `target`, `false` if not, or `boolean` when either schema is
      *     unspecialized.
      */
    instanceof<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_instanceof<TSchema, _schema_of<TTarget>>
}

/**
  * Variance-safe structural contract for any ETS entity type,
  * derived from `TSchema` by inferring its inner type `T` and `TExtends`.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity type.
  */
export interface EntityTypeDescriptor<
    TSchema extends _schema = _schema,
> extends EntityDescriptor<TSchema> {
    readonly parent: _infer_parent<TSchema>
    readonly attributes: _infer_attribute_definitions<TSchema>
    readonly predicates: Record<string, EntityTypeDescriptorBase>

    /**
      * Check whether this entity type extends the given target entity type.
      *
      * Type Parameters
      * ---------------
      * @template TTarget -
      *     Descriptor type of the target ancestor entity type.
      *
      * Parameters
      * ----------
      * @param {TTarget} target -
      *     Target entity type to check in the extension chain.
      *
      * Returns
      * -------
      * @returns {_is_extending<TSchema, _schema_of<TTarget>>}
      *     `true` if `target` is an ancestor of this entity type, `false` if not,
      *     or `boolean` when either schema is unspecialized.
      */
    extends<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_extending<TSchema, _schema_of<TTarget>>

    /**
      * Validate an unknown value against this entity type's schema.
      *
      * Parameters
      * ----------
      * @param {unknown} input -
      *     Candidate value or {@link EntityInstance} to validate.
      *
      * Returns
      * -------
      * @returns {_infer<TSchema>}
      *     Validated payload conforming to `_infer<TSchema>`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `input` fails schema validation.
      */
    parse<TInput extends { readonly uei: string; readonly type: string; readonly attributes?: unknown }>(
        input: TInput,
    ): EntityInstance<TSchema>
    parse(input: unknown): _infer<TSchema>

    /**
      * Validate an unknown value against this entity type's schema without throwing.
      *
      * Parameters
      * ----------
      * @param {unknown} input -
      *     Candidate value or {@link EntityInstance} to validate.
      *
      * Returns
      * -------
      * @returns {SafeParseResult<_infer<TSchema>>}
      *     Discriminated result with `data` or `error`.
      */
    safeParse(input: unknown): SafeParseResult<_infer<TSchema>>

    /**
      * Parse a JSON string and validate the resulting value against this entity type.
      *
      * Type Parameters
      * ---------------
      * @template TResult -
      *     Expected parsed result type (defaults to `_infer<TSchema>`; pass
      *     `EntityInstance<typeof MyType>` when rehydrating an ETS envelope).
      *
      * Parameters
      * ----------
      * @param {string} json -
      *     JSON string to parse and validate.
      *
      * Returns
      * -------
      * @returns {TResult}
      *     Validated payload or rehydrated {@link EntityInstance}.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `json` is not valid JSON or fails schema validation.
      */
    parseJSON<TResult = _infer<TSchema>>(json: string): TResult

    /**
      * Validate `value` against this entity type and serialize it to JSON.
      *
      * For {@link EntityInstance} inputs, serializes an ETS envelope
      * (`{ uei, type, attributes? }`). For raw values, serializes the payload.
      *
      * Parameters
      * ----------
      * @param {Entity<TSchema>} value -
      *     Raw payload or {@link EntityInstance} to validate and serialize.
      *
      * Returns
      * -------
      * @returns {string}
      *     JSON string representation.
      */
    serialize(): string
    serialize(value: Entity<TSchema> | EntityDescriptorBase): string

    /**
      * Derive a constrained subtype of this entity type by attaching a
      * declarative ETS predicate entity (or raw predicate payload).
      *
      * Parameters
      * ----------
      * @param {Record<string, unknown> | EntityDescriptorBase} predicate -
      *     Predicate entity or raw payload matching one of `this.predicates`.
      * @param {string} [uei] -
      *     Optional custom UEI for the constrained subtype.
      *
      * Returns
      * -------
      * @returns {EntityType<TSchema>}
      *     Constrained {@link EntityType} extending `this`.
      */
    where(
        predicate: Record<string, unknown> | EntityDescriptorBase,
        uei?: string,
    ): EntityType<TSchema>
}

/**
  * Resolve an ETS schema type from either a raw `_schema` or an
  * {@link EntityDescriptorBase} (such as `typeof MyType`).
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     ETS schema or entity descriptor to unwrap.
  *
  * See Also
  * --------
  * {@link Entity}
  * {@link _schema_of}
  */
type _resolve_schema<T extends _schema | EntityDescriptorBase> =
    T extends EntityDescriptorBase
    ? _schema_of<T>
    : T extends _schema
    ? T
    : never

/**
  * Dual ETS entity type: either a raw unboxed value conforming to `_infer<TSchema>`
  * or a registered {@link EntityInstance} carrying UEI and type metadata.
  *
  * Type Parameters
  * ---------------
  * @template T -
  *     ETS schema or {@link EntityDescriptorBase} (such as `typeof MyType`)
  *     describing the entity.
  */
export type Entity<
    T extends _schema | EntityDescriptorBase = _schema,
> = _infer<_resolve_schema<T>> | EntityInstance<_resolve_schema<T>>

/**
  * Configuration options for constructing an {@link EntityInstance}.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing the entity.
  * @template TAttributes -
  *     Runtime attribute payload type for the entity.
  */
export interface EntityInstanceOptions<
    TSchema extends _schema = _schema,
    TAttributes = _infer<TSchema>,
> {
    readonly universe?: Multiverse
    readonly type?: EntityTypeDescriptorBase
    readonly attributes?: TAttributes
    readonly _schema?: readonly [TSchema]
}

/**
  * Configuration options for constructing an {@link EntityType}.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing the entity type.
  */
export interface EntityTypeOptions<
    TSchema extends _schema = _schema,
> {
    readonly universe?: Multiverse
    readonly type?: EntityTypeDescriptorBase
    readonly extends?: [_schema] extends [TSchema]
    ? (EntityTypeDescriptorBase | undefined)
    : _infer_parent<TSchema>
    readonly attributes?: _infer_attribute_definitions<TSchema>
    readonly predicates?: Record<string, EntityTypeDescriptorBase>
}

/**
  * Assert that `target` is a valid {@link EntityType} belonging to `expectedStore`.
  *
  * Parameters
  * ----------
  * @param {unknown} target -
  *     Candidate entity type descriptor to validate.
  * @param {UniverseStore | undefined} expectedStore -
  *     Optional owning store that `target` must belong to.
  * @param {string} role -
  *     Descriptive role name for error messages.
  *
  * Returns
  * -------
  * @returns {UniverseStore}
  *     Owning {@link UniverseStore} of `target`.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `target` is not an {@link EntityType} or belongs to a different universe.
  */
function assertValidEntityTypeArg(
    target: unknown,
    expectedStore: UniverseStore | undefined,
    role: string,
): UniverseStore {
    if (!(target instanceof EntityType)) {
        throw new EtsError(`Invalid ${role}: expected an EntityType instance`)
    }
    const targetStore: UniverseStore | undefined = entityStoreMap.get(target)
    if (targetStore === undefined) {
        throw new EtsError(`Invalid ${role} "${formatUei(target.uei)}": not bound to any universe`)
    }
    if (expectedStore !== undefined && targetStore !== expectedStore) {
        throw new EtsError(
            `Cross-universe ${role} "${formatUei(target.uei)}" is not allowed`,
        )
    }
    return targetStore
}

/**
  * Resolve the owning {@link UniverseStore} from constructor options, validating
  * that all supplied references belong to the same universe.
  *
  * Parameters
  * ----------
  * @param {Multiverse | undefined} universeOpt -
  *     Explicit `universe` option.
  * @param {EntityTypeDescriptorBase | undefined} typeOpt -
  *     Explicit `type` option.
  * @param {EntityTypeDescriptorBase | undefined} extendsOpt -
  *     Explicit `extends` option.
  *
  * Returns
  * -------
  * @returns {UniverseStore}
  *     Resolved {@link UniverseStore}.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If no universe can be resolved or if references span multiple universes.
  */
function resolveTargetStore(
    universeOpt: Multiverse | undefined,
    typeOpt: EntityTypeDescriptorBase | undefined,
    extendsOpt?: EntityTypeDescriptorBase | undefined,
): UniverseStore {
    let resolved: UniverseStore | undefined

    if (universeOpt !== undefined) {
        const store: UniverseStore | undefined = multiverseStoreMap.get(universeOpt)
        if (store === undefined) {
            throw new EtsError('Invalid universe option: expected a Multiverse or Universe instance')
        }
        resolved = store
    }

    if (typeOpt !== undefined) {
        resolved = assertValidEntityTypeArg(typeOpt, resolved, 'entity type')
    }

    if (extendsOpt !== undefined) {
        resolved = assertValidEntityTypeArg(extendsOpt, resolved, 'parent entity type')
    }

    if (resolved === undefined) {
        throw new EtsError(
            'Cannot construct entity without an owning universe, type, or parent',
        )
    }
    return resolved
}

/**
  * Runtime representation of a registered ETS entity instance.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity.
  * @template TAttributes -
  *     Runtime attribute payload type stored on this entity.
  */
export class EntityInstance<
    TSchema extends _schema = _schema,
    TAttributes = _infer<TSchema>,
> implements EntityDescriptor<TSchema> {
    readonly uei: _infer<_uei>
    readonly type: EntityTypeDescriptorBase
    readonly attributes?: TAttributes

    /**
      * Phantom marker preserving `TSchema` for type inference without runtime cost.
      */
    declare readonly _schema?: readonly [TSchema]

    /**
      * Create a new {@link EntityInstance}.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for this entity.
      * @param {EntityInstanceOptions<TSchema, TAttributes>} options -
      *     Entity universe, type, and optional attribute payload.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed, no universe/type is provided, or `uei` collides.
      */
    constructor(
        uei: string,
        options: EntityInstanceOptions<TSchema, TAttributes>,
    ) {
        if (typeof options !== 'object' || options === null) {
            throw new EtsError('Invalid EntityInstance options: expected an options object')
        }
        const parsedUei: _infer<_uei> = parseUei(uei)
        const store: UniverseStore = resolveTargetStore(
            options.universe,
            options.type,
        )

        this.uei = parsedUei
        this.type = options.type ?? store.dogmaticType
        this.attributes = options.attributes

        if (this._shouldAutoRegister()) {
            store.register(this)
        }
    }

    /**
      * Internal hook allowing {@link EntityType} to defer registration until its
      * hierarchy and attribute definitions are fully validated.
      *
      * Returns
      * -------
      * @returns {boolean}
      *     `true` for {@link EntityInstance}; overridden to `false` in {@link EntityType}.
      */
    protected _shouldAutoRegister(): boolean {
        return true
    }

    /**
      * Check whether this entity is an instance of `target` or one of its subtypes.
      *
      * Type Parameters
      * ---------------
      * @template TTarget -
      *     Descriptor type of the target entity type.
      *
      * Parameters
      * ----------
      * @param {TTarget} target -
      *     Target entity type to test against.
      *
      * Returns
      * -------
      * @returns {_is_instanceof<TSchema, _schema_of<TTarget>>}
      *     `true` if `this.type` equals `target` or transitively extends `target`,
      *     `false` otherwise.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `target` is not a valid {@link EntityType} in the same universe.
      */
    instanceof<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_instanceof<TSchema, _schema_of<TTarget>> {
        const ownerStore: UniverseStore | undefined = entityStoreMap.get(this)
        assertValidEntityTypeArg(target, ownerStore, 'target entity type')

        if (this.type === target) {
            return true as _is_instanceof<TSchema, _schema_of<TTarget>>
        }
        return this.type.extends(target) as _is_instanceof<TSchema, _schema_of<TTarget>>
    }

    /**
      * Validate and serialize this entity instance as a JSON ETS envelope
      * (`{ uei, type, attributes? }`).
      *
      * Returns
      * -------
      * @returns {string}
      *     Canonical JSON string representation of this entity instance.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If this entity's `attributes` fail schema validation against `this.type`.
      */
    serialize(): string {
        return (this.type as EntityType).serialize(this as unknown as Entity<_schema>)
    }
}

/**
  * Runtime representation of an ETS entity type.
  *
  * Every entity type is itself an entity (extending {@link EntityInstance}) and
  * may extend a parent entity type while inheriting and declaring attribute
  * type definitions.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity type.
  */
export class EntityType<
    TSchema extends _schema = _schema,
> extends EntityInstance<TSchema, _infer_attribute_definitions<TSchema>> implements EntityTypeDescriptor<TSchema> {
    readonly parent: _infer_parent<TSchema>
    declare readonly attributes: _infer_attribute_definitions<TSchema>
    readonly predicates: Record<string, EntityTypeDescriptorBase>

    /**
      * Phantom marker preserving `TSchema` for type inference without runtime cost.
      */
    declare readonly _schema?: readonly [TSchema]

    /**
      * Create a new {@link EntityType}.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for this entity type.
      * @param {EntityTypeOptions<TSchema>} options -
      *     Entity universe/metatype (`universe`, `type`), parent type (`extends`),
      *     and attribute descriptors (`attributes`).
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed, options are invalid, or a circular extension
      *     chain is detected.
      */
    constructor(
        uei: string,
        options: EntityTypeOptions<TSchema>,
    ) {
        if (typeof options !== 'object' || options === null) {
            throw new EtsError('Invalid EntityType options: expected an options object')
        }
        const store: UniverseStore = resolveTargetStore(
            options.universe,
            options.type,
            options.extends,
        )
        super(uei, {
            universe: store.proxy,
            type: options.type ?? store.nttType,
        })

        const parent: _infer_parent<TSchema> =
            (options.extends ?? undefined) as _infer_parent<TSchema>
        if (parent !== undefined) {
            EntityType._assertNoCycle(this, parent)
        }
        this.parent = parent

        let inherited: Record<string, EntityTypeDescriptorBase> = {}
        if (parent !== undefined) {
            inherited = parent.attributes
        }
        const ownRaw: unknown = options.attributes ?? {}
        if (!isPlainRecord(ownRaw)) {
            throw new EtsError('Invalid EntityType attributes: expected a record of EntityType descriptors')
        }
        const own: Record<string, EntityTypeDescriptorBase> =
            ownRaw as Record<string, EntityTypeDescriptorBase>
        for (const [key, desc] of Object.entries(own)) {
            assertValidEntityTypeArg(desc, store, `attribute "${key}"`)
        }

        this.attributes = Object.freeze({
            ...inherited,
            ...own,
        }) as _infer_attribute_definitions<TSchema>

        const inheritedPredicates: Record<string, EntityTypeDescriptorBase> =
            parent !== undefined ? parent.predicates : {}
        const ownPredicatesRaw: unknown = options.predicates ?? {}
        if (!isPlainRecord(ownPredicatesRaw)) {
            throw new EtsError('Invalid EntityType predicates: expected a record of EntityType descriptors')
        }
        const ownPredicates: Record<string, EntityTypeDescriptorBase> =
            ownPredicatesRaw as Record<string, EntityTypeDescriptorBase>
        for (const [key, desc] of Object.entries(ownPredicates)) {
            assertValidEntityTypeArg(desc, store, `predicate "${key}"`)
        }
        this.predicates = Object.freeze({
            ...inheritedPredicates,
            ...ownPredicates,
        })

        store.register(this)
    }

    /**
      * Defer registration until {@link EntityType} validates `parent` and `attributes`.
      *
      * Returns
      * -------
      * @returns {boolean}
      *     Always `false`.
      */
    protected override _shouldAutoRegister(): boolean {
        return false
    }

    /**
      * Verify that attaching `parent` does not introduce a cycle in the
      * extension chain.
      *
      * Parameters
      * ----------
      * @param {EntityTypeDescriptorBase} self -
      *     Entity type being constructed.
      * @param {EntityTypeDescriptorBase} parent -
      *     Proposed parent entity type.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `self` appears in `parent`'s extension chain.
      */
    private static _assertNoCycle(
        self: EntityTypeDescriptorBase,
        parent: EntityTypeDescriptorBase,
    ): void {
        const visited: Set<EntityTypeDescriptorBase> = new Set<EntityTypeDescriptorBase>([self])
        let current: EntityTypeDescriptorBase | undefined = parent
        while (current !== undefined) {
            if (visited.has(current)) {
                throw new EtsError(
                    `Circular extension detected for entity type "${formatUei(self.uei)}"`,
                )
            }
            visited.add(current)
            current = current.parent
        }
    }

    /**
      * Check whether this entity type transitively extends `target`.
      *
      * Type Parameters
      * ---------------
      * @template TTarget -
      *     Descriptor type of the target ancestor entity type.
      *
      * Parameters
      * ----------
      * @param {TTarget} target -
      *     Target entity type to look up in the `parent` chain.
      *
      * Returns
      * -------
      * @returns {_is_extending<TSchema, _schema_of<TTarget>>}
      *     `true` if `target` is found in the extension chain, `false` if not,
      *     or `boolean` when either schema is unspecialized.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `target` is not a valid {@link EntityType} in the same universe.
      */
    extends<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_extending<TSchema, _schema_of<TTarget>> {
        const ownerStore: UniverseStore | undefined = entityStoreMap.get(this)
        assertValidEntityTypeArg(target, ownerStore, 'target entity type')

        let current: EntityTypeDescriptorBase | undefined = this.parent
        while (current !== undefined) {
            if (current === target) {
                return true as _is_extending<TSchema, _schema_of<TTarget>>
            }
            current = current.parent
        }
        return false as _is_extending<TSchema, _schema_of<TTarget>>
    }

    /**
      * Instantiate an {@link EntityInstance} of this entity type.
      *
      * Parameters
      * ----------
      * @param {string} [uei] -
      *     Unique Entity Identifier string for the new entity instance; defaults
      *     to an auto-generated unique UEI under this type's namespace.
      * @param {_infer<TSchema>} [attributes] -
      *     Optional attribute payload conforming to this entity type's schema.
      *
      * Returns
      * -------
      * @returns {EntityInstance<TSchema>}
      *     New {@link EntityInstance} whose `type` is `this`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed or collides with an existing UEI.
      */
    instance(
        uei?: string,
        attributes?: _infer<TSchema>,
    ): EntityInstance<TSchema> {
        const store: UniverseStore | undefined = entityStoreMap.get(this)
        if (store === undefined) {
            throw new EtsError(`EntityType "${formatUei(this.uei)}" is not bound to any universe`)
        }
        let targetUei: string | undefined = uei
        if (targetUei === undefined) {
            const typePath: string = this.uei.segments.length > 0
                ? `${this.uei.segments.join('/')}/${this.uei.identifier}`
                : this.uei.identifier
            do {
                const id: number = store.nextId()
                targetUei = `${this.uei.namespace}://_instances/${typePath}/instance-${id}`
            } while (store.has(targetUei))
        }
        const validatedAttributes: _infer<TSchema> | undefined =
            attributes !== undefined
                ? validateAgainstEntityType(this, attributes, '$', false) as _infer<TSchema>
                : undefined
        return new EntityInstance<TSchema>(targetUei, {
            universe: store.proxy,
            type: this,
            attributes: validatedAttributes,
        })
    }

    /**
      * Validate an unknown value against this entity type's schema.
      *
      * Parameters
      * ----------
      * @param {unknown} input -
      *     Candidate value or {@link EntityInstance} to validate.
      *
      * Returns
      * -------
      * @returns {_infer<TSchema>}
      *     Validated payload conforming to `_infer<TSchema>`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `input` fails schema validation.
      */
    parse<TInput extends { readonly uei: string; readonly type: string; readonly attributes?: unknown }>(
        input: TInput,
    ): EntityInstance<TSchema>
    parse(input: unknown): _infer<TSchema>
    parse(input: unknown): _infer<TSchema> | EntityInstance<TSchema> {
        return validateAgainstEntityType(this, input, '$', true) as _infer<TSchema>
    }

    /**
      * Validate an unknown value against this entity type's schema without throwing.
      *
      * Parameters
      * ----------
      * @param {unknown} input -
      *     Candidate value or {@link EntityInstance} to validate.
      *
      * Returns
      * -------
      * @returns {SafeParseResult<_infer<TSchema>>}
      *     Discriminated result with `data` on success or `error` on failure.
      */
    safeParse(input: unknown): SafeParseResult<_infer<TSchema>> {
        try {
            return {
                success: true,
                data: this.parse(input),
            }
        } catch (err: unknown) {
            return {
                success: false,
                error: err instanceof EtsError ? err : new EtsError(String(err)),
            }
        }
    }

    /**
      * Parse a JSON string and validate the resulting value against this entity type.
      *
      * Parameters
      * ----------
      * @param {string} json -
      *     JSON string to parse and validate.
      *
      * Returns
      * -------
      * @returns {_infer<TSchema>}
      *     Validated payload conforming to `_infer<TSchema>`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `json` is not a string, is malformed JSON, or fails schema validation.
      */
    parseJSON<TResult = _infer<TSchema>>(json: string): TResult {
        if (typeof json !== 'string') {
            throw new EtsError('Invalid JSON input: expected a string')
        }
        let parsed: unknown
        try {
            parsed = JSON.parse(json) as unknown
        } catch (err: unknown) {
            const detail: string = err instanceof Error ? err.message : String(err)
            throw new EtsError(`Invalid JSON syntax: ${detail}`)
        }
        return this.parse(parsed) as unknown as TResult
    }

    /**
      * Validate `value` against this entity type and serialize it to a JSON string.
      *
      * For {@link EntityInstance} inputs, serializes an ETS envelope
      * (`{ uei, type, attributes? }`). For raw unboxed values, serializes the
      * validated payload directly.
      *
      * Parameters
      * ----------
      * @param {Entity<TSchema>} value -
      *     Raw payload or {@link EntityInstance} to validate and serialize.
      *
      * Returns
      * -------
      * @returns {string}
      *     JSON string representation.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `value` fails schema validation.
      */
    override serialize(): string
    override serialize(value: Entity<TSchema> | EntityDescriptorBase): string
    override serialize(value?: Entity<TSchema> | EntityDescriptorBase): string {
        if (arguments.length === 0) {
            return super.serialize()
        }
        if (value instanceof EntityInstance) {
            if (!value.instanceof(this)) {
                throw new EtsError(
                    `Invalid value at "$": entity "${formatUei(value.uei)}" is not an instance of "${formatUei(this.uei)}"`,
                )
            }
            if (value instanceof EntityType) {
                const serializedAttrs: Record<string, string> = {}
                for (const [attrKey, attrDesc] of Object.entries(value.attributes)) {
                    serializedAttrs[attrKey] = formatUei(attrDesc.uei)
                }
                const rawConstraint: SchemaConstraint | undefined =
                    (value as ConstrainedEntityType)[SCHEMA_CONSTRAINT]
                let serializedConstraint: Record<string, unknown> | undefined
                if (rawConstraint !== undefined) {
                    if (rawConstraint.kind === 'tuple') {
                        serializedConstraint = {
                            kind: 'tuple',
                            elements: rawConstraint.elements.map((el: EntityTypeDescriptorBase): string => {
                                return formatUei(el.uei)
                            }),
                        }
                    } else {
                        serializedConstraint = {
                            kind: 'list',
                            element: formatUei(rawConstraint.element.uei),
                        }
                    }
                }
                const rawPredicate: Record<string, unknown> | undefined =
                    (value as ConstrainedEntityType)[SCHEMA_PREDICATE]
                const typeEnvelope: {
                    readonly uei: string
                    readonly type: string
                    readonly parent?: string
                    readonly attributes: Record<string, string>
                    readonly constraint?: Record<string, unknown>
                    readonly predicate?: Record<string, unknown>
                } = {
                    uei: formatUei(value.uei),
                    type: formatUei(value.type.uei),
                    ...(value.parent !== undefined ? { parent: formatUei(value.parent.uei) } : {}),
                    attributes: serializedAttrs,
                    ...(serializedConstraint !== undefined ? { constraint: serializedConstraint } : {}),
                    ...(rawPredicate !== undefined ? { predicate: rawPredicate } : {}),
                }
                return JSON.stringify(typeEnvelope)
            }
            const validated: unknown = value.attributes !== undefined
                ? validateAgainstEntityType(value.type, value.attributes, '$')
                : (
                    formatUei(value.type.uei) === 'ets://dogmatic'
                        ? undefined
                        : validateAgainstEntityType(value.type, undefined, '$')
                )
            const envelope: {
                readonly uei: string
                readonly type: string
                readonly attributes?: unknown
            } = validated !== undefined
                ? {
                    uei: formatUei(value.uei),
                    type: formatUei(value.type.uei),
                    attributes: validated,
                }
                : {
                    uei: formatUei(value.uei),
                    type: formatUei(value.type.uei),
                }
            return JSON.stringify(envelope)
        }
        const validated: _infer<TSchema> = this.parse(value)
        return JSON.stringify(validated)
    }

    /**
      * Derive a constrained subtype of this entity type by attaching a
      * declarative ETS predicate entity (or raw predicate payload).
      *
      * Parameters
      * ----------
      * @param {Record<string, unknown> | EntityDescriptorBase} predicate -
      *     Predicate entity or raw payload matching one of `this.predicates`.
      * @param {string} [uei] -
      *     Optional custom UEI for the constrained subtype.
      *
      * Returns
      * -------
      * @returns {EntityType<TSchema>}
      *     Constrained {@link EntityType} extending `this`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `predicate` is invalid, unsupported on this type, or `uei` collides.
      */
    where(
        predicate: Record<string, unknown> | EntityDescriptorBase,
        uei?: string,
    ): EntityType<TSchema> {
        const store: UniverseStore | undefined = entityStoreMap.get(this)
        if (store === undefined) {
            throw new EtsError(`EntityType "${formatUei(this.uei)}" is not bound to any universe`)
        }
        const validated: Record<string, unknown> = validatePredicateForType(store, this, predicate)
        const targetUei: string = uei ??
            `ets://attrib/where/${encodeURIComponent(formatUei(this.uei))}:${encodeURIComponent(JSON.stringify(validated))}`
        if (uei === undefined) {
            const existing: EntityDescriptorBase | undefined = store.resolve(targetUei)
            if (existing instanceof EntityType && existing.extends(this)) {
                return existing as EntityType<TSchema>
            }
        }
        const constrained: EntityType<TSchema> = this.extend<TSchema>(targetUei)
        attachSchemaPredicate(constrained, validated)
        return constrained
    }

    /**
      * Define a new {@link EntityType} extending this entity type with
      * additional attribute descriptors inferred from `options.attributes`.
      *
      * Type Parameters
      * ---------------
      * @template TExtra -
      *     Additional attribute descriptors declared on the derived entity type.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for the derived entity type.
      * @param {{ readonly type?: EntityTypeDescriptorBase; readonly attributes: TExtra }} options -
      *     Metatype (`type`) and additional attribute descriptors (`attributes`).
      *
      * Returns
      * -------
      * @returns {EntityType<_ntt_type<_struct<{ readonly [K in keyof TExtra]: _schema_of<TExtra[K]> & _ntt_type_marker }>, TSchema & _ntt_type_marker>>}
      *     New {@link EntityType} whose `parent` is `this`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed or if a circular extension chain is detected.
      */
    extend<TExtra extends Record<string, EntityTypeDescriptorBase>>(
        uei: string,
        options: {
            readonly type?: EntityTypeDescriptorBase
            readonly attributes: TExtra
        },
    ): EntityType<
        _ntt_type<
            _struct<{ readonly [K in keyof TExtra]: _schema_of<TExtra[K]> & _ntt_type_marker }>,
            TSchema & _ntt_type_marker
        >
    >

    /**
      * Define a new {@link EntityType} extending this entity type.
      *
      * Type Parameters
      * ---------------
      * @template TSubSchema -
      *     ETS schema of the derived subtype; defaults to `TSchema`.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for the derived entity type.
      * @param {Omit<EntityTypeOptions<TSubSchema>, 'extends' | 'universe'>} [options] -
      *     Optional metatype (`type`) and additional attribute descriptors
      *     (`attributes`).
      *
      * Returns
      * -------
      * @returns {EntityType<TSubSchema>}
      *     New {@link EntityType} whose `parent` is `this`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed or if a circular extension chain is detected.
      */
    extend<TSubSchema extends _schema = TSchema>(
        uei: string,
        options?: Omit<EntityTypeOptions<TSubSchema>, 'extends' | 'universe'>,
    ): EntityType<TSubSchema>

    extend<TSubSchema extends _schema = TSchema>(
        uei: string,
        options?: {
            readonly type?: EntityTypeDescriptorBase
            readonly attributes?: Record<string, EntityTypeDescriptorBase>
        },
    ): EntityType<TSubSchema> {
        const store: UniverseStore | undefined = entityStoreMap.get(this)
        if (store === undefined) {
            throw new EtsError(`EntityType "${formatUei(this.uei)}" is not bound to any universe`)
        }
        return new EntityType<TSubSchema>(uei, {
            universe: store.proxy,
            type: options?.type ?? store.nttType,
            extends: this as unknown as _infer_parent<TSubSchema>,
            attributes: options?.attributes as _infer_attribute_definitions<TSubSchema> | undefined,
        })
    }
}


/**
  * ============================================================================
  * Multiverse, Universe Registry & Built-In ETS Ontology
  * ============================================================================
  */

/**
  * Dynamic universe node mapping segment or entity identifiers to registered
  * entities or nested universe nodes.
  */
export interface UniverseNode {
    readonly [segment: string]: EntityDescriptorBase | UniverseNode | undefined
}

/**
  * Built-in `ets://attrib` branch contract exposing primitive and composite
  * attribute types.
  */
interface EtsAttribUniverse {
    readonly str: EntityType<_str> & {
        <const T extends string = string>(
            value?: T,
            uei?: string,
        ): EntityType<_str<T>>
        (
            pattern: RegExp,
            uei?: string,
        ): EntityType<_str>
    }
    readonly num: EntityType<_num> & {
        <const T extends number = number>(
            value?: T,
            uei?: string,
        ): EntityType<_num<T>>
        (
            range: readonly [number, number],
            uei?: string,
        ): EntityType<_num>
    }
    readonly bool: EntityType<_bool> & (
        <const T extends boolean = boolean>(
            value?: T,
            uei?: string,
        ) => EntityType<_bool<T>>
    )
    readonly tuple: EntityType<_tuple> & (
        <const T extends readonly EntityTypeDescriptorBase[]>(
            ...elements: T
        ) => EntityType<
            _tuple<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
        >
    )
    readonly list: EntityType<_list> & (
        <T extends EntityTypeDescriptorBase>(
            element: T,
        ) => EntityType<_list<_schema_of<T> & _ntt_type_marker>>
    )
    readonly struct: EntityType<_struct> & (
        <T extends Record<string, EntityTypeDescriptorBase>>(
            attributes: T,
            uei?: string,
        ) => EntityType<
            _struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
        >
    )
    readonly [segment: string]: EntityDescriptorBase | UniverseNode | undefined
}

/**
  * Built-in `ets` root branch contract exposing core ETS entities and
  * entity types.
  */
interface EtsBuiltinUniverse {
    readonly dogmatic: EntityType<_dogmatic>
    readonly ntt: EntityInstance<_dogmatic>
    readonly 'ntt-type': EntityType<_ntt_type>
    readonly attrib: EtsAttribUniverse
    readonly predicate: EntityType<_struct>
    readonly uei: EntityType<_uei>
    readonly [segment: string]: EntityDescriptorBase | UniverseNode | undefined
}

/**
  * Base ETS multiverse registry contract providing typed access to the built-in
  * `ets` namespace, dynamic user-defined namespaces, UEI collision-safe lookup
  * and registration, and isolated branching via {@link Multiverse.branch}.
  */
export type Multiverse = {
    readonly ets: EtsBuiltinUniverse
    has(uei: string): boolean
    resolve(uei: string): EntityDescriptorBase | undefined
    register<TEntity extends EntityDescriptorBase>(entity: TEntity): TEntity
    branch(): Universe
} & {
    readonly [namespace: string]: UniverseNode | undefined
}

/**
  * Branched ETS universe contract, itself a subtype of {@link Multiverse}.
  */
export type Universe = Multiverse & {
    readonly _ets_universe?: true
}

/**
  * Internal entry stored at a branch or leaf inside a {@link UniverseStore}.
  */
type UniverseEntry = EntityDescriptorBase | UniverseBranch

/**
  * Internal mutable branch node in a {@link UniverseStore} mapping path
  * segments to child branches or registered entities.
  */
interface UniverseBranch {
    [segment: string]: UniverseEntry | undefined
}

/**
  * Internal store backing each {@link Multiverse} and {@link Universe} instance.
  */
interface UniverseStore {
    readonly proxy: Universe
    readonly dogmaticType: EntityType<_dogmatic>
    readonly nttType: EntityTypeDescriptorBase
    readonly byUei: Map<string, EntityDescriptorBase>
    nextInstanceId: number
    nextId(): number
    register<TEntity extends EntityDescriptorBase>(
        entity: TEntity,
        replaceExisting?: boolean,
    ): TEntity
    has(uei: string): boolean
    resolve(uei: string): EntityDescriptorBase | undefined
    branch(): Universe
}

/**
  * Maps every registered {@link EntityDescriptorBase} to its owning {@link UniverseStore}.
  */
const entityStoreMap: WeakMap<EntityDescriptorBase, UniverseStore> =
    new WeakMap<EntityDescriptorBase, UniverseStore>()

/**
  * Maps every {@link Multiverse} / {@link Universe} proxy to its backing {@link UniverseStore}.
  */
const multiverseStoreMap: WeakMap<object, UniverseStore> =
    new WeakMap<object, UniverseStore>()

/**
  * Check whether a runtime value is an {@link EntityInstance} descriptor.
  *
  * Parameters
  * ----------
  * @param {unknown} value -
  *     Candidate value to inspect.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `value` is an {@link EntityInstance}.
  */
function isEntityDescriptor(value: unknown): value is EntityDescriptorBase {
    return value instanceof EntityInstance
}

/**
  * Wrap an {@link EntityType} singleton in a callable {@link Proxy} while
  * preserving `Function.prototype` methods (`.call`, `.apply`, `.bind`) and
  * `EntityType.prototype` membership (`instanceof EntityType`).
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Base ETS schema of the entity type.
  * @template TFactory -
  *     Call signature used to specialize the entity type.
  *
  * Parameters
  * ----------
  * @param {UniverseStore} store -
  *     Owning universe store.
  * @param {EntityType<TSchema>} base -
  *     Underlying {@link EntityType} instance.
  * @param {TFactory} factory -
  *     Specialization function invoked when the type is called directly.
  *
  * Returns
  * -------
  * @returns {EntityType<TSchema> & TFactory}
  *     Callable {@link EntityType} proxy.
  */
function createParametricType<
    TSchema extends _schema,
    TFactory extends (...args: never[]) => EntityTypeDescriptorBase,
>(
    store: UniverseStore,
    base: EntityType<TSchema>,
    factory: TFactory,
): EntityType<TSchema> & TFactory {
    const fn: EntityType<TSchema> & TFactory = ((): void => { }) as unknown as EntityType<TSchema> & TFactory

    const callable: EntityType<TSchema> & TFactory = new Proxy(fn, {
        apply(
            _target: EntityType<TSchema> & TFactory,
            _thisArg: unknown,
            args: Parameters<TFactory>,
        ): ReturnType<TFactory> {
            return factory(...args) as ReturnType<TFactory>
        },
        get(
            target: EntityType<TSchema> & TFactory,
            prop: string | symbol,
            receiver: unknown,
        ): unknown {
            if (prop in base) {
                const value: unknown = Reflect.get(base, prop, base)
                if (typeof value === 'function') {
                    return value.bind(receiver)
                }
                return value
            }
            return Reflect.get(target, prop, target)
        },
        has(_target: EntityType<TSchema> & TFactory, prop: string | symbol): boolean {
            return prop in base || prop in fn
        },
        getPrototypeOf(): object {
            return EntityType.prototype
        },
    })

    return store.register(callable, true)
}

/**
  * Resolve a cached specialized {@link EntityType} by UEI or create and
  * register a new subtype of `baseType`.
  *
  * Type Parameters
  * ---------------
  * @template TSpecialized -
  *     Specialized {@link EntityType} type returned.
  *
  * Parameters
  * ----------
  * @param {UniverseStore} store -
  *     Owning universe store.
  * @param {EntityType<_schema>} baseType -
  *     Base parametric {@link EntityType} to extend on cache miss.
  * @param {string} targetUei -
  *     Canonical or custom UEI for the specialized type.
  * @param {boolean} useCache -
  *     Whether to return an existing specialized type at `targetUei`.
  * @param {Record<string, EntityTypeDescriptorBase>} [attributes] -
  *     Optional attribute definitions for specialized struct types.
  *
  * Returns
  * -------
  * @returns {TSpecialized}
  *     Cached or newly created specialized {@link EntityType}.
  */
function resolveOrExtendSpecialized<TSpecialized extends EntityTypeDescriptorBase>(
    store: UniverseStore,
    baseType: EntityTypeDescriptorBase & {
        extend(
            uei: string,
            options?: { readonly attributes?: Record<string, EntityTypeDescriptorBase> },
        ): EntityTypeDescriptorBase
    },
    targetUei: string,
    useCache: boolean,
    attributes?: Record<string, EntityTypeDescriptorBase>,
): TSpecialized {
    const canonicalBase: EntityTypeDescriptorBase & {
        extend(
            uei: string,
            options?: { readonly attributes?: Record<string, EntityTypeDescriptorBase> },
        ): EntityTypeDescriptorBase
    } = (store.resolve(formatUei(baseType.uei)) as typeof baseType | undefined) ?? baseType
    if (useCache) {
        const existing: EntityDescriptorBase | undefined = store.resolve(targetUei)
        if (existing !== undefined) {
            if (!(existing instanceof EntityType) || !existing.extends(canonicalBase)) {
                throw new EtsError(
                    `Specialized UEI "${targetUei}" is occupied by an incompatible entity`,
                )
            }
            return existing as unknown as TSpecialized
        }
    }
    return canonicalBase.extend(targetUei, attributes !== undefined ? { attributes } : undefined) as unknown as TSpecialized
}

/**
  * Build a primitive parametric factory (`str`, `num`, or `bool`) bound to `store`.
  *
  * Type Parameters
  * ---------------
  * @template TValue -
  *     Primitive literal or base type (`string`, `number`, or `boolean`).
  * @template TBaseSchema -
  *     Base ETS schema (`_str`, `_num`, or `_bool`).
  *
  * Parameters
  * ----------
  * @param {UniverseStore} store -
  *     Owning universe store.
  * @param {EntityType<TBaseSchema>} base -
  *     Base primitive {@link EntityType}.
  * @param {string} kind -
  *     Short kind label (`'str'`, `'num'`, or `'bool'`).
  * @param {string} expectedTypeof -
  *     Expected `typeof` string for runtime value validation.
  *
  * Returns
  * -------
  * @returns {EntityType<TBaseSchema> & (<const T extends TValue = TValue>(value?: T, uei?: string) => EntityType<_ntt_type<T, _ntt_type>>)}
  *     Callable primitive parametric {@link EntityType}.
  */
function createPrimitiveParametric<
    TValue extends string | number | boolean,
    TBaseSchema extends _schema,
>(
    store: UniverseStore,
    base: EntityType<TBaseSchema>,
    kind: 'str' | 'num' | 'bool',
    expectedTypeof: 'string' | 'number' | 'boolean',
): EntityType<TBaseSchema> & (
    <const T extends TValue = TValue>(
        value?: T,
        uei?: string,
    ) => EntityType<_ntt_type<T, _ntt_type>>
) {
    return createParametricType(
        store,
        base,
        <const T extends TValue = TValue>(
            value?: T,
            uei?: string,
        ): EntityType<_ntt_type<T, _ntt_type>> => {
            if (uei !== undefined && typeof uei !== 'string') {
                throw new EtsError(`Invalid ${kind} specialization UEI: expected string`)
            }
            const canonicalBase: EntityType<TBaseSchema> =
                (store.resolve(formatUei(base.uei)) as EntityType<TBaseSchema> | undefined) ?? base
            if (value === undefined) {
                const targetUei: string = uei ?? `ets://attrib/specialized/${kind}/default`
                return resolveOrExtendSpecialized<EntityType<_ntt_type<T, _ntt_type>>>(
                    store,
                    canonicalBase as unknown as EntityType<_schema>,
                    targetUei,
                    uei === undefined,
                )
            }
            if (kind === 'str' && value instanceof RegExp) {
                return canonicalBase.where(
                    { kind: 'regex', pattern: value.source, flags: value.flags },
                    uei,
                ) as unknown as EntityType<_ntt_type<T, _ntt_type>>
            }
            if (kind === 'num' && Array.isArray(value)) {
                if (value.length !== 2 || typeof value[0] !== 'number' || typeof value[1] !== 'number') {
                    throw new EtsError('Invalid num range specialization: expected [min, max] number tuple')
                }
                return canonicalBase.where(
                    { kind: 'range', min: value[0], max: value[1] },
                    uei,
                ) as unknown as EntityType<_ntt_type<T, _ntt_type>>
            }
            if (typeof value !== expectedTypeof) {
                throw new EtsError(
                    `Invalid ${kind} specialization value: expected ${expectedTypeof}, got ${typeof value}`,
                )
            }
            return canonicalBase.where(
                { kind: 'eq', value },
                uei,
            ) as unknown as EntityType<_ntt_type<T, _ntt_type>>
        },
    )
}

/**
  * Create a new isolated {@link UniverseStore} initialized with the built-in
  * `ets://` ontology, optionally cloning all registered entities from `source`.
  *
  * Parameters
  * ----------
  * @param {UniverseStore} [source] -
  *     Optional parent store whose entities and types are cloned into the new store.
  *
  * Returns
  * -------
  * @returns {UniverseStore}
  *     Initialized {@link UniverseStore}.
  */
function createUniverseStore(source?: UniverseStore): UniverseStore {
    const byUei: Map<string, EntityDescriptorBase> = new Map<string, EntityDescriptorBase>()
    const root: Record<string, UniverseBranch> = Object.create(null) as Record<string, UniverseBranch>
    let nextInstanceId: number = 0

    const createNodeProxy = (
        target: UniverseBranch,
        pathPrefix: string,
    ): UniverseNode => {
        return new Proxy(target, {
            get(
                obj: UniverseBranch,
                prop: string | symbol,
            ): EntityDescriptorBase | UniverseNode | undefined {
                if (typeof prop === 'symbol') {
                    return undefined
                }
                const existing: UniverseEntry | undefined = obj[prop]
                if (existing === undefined) {
                    return undefined
                }
                if (isEntityDescriptor(existing)) {
                    return existing
                }
                return createNodeProxy(existing, `${pathPrefix}/${prop}`)
            },
            set(_obj: UniverseBranch, prop: string | symbol, value: unknown): boolean {
                if (typeof prop === 'symbol') {
                    throw new EtsError('Universe keys must be strings')
                }
                if (!isEntityDescriptor(value)) {
                    throw new EtsError(
                        `Cannot assign non-entity value at "${pathPrefix}/${prop}"`,
                    )
                }
                const expectedPath: string = `${pathPrefix}/${prop}`
                const canonical: string = formatUei(value.uei)
                if (expectedPath !== canonical) {
                    throw new EtsError(
                        `Cannot assign entity "${canonical}" at mismatched path "${expectedPath}"`,
                    )
                }
                register(value)
                return true
            },
        }) as UniverseNode
    }

    const register = <TEntity extends EntityDescriptorBase>(
        entity: TEntity,
        replaceExisting: boolean = false,
    ): TEntity => {
        if (!isEntityDescriptor(entity)) {
            throw new EtsError('Cannot register non-entity value in universe')
        }
        const existingOwner: UniverseStore | undefined = entityStoreMap.get(entity)
        if (existingOwner !== undefined && existingOwner !== store) {
            throw new EtsError(
                `Cross-universe registration of "${formatUei(entity.uei)}" is not allowed`,
            )
        }

        const canonical: string = formatUei(entity.uei)
        if (!replaceExisting && byUei.has(canonical)) {
            throw new EtsError(`UEI collision: "${canonical}" is already registered`)
        }

        let current: UniverseBranch = root[entity.uei.namespace] ?? (
            root[entity.uei.namespace] = Object.create(null) as UniverseBranch
        )

        for (const segment of entity.uei.segments) {
            const next: UniverseEntry | undefined = current[segment]
            if (isEntityDescriptor(next)) {
                throw new EtsError(
                    `UEI collision: segment "${segment}" in "${canonical}" conflicts with existing entity "${formatUei(next.uei)}"`,
                )
            }
            if (next === undefined) {
                const branchNode: UniverseBranch = Object.create(null) as UniverseBranch
                current[segment] = branchNode
                current = branchNode
            } else {
                current = next
            }
        }

        const existingLeaf: UniverseEntry | undefined = current[entity.uei.identifier]
        if (!replaceExisting && existingLeaf !== undefined) {
            if (isEntityDescriptor(existingLeaf)) {
                throw new EtsError(`UEI collision: "${canonical}" is already registered`)
            }
            throw new EtsError(
                `UEI collision: identifier "${entity.uei.identifier}" in "${canonical}" conflicts with existing sub-branch`,
            )
        }

        current[entity.uei.identifier] = entity
        byUei.set(canonical, entity)
        entityStoreMap.set(entity, store)
        return entity
    }

    const has = (uei: string): boolean => {
        if (typeof uei !== 'string') {
            return false
        }
        return byUei.has(uei)
    }

    const resolve = (uei: string): EntityDescriptorBase | undefined => {
        if (typeof uei !== 'string') {
            return undefined
        }
        return byUei.get(uei)
    }

    const branch = (): Universe => createUniverseStore(store).proxy

    const proxy: Universe = new Proxy(
        {
            has,
            resolve,
            register,
            branch,
        },
        {
            get(
                methods: {
                    readonly has: (uei: string) => boolean
                    readonly resolve: (uei: string) => EntityDescriptorBase | undefined
                    readonly register: <TEntity extends EntityDescriptorBase>(entity: TEntity) => TEntity
                    readonly branch: () => Universe
                },
                prop: string | symbol,
            ): UniverseNode | typeof methods[keyof typeof methods] | undefined {
                if (typeof prop === 'symbol') {
                    return undefined
                }
                if (prop === 'has' || prop === 'resolve' || prop === 'register' || prop === 'branch') {
                    return methods[prop]
                }
                const ns: UniverseBranch | undefined = root[prop]
                if (ns === undefined) {
                    return undefined
                }
                return createNodeProxy(ns, `${prop}:/`)
            },
            set(_target: object, prop: string | symbol): boolean {
                throw new EtsError(
                    `Cannot overwrite root namespace "${String(prop)}" directly; register entities via UEI or assign to a child path`,
                )
            },
        },
    ) as unknown as Universe

    // Bootstrap self-referential dogmatic root entity type
    const dogmaticRaw: {
        uei: _infer<_uei>
        type: EntityTypeDescriptorBase
        parent: undefined
        attributes: Record<never, never>
        predicates: Record<string, EntityTypeDescriptorBase>
    } = Object.create(EntityType.prototype) as {
        uei: _infer<_uei>
        type: EntityTypeDescriptorBase
        parent: undefined
        attributes: Record<never, never>
        predicates: Record<string, EntityTypeDescriptorBase>
    }
    dogmaticRaw.uei = parseUei('ets://dogmatic')
    dogmaticRaw.type = dogmaticRaw as unknown as EntityTypeDescriptorBase
    dogmaticRaw.parent = undefined
    dogmaticRaw.attributes = Object.freeze({}) as Record<never, never>
    dogmaticRaw.predicates = Object.freeze({})
    const dogmaticType: EntityType<_dogmatic> = dogmaticRaw as unknown as EntityType<_dogmatic>

    let nttTypeRef: EntityType<_ntt_type> | undefined

    const store: UniverseStore = {
        proxy,
        dogmaticType,
        get nttType(): EntityTypeDescriptorBase {
            return nttTypeRef ?? dogmaticType
        },
        byUei,
        nextInstanceId: 0,
        nextId(): number {
            nextInstanceId += 1
            store.nextInstanceId = nextInstanceId
            return nextInstanceId
        },
        register,
        has,
        resolve,
        branch,
    }
    multiverseStoreMap.set(proxy, store)
    register(dogmaticType)

    dogmaticType.instance('ets://ntt')
    const nttType: EntityType<_ntt_type> = dogmaticType.extend<_ntt_type>('ets://ntt-type')
    nttTypeRef = nttType

    const strBase: EntityType<_str> = nttType.extend<_str>('ets://attrib/str')
    const numBase: EntityType<_num> = nttType.extend<_num>('ets://attrib/num')
    const boolBase: EntityType<_bool> = nttType.extend<_bool>('ets://attrib/bool')
    const tupleBase: EntityType<_tuple> = nttType.extend<_tuple>('ets://attrib/tuple')
    const listBase: EntityType<_list> = nttType.extend<_list>('ets://attrib/list')
    const structBase: EntityType<_struct> = nttType.extend<_struct>('ets://attrib/struct')

    const strType: EtsAttribUniverse['str'] = createPrimitiveParametric<string, _str>(
        store,
        strBase,
        'str',
        'string',
    ) as EtsAttribUniverse['str']
    const numType: EtsAttribUniverse['num'] = createPrimitiveParametric<number, _num>(
        store,
        numBase,
        'num',
        'number',
    ) as EtsAttribUniverse['num']
    const boolType: EtsAttribUniverse['bool'] = createPrimitiveParametric<boolean, _bool>(
        store,
        boolBase,
        'bool',
        'boolean',
    )

    const tupleType: EtsAttribUniverse['tuple'] = createParametricType(
        store,
        tupleBase,
        <const T extends readonly EntityTypeDescriptorBase[]>(...elements: T) => {
            for (let i = 0; i < elements.length; i += 1) {
                assertValidEntityTypeArg(elements[i], store, `tuple element at index ${i}`)
            }
            const suffix: string = elements
                .map((el: EntityTypeDescriptorBase): string => {
                    return encodeURIComponent(formatUei(el.uei))
                })
                .join(',')
            const targetUei: string = `ets://attrib/specialized/tuple/${suffix.length > 0 ? suffix : 'empty'}`
            const specialized = resolveOrExtendSpecialized<
                EntityType<_tuple<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>>
            >(store, tupleBase as unknown as EntityType<_schema>, targetUei, true)
            attachSchemaConstraint(specialized, {
                kind: 'tuple',
                elements: [...elements],
            })
            return specialized
        },
    )

    const listType: EtsAttribUniverse['list'] = createParametricType(
        store,
        listBase,
        <T extends EntityTypeDescriptorBase>(element: T) => {
            assertValidEntityTypeArg(element, store, 'list element type')
            const targetUei: string =
                `ets://attrib/specialized/list/${encodeURIComponent(formatUei(element.uei))}`
            const specialized = resolveOrExtendSpecialized<
                EntityType<_list<_schema_of<T> & _ntt_type_marker>>
            >(store, listBase as unknown as EntityType<_schema>, targetUei, true)
            attachSchemaConstraint(specialized, {
                kind: 'list',
                element,
            })
            return specialized
        },
    )

    const structType: EtsAttribUniverse['struct'] = createParametricType(
        store,
        structBase,
        <T extends Record<string, EntityTypeDescriptorBase>>(
            attributes: T,
            uei?: string,
        ) => {
            if (!isPlainRecord(attributes)) {
                throw new EtsError('Invalid struct attributes: expected a non-null record')
            }
            const entries: [string, EntityTypeDescriptorBase][] = Object.entries(attributes)
            for (const [key, desc] of entries) {
                assertValidEntityTypeArg(desc, store, `struct attribute "${key}"`)
            }
            const autoSuffix: string = entries
                .map(([key, desc]: [string, EntityTypeDescriptorBase]): string => {
                    return `${encodeURIComponent(key)}:${encodeURIComponent(formatUei(desc.uei))}`
                })
                .join(',')
            const targetUei: string = uei ?? `ets://attrib/specialized/struct/${autoSuffix.length > 0 ? autoSuffix : 'empty'}`
            return resolveOrExtendSpecialized<
                EntityType<_struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>>
            >(
                store,
                structBase as unknown as EntityType<_schema>,
                targetUei,
                uei === undefined,
                attributes,
            )
        },
    )

    // Bootstrap ets://predicate ontology and attach per-type predicates
    const predicateBase: EntityType<_struct> = structBase.extend<_struct>('ets://predicate/base')
    const makeKindLiteral = (kindName: string): EntityType<_str> => {
        const pred: Record<string, unknown> = { kind: 'eq', value: kindName }
        const litUei: string = `ets://attrib/where/${encodeURIComponent('ets://attrib/str')}:${encodeURIComponent(JSON.stringify(pred))}`
        const litType: EntityType<_str> = strBase.extend<_str>(litUei)
        attachSchemaPredicate(litType, pred)
        return litType
    }

    const eqPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/eq', {
        attributes: {
            kind: makeKindLiteral('eq'),
            value: dogmaticType,
        },
    })
    const inPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/in', {
        attributes: {
            kind: makeKindLiteral('in'),
            values: listType(dogmaticType),
        },
    })
    const andPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/and', {
        attributes: {
            kind: makeKindLiteral('and'),
            predicates: listType(dogmaticType),
        },
    })
    const orPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/or', {
        attributes: {
            kind: makeKindLiteral('or'),
            predicates: listType(dogmaticType),
        },
    })
    const notPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/not', {
        attributes: {
            kind: makeKindLiteral('not'),
            predicate: dogmaticType,
        },
    })
    const regexPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/regex', {
        attributes: {
            kind: makeKindLiteral('regex'),
            pattern: strType,
            flags: strType,
        },
    })
    const lengthPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/length', {
        attributes: {
            kind: makeKindLiteral('length'),
            min: numType,
            max: numType,
        },
    })
    const rangePredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/range', {
        attributes: {
            kind: makeKindLiteral('range'),
            min: numType,
            max: numType,
        },
    })
    const minPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/min', {
        attributes: {
            kind: makeKindLiteral('min'),
            value: numType,
        },
    })
    const maxPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/max', {
        attributes: {
            kind: makeKindLiteral('max'),
            value: numType,
        },
    })
    const intPredType: EntityTypeDescriptorBase = predicateBase.extend('ets://predicate/int', {
        attributes: {
            kind: makeKindLiteral('int'),
        },
    })

    const universalPredicates: Record<string, EntityTypeDescriptorBase> = Object.freeze({
        eq: eqPredType,
        in: inPredType,
        and: andPredType,
        or: orPredType,
        not: notPredType,
    })
    const assignPredicates = (
        target: EntityTypeDescriptorBase,
        extra?: Record<string, EntityTypeDescriptorBase>,
    ): void => {
        Object.defineProperty(target, 'predicates', {
            value: Object.freeze({ ...universalPredicates, ...extra }),
            enumerable: true,
            configurable: true,
            writable: false,
        })
    }

    assignPredicates(nttType)
    assignPredicates(strBase, { regex: regexPredType, length: lengthPredType })
    assignPredicates(numBase, { range: rangePredType, min: minPredType, max: maxPredType, int: intPredType })
    assignPredicates(boolBase)
    assignPredicates(tupleBase, { length: lengthPredType })
    assignPredicates(listBase, { length: lengthPredType })
    assignPredicates(structBase)
    assignPredicates(predicateBase)
    for (const p of Object.values({
        eqPredType,
        inPredType,
        andPredType,
        orPredType,
        notPredType,
        regexPredType,
        lengthPredType,
        rangePredType,
        minPredType,
        maxPredType,
        intPredType,
    })) {
        assignPredicates(p)
    }

    structType.extend<_uei>(
        'ets://uei',
        {
            attributes: {
                namespace: strType,
                segments: listType(strType),
                identifier: strType,
            },
        },
    )

    if (source !== undefined) {
        const cloneMap: Map<EntityDescriptorBase, EntityDescriptorBase> =
            new Map<EntityDescriptorBase, EntityDescriptorBase>()
        for (const [canonicalUei, dstEntity] of byUei) {
            const srcEntity: EntityDescriptorBase | undefined = source.byUei.get(canonicalUei)
            if (srcEntity !== undefined) {
                cloneMap.set(srcEntity, dstEntity)
            }
        }

        for (const [canonicalUei, parentEntity] of source.byUei) {
            if (cloneMap.has(parentEntity)) {
                continue
            }
            const clonedType: EntityTypeDescriptorBase =
                (cloneMap.get(parentEntity.type) as EntityTypeDescriptorBase | undefined)
                ?? dogmaticType

            if (parentEntity instanceof EntityType) {
                const clonedParent: EntityTypeDescriptorBase | undefined =
                    parentEntity.parent !== undefined
                        ? (cloneMap.get(parentEntity.parent) as EntityTypeDescriptorBase | undefined)
                        : undefined
                const remappedAttributes: Record<string, EntityTypeDescriptorBase> = {}
                for (const [attrKey, attrDesc] of Object.entries(parentEntity.attributes)) {
                    remappedAttributes[attrKey] =
                        (cloneMap.get(attrDesc) as EntityTypeDescriptorBase | undefined) ?? attrDesc
                }
                const remappedPredicates: Record<string, EntityTypeDescriptorBase> = {}
                for (const [predKey, predDesc] of Object.entries(parentEntity.predicates)) {
                    remappedPredicates[predKey] =
                        (cloneMap.get(predDesc) as EntityTypeDescriptorBase | undefined) ?? predDesc
                }
                const clonedEntityType: EntityType = new EntityType(canonicalUei, {
                    universe: proxy,
                    type: clonedType,
                    extends: clonedParent,
                    attributes: remappedAttributes,
                    predicates: remappedPredicates,
                })
                const parentConstraint: SchemaConstraint | undefined =
                    (parentEntity as ConstrainedEntityType)[SCHEMA_CONSTRAINT]
                if (parentConstraint !== undefined) {
                    if (parentConstraint.kind === 'tuple') {
                        attachSchemaConstraint(clonedEntityType, {
                            kind: 'tuple',
                            elements: parentConstraint.elements.map((el: EntityTypeDescriptorBase): EntityTypeDescriptorBase => {
                                return (cloneMap.get(el) as EntityTypeDescriptorBase | undefined) ?? el
                            }),
                        })
                    } else {
                        attachSchemaConstraint(clonedEntityType, {
                            kind: 'list',
                            element: (cloneMap.get(parentConstraint.element) as EntityTypeDescriptorBase | undefined) ?? parentConstraint.element,
                        })
                    }
                }
                const parentPredicate: Record<string, unknown> | undefined =
                    (parentEntity as ConstrainedEntityType)[SCHEMA_PREDICATE]
                if (parentPredicate !== undefined) {
                    attachSchemaPredicate(clonedEntityType, parentPredicate)
                }
                cloneMap.set(parentEntity, clonedEntityType)
            } else if (parentEntity instanceof EntityInstance) {
                const clonedInstance: EntityInstance = new EntityInstance(canonicalUei, {
                    universe: proxy,
                    type: clonedType,
                    attributes: parentEntity.attributes,
                })
                cloneMap.set(parentEntity, clonedInstance)
            }
        }

        nextInstanceId = source.nextInstanceId
        store.nextInstanceId = source.nextInstanceId
    }

    return store
}

/**
  * Root ETS multiverse containing the built-in `ets` ontology.
  *
  * Every application should start by branching an isolated {@link Universe}:
  * `const universe = multiverse.branch()`.
  */
export const multiverse: Multiverse = createUniverseStore().proxy
