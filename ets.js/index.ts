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
  * - everything is an entity
  * - an entity may have attributes
  * - each attribute is an entity
  * - each entity is an instance of an entity type
  * - each entity type is also an entity
  * - an entity type may extend another entity type
  * - each entity is identifiable via a Unique Entity Identifier (UEI)
  * - the dogmatic entity type is an instance of itself, extends nothing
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
export interface _dogmatic_marker {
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
export interface _ntt_type_marker<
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
export type _equal<A, B> =
    (<T>() => T extends A ? 1 : 2) extends (<T>() => T extends B ? 1 : 2)
    ? true
    : false

/**
  * Infer the inner value/payload type `T` from an ETS schema.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Source ETS schema.
  */
export type _infer_type<TSchema extends _schema> =
    TSchema extends _ntt_type_marker<infer TType, infer _TExtends>
    ? TType
    : never

/**
  * Infer the extended parent schema `TExtends` from an ETS schema.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Source ETS schema.
  */
export type _infer_extends<TSchema extends _schema> = (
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
export type _infer_parent<TSchema extends _schema> = (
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
export type _infer_attribute_definitions<TSchema extends _schema> = (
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
            _equal<TCurrent, TTarget> extends true
            ? true
            : (
                TCurrent extends TTarget
                ? true
                : _extends_chain<_infer_extends<TCurrent>, TTarget>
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
export type _is_extending<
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
export type _is_instanceof<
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

    const namespace: string = raw.slice(0, schemeIndex)
    const rest: string = raw.slice(schemeIndex + 3)

    if (rest.length === 0) {
        throw new EtsError(`Invalid UEI "${raw}": missing identifier after "://"`)
    }

    const splits: string[] = rest.split('/')
    if (splits.some((subsegment: string): boolean => subsegment.length === 0)) {
        throw new EtsError(`Invalid UEI "${raw}": empty path segment`)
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
  *     If `namespace`, `identifier`, or any segment is empty.
  */
export function formatUei(uei: _infer<_uei>): string {
    if (uei.namespace.length === 0) {
        throw new EtsError('Invalid UEI object: empty namespace')
    }
    if (uei.identifier.length === 0) {
        throw new EtsError('Invalid UEI object: empty identifier')
    }
    if (uei.segments.some((segment) => segment.length === 0)) {
        throw new EtsError('Invalid UEI object: empty path segment')
    }

    if (uei.segments.length > 0) {
        return `${uei.namespace}://${uei.segments.join('/')}/${uei.identifier}`
    }
    return `${uei.namespace}://${uei.identifier}`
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
  */
export function ueiEquals(a: _infer<_uei>, b: _infer<_uei>): boolean {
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
}

/**
  * Non-generic base contract for any ETS entity type, providing a
  * variance-safe supertype across all specialized {@link EntityTypeDescriptor}s.
  */
export interface EntityTypeDescriptorBase extends EntityDescriptorBase {
    readonly parent: EntityTypeDescriptorBase | undefined
    readonly attributes: Record<string, EntityTypeDescriptorBase>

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
}

/**
  * Configuration options for constructing an {@link Entity}.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing the entity.
  * @template TAttributes -
  *     Runtime attribute payload type for the entity.
  */
export interface EntityOptions<
    TSchema extends _schema = _schema,
    TAttributes = _infer<TSchema>,
> {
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
    readonly type?: EntityTypeDescriptorBase
    readonly extends?: _infer_parent<TSchema>
    readonly attributes?: _infer_attribute_definitions<TSchema>
}

/**
  * Runtime representation of an ETS entity.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity.
  * @template TAttributes -
  *     Runtime attribute payload type stored on this entity.
  */
export class Entity<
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
      * Create a new {@link Entity}.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for this entity.
      * @param {EntityOptions<TSchema, TAttributes>} [options] -
      *     Optional entity type and attribute values.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed.
      */
    constructor(
        uei: string,
        options?: EntityOptions<TSchema, TAttributes>,
    ) {
        this.uei = parseUei(uei)
        this.type = options?.type ?? dogmaticType
        this.attributes = options?.attributes
        universeStore.register(this)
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
      */
    instanceof<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_instanceof<TSchema, _schema_of<TTarget>> {
        if (this.type === target) {
            return true as _is_instanceof<TSchema, _schema_of<TTarget>>
        }
        return this.type.extends(target) as _is_instanceof<TSchema, _schema_of<TTarget>>
    }

    /**
      * Create a new {@link Entity} of the same entity type as this entity,
      * optionally overriding its attributes.
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for the new entity instance.
      * @param {TAttributes} [attributes] -
      *     Optional attribute payload; defaults to this entity's `attributes`.
      *
      * Returns
      * -------
      * @returns {Entity<TSchema, TAttributes>}
      *     New {@link Entity} instance whose `type` matches `this.type`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed.
      */
    create(
        uei: string,
        attributes?: TAttributes,
    ): Entity<TSchema, TAttributes> {
        return new Entity<TSchema, TAttributes>(uei, {
            type: this.type,
            attributes: attributes ?? this.attributes,
        })
    }
}

/**
  * Runtime representation of an ETS entity type.
  *
  * Every entity type is itself an entity (extending {@link Entity}) and may
  * extend a parent entity type while inheriting and declaring attribute
  * type definitions.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     ETS schema describing this entity type.
  */
export class EntityType<
    TSchema extends _schema = _schema,
> extends Entity<TSchema, _infer_attribute_definitions<TSchema>> implements EntityTypeDescriptor<TSchema> {
    readonly parent: _infer_parent<TSchema>
    declare readonly attributes: _infer_attribute_definitions<TSchema>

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
      * @param {EntityTypeOptions<TSchema>} [options] -
      *     Optional metatype (`type`), parent type (`extends`), and attribute
      *     descriptors (`attributes`).
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed or if a circular extension chain is detected.
      */
    constructor(
        uei: string,
        options?: EntityTypeOptions<TSchema>,
    ) {
        super(uei, {
            type: options?.type ?? nttType,
        })

        const parent: _infer_parent<TSchema> =
            (options?.extends ?? undefined) as _infer_parent<TSchema>
        if (parent !== undefined) {
            EntityType._assertNoCycle(this, parent)
        }
        this.parent = parent

        let inherited: Record<string, EntityTypeDescriptorBase> = {}
        if (parent !== undefined) {
            inherited = parent.attributes
        }
        const own: Record<string, EntityTypeDescriptorBase> =
            options?.attributes ?? {}

        this.attributes = Object.freeze({
            ...inherited,
            ...own,
        }) as _infer_attribute_definitions<TSchema>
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
      *
      * See Also
      * --------
      * {@link EntityType}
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
      */
    extends<TTarget extends EntityTypeDescriptorBase>(
        target: TTarget,
    ): _is_extending<TSchema, _schema_of<TTarget>> {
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
      * Instantiate an {@link Entity} of this entity type.
      *
      * Parameters
      * ----------
      * @param {string} [uei] -
      *     Unique Entity Identifier string for the new entity instance; defaults
      *     to the canonical UEI of this entity type.
      * @param {_infer<TSchema>} [attributes] -
      *     Optional attribute payload conforming to this entity type's schema.
      *
      * Returns
      * -------
      * @returns {Entity<TSchema>}
      *     New {@link Entity} instance whose `type` is `this`.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed.
      */
    instance(
        uei?: string,
        attributes?: _infer<TSchema>,
    ): Entity<TSchema> {
        let targetUei: string | undefined = uei
        if (targetUei === undefined) {
            nextInstanceId += 1
            const typePath: string = this.uei.segments.length > 0
                ? `${this.uei.segments.join('/')}/${this.uei.identifier}`
                : this.uei.identifier
            targetUei = `${this.uei.namespace}://_instances/${typePath}/instance-${nextInstanceId}`
        }
        return new Entity<TSchema>(targetUei, {
            type: this,
            attributes,
        })
    }

    /**
      * Create a new {@link EntityType} whose metatype (`type`) is `this`
      * (or `options.type` when specified).
      *
      * Parameters
      * ----------
      * @param {string} uei -
      *     Unique Entity Identifier string for the new entity type.
      * @param {_infer_attribute_definitions<TSchema>} [attributes] -
      *     Optional attribute descriptors declared on the new entity type.
      * @param {Omit<EntityTypeOptions<TSchema>, 'attributes'>} [options] -
      *     Optional metatype (`type`) and parent type (`extends`) overrides.
      *
      * Returns
      * -------
      * @returns {EntityType<TSchema>}
      *     New {@link EntityType} instance.
      *
      * Raises
      * ------
      * @throws {EtsError}
      *     If `uei` is malformed or if a circular extension chain is detected.
      */
    create(
        uei: string,
        attributes?: _infer_attribute_definitions<TSchema>,
        options?: Omit<EntityTypeOptions<TSchema>, 'attributes'>,
    ): EntityType<TSchema> {
        return new EntityType<TSchema>(uei, {
            type: options?.type ?? this,
            extends: options?.extends,
            attributes,
        })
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
      * Define a new {@link EntityType} extending this entity type by delegating
      * to `nttType.create`.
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
      * @param {Omit<EntityTypeOptions<TSubSchema>, 'extends'>} [options] -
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
        options?: Omit<EntityTypeOptions<TSubSchema>, 'extends'>,
    ): EntityType<TSubSchema>

    extend<TSubSchema extends _schema = TSchema>(
        uei: string,
        options?: {
            readonly type?: EntityTypeDescriptorBase
            readonly attributes?: Record<string, EntityTypeDescriptorBase>
        },
    ): EntityType<TSubSchema> {
        const creator: EntityType<_ntt_type> =
            (options?.type ?? nttType) as EntityType<_ntt_type>
        return creator.create(
            uei,
            options?.attributes as _infer_attribute_definitions<_ntt_type> | undefined,
            {
                type: creator,
                extends: this as _infer_parent<_ntt_type>,
            },
        ) as unknown as EntityType<TSubSchema>
    }
}


/**
  * ============================================================================
  * Universe Registry & Built-In ETS Ontology
  * ============================================================================
  */

/**
  * Monotonic counter used to generate unique instance UEIs when
  * {@link EntityType.instance} is called without an explicit UEI.
  */
let nextInstanceId: number = 0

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
export interface EtsAttribUniverse {
    readonly str: typeof strType
    readonly num: typeof numType
    readonly bool: typeof boolType
    readonly tuple: typeof tupleType
    readonly list: typeof listType
    readonly struct: typeof structType
    readonly [segment: string]: EntityDescriptorBase | UniverseNode | undefined
}

/**
  * Built-in `ets` root branch contract exposing core ETS entities and
  * entity types.
  */
export interface EtsBuiltinUniverse {
    readonly dogmatic: typeof dogmaticType
    readonly ntt: typeof nttEntity
    readonly 'ntt-type': typeof nttType
    readonly attrib: EtsAttribUniverse
    readonly uei: typeof ueiType
    readonly [segment: string]: EntityDescriptorBase | UniverseNode | undefined
}

/**
  * Public registry contract providing typed access to the built-in `ets`
  * namespace, dynamic user-defined namespaces, and UEI collision-safe lookup
  * and registration helpers.
  */
export type UniverseRegistry = {
    readonly ets: EtsBuiltinUniverse
    has(uei: string): boolean
    resolve(uei: string): EntityDescriptorBase | undefined
    register<TEntity extends EntityDescriptorBase>(entity: TEntity): TEntity
} & {
    readonly [namespace: string]: UniverseNode | undefined
}

/**
  * Check whether a runtime value is an ETS entity descriptor instance.
  *
  * Parameters
  * ----------
  * @param {unknown} value -
  *     Candidate value to inspect.
  *
  * Returns
  * -------
  * @returns {boolean}
  *     `true` if `value` is an {@link Entity} instance.
  *
  * See Also
  * --------
  * {@link universe}
  */
function isEntityDescriptor(value: unknown): value is EntityDescriptorBase {
    return value instanceof Entity
}

/**
  * Internal contract for the store backing {@link universe}.
  *
  * See Also
  * --------
  * {@link universeStore}
  * {@link universe}
  */
interface UniverseStore {
    register<TEntity extends EntityDescriptorBase>(
        entity: TEntity,
        replaceExisting?: boolean,
    ): TEntity
    has(uei: string): boolean
    resolve(uei: string): EntityDescriptorBase | undefined
    readonly proxy: UniverseRegistry
}

/**
  * Internal entry stored at a branch or leaf inside {@link universeStore}.
  *
  * See Also
  * --------
  * {@link UniverseBranch}
  * {@link universe}
  */
type UniverseEntry = EntityDescriptorBase | UniverseBranch

/**
  * Internal mutable branch node in {@link universeStore} mapping path
  * segments to child branches or registered entities.
  *
  * See Also
  * --------
  * {@link UniverseEntry}
  * {@link universe}
  */
interface UniverseBranch {
    [segment: string]: UniverseEntry | undefined
}

/**
  * Internal store backing {@link universe}, enforcing global UEI uniqueness
  * and maintaining the hierarchical namespace tree.
  *
  * See Also
  * --------
  * {@link universe}
  */
const universeStore: UniverseStore = ((): UniverseStore => {
    const byUei: Map<string, EntityDescriptorBase> = new Map<string, EntityDescriptorBase>()
    const root: Record<string, UniverseBranch> = Object.create(null) as Record<string, UniverseBranch>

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
                    const child: UniverseBranch = Object.create(null) as UniverseBranch
                    obj[prop] = child
                    return createNodeProxy(child, `${pathPrefix}/${prop}`)
                }
                if (isEntityDescriptor(existing)) {
                    return existing
                }
                return createNodeProxy(
                    existing,
                    `${pathPrefix}/${prop}`,
                )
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
                register(value)
                return true
            },
        }) as UniverseNode
    }

    const register = <TEntity extends EntityDescriptorBase>(
        entity: TEntity,
        replaceExisting: boolean = false,
    ): TEntity => {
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
                const branch: UniverseBranch = Object.create(null) as UniverseBranch
                current[segment] = branch
                current = branch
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
        return entity
    }

    const has = (uei: string): boolean => byUei.has(uei)

    const resolve = (uei: string): EntityDescriptorBase | undefined => byUei.get(uei)

    const proxy: UniverseRegistry = new Proxy(
        {
            has,
            resolve,
            register,
        },
        {
            get(
                methods: {
                    readonly has: (uei: string) => boolean
                    readonly resolve: (uei: string) => EntityDescriptorBase | undefined
                    readonly register: <TEntity extends EntityDescriptorBase>(entity: TEntity) => TEntity
                },
                prop: string | symbol,
            ): UniverseNode | typeof methods[keyof typeof methods] | undefined {
                if (typeof prop === 'symbol') {
                    return undefined
                }
                if (prop === 'has' || prop === 'resolve' || prop === 'register') {
                    return methods[prop]
                }
                let ns: UniverseBranch | undefined = root[prop]
                if (ns === undefined) {
                    ns = Object.create(null) as UniverseBranch
                    root[prop] = ns
                }
                return createNodeProxy(ns, `${prop}:/`)
            },
            set(_target: object, prop: string | symbol): boolean {
                throw new EtsError(
                    `Cannot overwrite root namespace "${String(prop)}" directly; register entities via UEI or assign to a child path`,
                )
            },
        },
    ) as unknown as UniverseRegistry

    return {
        register,
        has,
        resolve,
        proxy,
    }
})()

/**
  * Internal bootstrap helper to create the self-referential dogmatic root
  * entity type without triggering circular initialization of `dogmaticType` or
  * `nttType`.
  *
  * Returns
  * -------
  * @returns {EntityType<_dogmatic>}
  *     Initialized dogmatic entity type singleton.
  *
  * See Also
  * --------
  * {@link universe}
  */
function createDogmaticType(): EntityType<_dogmatic> {
    // Construct via Object.create so dogmaticType can reference itself as `type`
    // before nttType exists, preserving strict `readonly` invariants.
    const dogmatic = Object.create(EntityType.prototype) as {
        uei: _infer<_uei>
        type: EntityTypeDescriptorBase
        parent: undefined
        attributes: Record<never, never>
    }
    dogmatic.uei = parseUei('ets://dogmatic')
    dogmatic.type = dogmatic as unknown as EntityTypeDescriptorBase
    dogmatic.parent = undefined
    dogmatic.attributes = Object.freeze({}) as Record<never, never>
    return universeStore.register(dogmatic as unknown as EntityType<_dogmatic>)
}

/**
  * Internal helper to wrap an {@link EntityType} singleton as a callable
  * parametric factory while preserving its `EntityType` prototype, identity,
  * and properties.
  *
  * Type Parameters
  * ---------------
  * @template TSchema -
  *     Base ETS schema of the entity type.
  * @template TFactory -
  *     Call signature used to specialize the entity type in value position.
  *
  * Parameters
  * ----------
  * @param {EntityType<TSchema>} base -
  *     Underlying {@link EntityType} instance.
  * @param {TFactory} factory -
  *     Specialization function invoked when the type is called directly.
  *
  * Returns
  * -------
  * @returns {EntityType<TSchema> & TFactory}
  *     Callable {@link EntityType} instance.
  *
  * See Also
  * --------
  * {@link universe}
  */
function createParametricType<
    TSchema extends _schema,
    TFactory extends (...args: never[]) => EntityTypeDescriptorBase,
>(
    base: EntityType<TSchema>,
    factory: TFactory,
): EntityType<TSchema> & TFactory {
    const callable: EntityType<TSchema> & TFactory =
        ((...args: Parameters<TFactory>): ReturnType<TFactory> =>
            factory(...args) as ReturnType<TFactory>
        ) as unknown as EntityType<TSchema> & TFactory
    Object.assign(callable, base)
    Object.setPrototypeOf(callable, EntityType.prototype)
    return universeStore.register(callable, true)
}

/**
  * Internal dogmatic root entity type (`ets://dogmatic`), exposed via `universe.ets.dogmatic`.
  *
  * See Also
  * --------
  * {@link _dogmatic}
  * {@link universe}
  */
const dogmaticType: EntityType<_dogmatic> = createDogmaticType()

/**
  * Internal first-order entity singleton (`ets://ntt`), exposed via `universe.ets.ntt`.
  *
  * See Also
  * --------
  * {@link _ntt}
  * {@link universe}
  */
const nttEntity: Entity<_dogmatic> = dogmaticType.instance('ets://ntt')

/**
  * Internal first-order entity type (`ets://ntt-type`), exposed via `universe.ets['ntt-type']`.
  *
  * See Also
  * --------
  * {@link _ntt_type}
  * {@link universe}
  */
const nttType: EntityType<_ntt_type> = dogmaticType.extend<_ntt_type>(
    'ets://ntt-type',
    {
        type: dogmaticType,
    },
)

/**
  * Internal callable string attribute type (`ets://attrib/str`), exposed via `universe.ets.attrib.str`.
  *
  * See Also
  * --------
  * {@link _str}
  * {@link universe}
  */
const strType: EntityType<_str> & (
    <const T extends string = string>(
        value?: T,
        uei?: string,
    ) => EntityType<_str<T>>
) = createParametricType(
    nttType.extend<_str>('ets://attrib/str'),
    <const T extends string = string>(
        value?: T,
        uei?: string,
    ) => {
        let targetUei: string = 'ets://attrib/specialized/str/default'
        if (uei !== undefined) {
            targetUei = uei
        } else if (value !== undefined) {
            const encoded: string = encodeURIComponent(value)
            targetUei = `ets://attrib/specialized/str/${encoded.length > 0 ? encoded : 'empty'}`
        }
        if (uei === undefined) {
            const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
            if (existing !== undefined) {
                return existing as EntityType<_str<T>>
            }
        }
        return strType.extend<_str<T>>(targetUei)
    },
)

/**
  * Internal callable number attribute type (`ets://attrib/num`), exposed via `universe.ets.attrib.num`.
  *
  * See Also
  * --------
  * {@link _num}
  * {@link universe}
  */
const numType: EntityType<_num> & (
    <const T extends number = number>(
        value?: T,
        uei?: string,
    ) => EntityType<_num<T>>
) = createParametricType(
    nttType.extend<_num>('ets://attrib/num'),
    <const T extends number = number>(
        value?: T,
        uei?: string,
    ) => {
        let targetUei: string = 'ets://attrib/specialized/num/default'
        if (uei !== undefined) {
            targetUei = uei
        } else if (value !== undefined) {
            targetUei = `ets://attrib/specialized/num/${encodeURIComponent(String(value))}`
        }
        if (uei === undefined) {
            const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
            if (existing !== undefined) {
                return existing as EntityType<_num<T>>
            }
        }
        return numType.extend<_num<T>>(targetUei)
    },
)

/**
  * Internal callable boolean attribute type (`ets://attrib/bool`), exposed via `universe.ets.attrib.bool`.
  *
  * See Also
  * --------
  * {@link _bool}
  * {@link universe}
  */
const boolType: EntityType<_bool> & (
    <const T extends boolean = boolean>(
        value?: T,
        uei?: string,
    ) => EntityType<_bool<T>>
) = createParametricType(
    nttType.extend<_bool>('ets://attrib/bool'),
    <const T extends boolean = boolean>(
        value?: T,
        uei?: string,
    ) => {
        let targetUei: string = 'ets://attrib/specialized/bool/default'
        if (uei !== undefined) {
            targetUei = uei
        } else if (value !== undefined) {
            targetUei = `ets://attrib/specialized/bool/${String(value)}`
        }
        if (uei === undefined) {
            const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
            if (existing !== undefined) {
                return existing as EntityType<_bool<T>>
            }
        }
        return boolType.extend<_bool<T>>(targetUei)
    },
)

/**
  * Internal callable tuple attribute type (`ets://attrib/tuple`), exposed via `universe.ets.attrib.tuple`.
  *
  * See Also
  * --------
  * {@link _tuple}
  * {@link universe}
  */
const tupleType: EntityType<_tuple> & (
    <const T extends readonly EntityTypeDescriptorBase[]>(
        ...elements: T
    ) => EntityType<
        _tuple<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
    >
) = createParametricType(
    nttType.extend<_tuple>('ets://attrib/tuple'),
    <const T extends readonly EntityTypeDescriptorBase[]>(...elements: T) => {
        const suffix: string = elements
            .map((el: EntityTypeDescriptorBase): string => el.uei.identifier)
            .join(',')
        const targetUei: string = `ets://attrib/specialized/tuple/${suffix.length > 0 ? suffix : 'empty'}`
        const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
        if (existing !== undefined) {
            return existing as EntityType<
                _tuple<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
            >
        }
        return tupleType.extend<
            _tuple<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
        >(targetUei)
    },
)

/**
  * Internal callable list attribute type (`ets://attrib/list`), exposed via `universe.ets.attrib.list`.
  *
  * See Also
  * --------
  * {@link _list}
  * {@link universe}
  */
const listType: EntityType<_list> & (
    <T extends EntityTypeDescriptorBase>(
        element: T,
    ) => EntityType<_list<_schema_of<T> & _ntt_type_marker>>
) = createParametricType(
    nttType.extend<_list>('ets://attrib/list'),
    <T extends EntityTypeDescriptorBase>(element: T) => {
        const targetUei: string = `ets://attrib/specialized/list/${element.uei.identifier}`
        const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
        if (existing !== undefined) {
            return existing as EntityType<_list<_schema_of<T> & _ntt_type_marker>>
        }
        return listType.extend<_list<_schema_of<T> & _ntt_type_marker>>(targetUei)
    },
)

/**
  * Internal callable struct attribute type (`ets://attrib/struct`), exposed via `universe.ets.attrib.struct`.
  *
  * See Also
  * --------
  * {@link _struct}
  * {@link universe}
  */
const structType: EntityType<_struct> & (
    <T extends Record<string, EntityTypeDescriptorBase>>(
        attributes: T,
        uei?: string,
    ) => EntityType<
        _struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
    >
) = createParametricType(
    nttType.extend<_struct>('ets://attrib/struct'),
    <T extends Record<string, EntityTypeDescriptorBase>>(
        attributes: T,
        uei?: string,
    ) => {
        const autoSuffix: string = Object.entries(attributes)
            .map(([key, desc]: [string, EntityTypeDescriptorBase]): string => `${key}:${desc.uei.identifier}`)
            .join(',')
        const targetUei: string = uei ?? `ets://attrib/specialized/struct/${autoSuffix.length > 0 ? autoSuffix : 'empty'}`
        if (uei === undefined) {
            const existing: EntityDescriptorBase | undefined = universeStore.resolve(targetUei)
            if (existing !== undefined) {
                return existing as EntityType<
                    _struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
                >
            }
        }
        return structType.extend<
            _struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
        >(targetUei, {
            attributes: attributes as unknown as _infer_attribute_definitions<
                _struct<{ readonly [K in keyof T]: _schema_of<T[K]> & _ntt_type_marker }>
            >,
        })
    },
)

/**
  * Internal UEI entity type (`ets://uei`), exposed via `universe.ets.uei`.
  *
  * See Also
  * --------
  * {@link _uei}
  * {@link universe}
  */
const ueiType: EntityType<_uei> = structType.extend<_uei>(
    'ets://uei',
    {
        attributes: {
            namespace: strType,
            segments: listType(strType),
            identifier: strType,
        },
    },
)

/**
  * Global ETS universe registry providing:
  * - Typed access to built-in ETS entities and types (`universe.ets.dogmatic`,
  *   `universe.ets['ntt-type']`, `universe.ets.attrib.str`, etc.)
  * - Dynamic hierarchical access to user-defined namespaces (`universe.myOrg.personType`)
  * - Automatic UEI collision prevention across all registered entities and types
  */
export const universe: UniverseRegistry = universeStore.proxy
