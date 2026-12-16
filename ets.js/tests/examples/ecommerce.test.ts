/**
  * End-to-End Example Test: Multi-Namespace E-Commerce Order Fulfillment
  * @module tests/examples/ecommerce
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Demonstrates `@crabwire/ets.js` v0.2.0 usage starting from
  * `const universe = multiverse.branch()`, federated domain schemas,
  * raw `Entity<T>` values alongside `EntityInstance<T>`, and type-driven
  * order pricing & shipment dispatch.
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    EntityInstance,
    EtsError,
    formatUei,
    multiverse,
    type Entity,
    type EntityTypeDescriptorBase,
    type Universe,
    type _schema_of,
} from '../../index.ts';


/**
  * ============================================================================
  * 1. Bootstrap Isolated Universe & Domain Schemas
  * ============================================================================
  */

const universe: Universe = multiverse.branch();

const AccountType = universe.ets.attrib.struct(
    {
        email: universe.ets.attrib.str,
        active: universe.ets.attrib.bool,
    },
    'crm://types/account',
);

const CustomerType = AccountType.extend('crm://types/customer', {
    attributes: {
        fullName: universe.ets.attrib.str,
        loyaltyPoints: universe.ets.attrib.num,
    },
});

const VipCustomerType = CustomerType.extend('crm://types/vip-customer', {
    attributes: {
        tier: universe.ets.attrib.str('vip'),
        discountRate: universe.ets.attrib.num,
    },
});

const ProductType = universe.ets.attrib.struct(
    {
        sku: universe.ets.attrib.str,
        title: universe.ets.attrib.str,
        priceCents: universe.ets.attrib.num,
    },
    'catalog://types/product',
);

const PhysicalProductType = ProductType.extend('catalog://types/physical-product', {
    attributes: {
        dimensionsCm: universe.ets.attrib.tuple(
            universe.ets.attrib.num,
            universe.ets.attrib.num,
            universe.ets.attrib.num,
        ),
        weightKg: universe.ets.attrib.num,
    },
});

const DigitalProductType = ProductType.extend('catalog://types/digital-product', {
    attributes: {
        downloadUrl: universe.ets.attrib.str,
        requiresLicense: universe.ets.attrib.bool(true),
    },
});

const OrderType = universe.ets.attrib.struct(
    {
        customerUei: universe.ets.uei,
        itemUeis: universe.ets.attrib.list(universe.ets.uei),
        status: universe.ets.attrib.str('confirmed'),
    },
    'fulfillment://types/order',
);

const ExpressOrderType = OrderType.extend('fulfillment://types/express-order', {
    attributes: {
        expedited: universe.ets.attrib.bool(true),
    },
});

const ShipmentType = universe.ets.attrib.struct(
    {
        orderUei: universe.ets.uei,
        carrier: universe.ets.attrib.str,
        trackingCode: universe.ets.attrib.str,
    },
    'fulfillment://types/shipment',
);


/**
  * ============================================================================
  * 2. Domain Business Logic
  * ============================================================================
  */

type CustomerInstance = ReturnType<typeof CustomerType.instance>;
type VipCustomerInstance = ReturnType<typeof VipCustomerType.instance>;
type ProductInstance = ReturnType<typeof ProductType.instance>;
type OrderInstance = ReturnType<typeof OrderType.instance>;
type ExpressOrderInstance = ReturnType<typeof ExpressOrderType.instance>;
type ShipmentInstance = ReturnType<typeof ShipmentType.instance>;

/**
  * Computed pricing and shipping-eligibility summary for an order.
  */
interface OrderLineSummary {
    readonly subtotalCents: number
    readonly discountCents: number
    readonly totalCents: number
    readonly hasPhysicalItems: boolean
}

/**
  * Resolve an entity from `universe` by structured UEI and verify it is an
  * instance of `expectedType`.
  *
  * Type Parameters
  * ---------------
  * @template TExpected -
  *     Expected {@link EntityTypeDescriptorBase} for the resolved entity.
  *
  * Parameters
  * ----------
  * @param {Entity<typeof universe.ets.uei>} uei -
  *     Structured UEI (raw value or {@link EntityInstance}) to resolve.
  * @param {TExpected} expectedType -
  *     Entity type that the resolved entity must instantiate.
  *
  * Returns
  * -------
  * @returns {EntityInstance<_schema_of<TExpected>>}
  *     Registered entity matching `uei` and `expectedType`.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `uei` is missing, unregistered, or not an instance of `expectedType`.
  */
function requireEntity<TExpected extends EntityTypeDescriptorBase>(
    uei: Entity<typeof universe.ets.uei>,
    expectedType: TExpected,
): EntityInstance<_schema_of<TExpected>> {
    const rawUei = uei instanceof EntityInstance ? uei.attributes : uei;
    if (rawUei === undefined) {
        throw new EtsError('Missing UEI payload');
    }
    const canonical: string = formatUei(rawUei);
    const resolved = universe.resolve(canonical);
    if (resolved === undefined) {
        throw new EtsError(`Unregistered entity reference: "${canonical}"`);
    }
    if (!resolved.instanceof(expectedType)) {
        throw new EtsError(
            `Entity "${canonical}" is not an instance of "${formatUei(expectedType.uei)}"`,
        );
    }
    return resolved as unknown as EntityInstance<_schema_of<TExpected>>;
}

/**
  * Compute order pricing and shipping eligibility using ETS `instanceof` checks.
  *
  * Parameters
  * ----------
  * @param {OrderInstance | ExpressOrderInstance} order -
  *     Order entity to price.
  *
  * Returns
  * -------
  * @returns {OrderLineSummary}
  *     Computed subtotal, VIP discount, final total, and physical-item flag.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If `order` is missing attributes or references invalid/missing entities.
  */
function calculateOrderSummary(order: OrderInstance | ExpressOrderInstance): OrderLineSummary {
    const attrs = order.attributes;
    if (attrs === undefined) {
        throw new EtsError(`Order "${formatUei(order.uei)}" is missing attributes`);
    }

    const customer: CustomerInstance = requireEntity(attrs.customerUei, CustomerType);
    let subtotalCents: number = 0;
    let hasPhysicalItems: boolean = false;

    for (const itemUei of attrs.itemUeis) {
        const item: ProductInstance = requireEntity(itemUei, ProductType);
        subtotalCents += item.attributes?.priceCents ?? 0;
        if (item.instanceof(PhysicalProductType)) {
            hasPhysicalItems = true;
        }
    }

    let discountRate: number = 0;
    if (customer.instanceof(VipCustomerType)) {
        const vipCustomer = customer as unknown as VipCustomerInstance;
        discountRate = vipCustomer.attributes?.discountRate ?? 0;
    }

    const discountCents: number = Math.round(subtotalCents * discountRate);
    return {
        subtotalCents,
        discountCents,
        totalCents: subtotalCents - discountCents,
        hasPhysicalItems,
    };
}

/**
  * Create a shipment for an order only if it contains at least one physical item.
  *
  * Parameters
  * ----------
  * @param {string} shipmentUei -
  *     UEI for the new shipment entity.
  * @param {OrderInstance | ExpressOrderInstance} order -
  *     Target order entity.
  * @param {string} carrier -
  *     Shipping carrier name.
  * @param {string} trackingCode -
  *     Carrier tracking identifier.
  *
  * Returns
  * -------
  * @returns {ShipmentInstance}
  *     Created shipment entity.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If the order contains only digital items or `shipmentUei` collides.
  */
function dispatchShipment(
    shipmentUei: string,
    order: OrderInstance | ExpressOrderInstance,
    carrier: string,
    trackingCode: string,
): ShipmentInstance {
    const summary: OrderLineSummary = calculateOrderSummary(order);
    if (!summary.hasPhysicalItems) {
        throw new EtsError(
            `Cannot dispatch physical shipment for digital-only order "${formatUei(order.uei)}"`,
        );
    }

    return ShipmentType.instance(shipmentUei, {
        orderUei: order.uei,
        carrier,
        trackingCode,
    });
}


/**
  * ============================================================================
  * 3. End-to-End E-Commerce Scenario
  * ============================================================================
  */

describe('Example: Multi-Namespace E-Commerce Order Fulfillment', () => {
    const bob = CustomerType.instance('crm://customers/bob', {
        email: 'bob@example.com',
        active: true,
        fullName: 'Bob Standard',
        loyaltyPoints: 50,
    });

    const alice = VipCustomerType.instance('crm://customers/alice', {
        email: 'alice@example.com',
        active: true,
        fullName: 'Alice Vip',
        loyaltyPoints: 1200,
        tier: 'vip',
        discountRate: 0.15,
    });

    const keyboard = PhysicalProductType.instance('catalog://items/keyboard', {
        sku: 'KB-01',
        title: 'Mechanical Keyboard',
        priceCents: 10000,
        dimensionsCm: [36, 14, 4],
        weightKg: 0.9,
    });

    const ebook = DigitalProductType.instance('catalog://items/ts-handbook', {
        sku: 'BK-TS',
        title: 'TypeScript Handbook',
        priceCents: 4000,
        downloadUrl: 'https://cdn.example.com/ts-handbook.pdf',
        requiresLicense: true,
    });

    const vipExpressOrder = ExpressOrderType.instance('fulfillment://orders/ord-1001', {
        customerUei: alice.uei,
        itemUeis: [keyboard.uei, ebook.uei],
        status: 'confirmed',
        expedited: true,
    });

    const digitalOnlyOrder = OrderType.instance('fulfillment://orders/ord-1002', {
        customerUei: bob.uei,
        itemUeis: [ebook.uei],
        status: 'confirmed',
    });

    it('prices VIP orders with physical items and dispatches shipments', () => {
        const vipSummary = calculateOrderSummary(vipExpressOrder);
        assert.deepEqual(vipSummary, {
            subtotalCents: 14000,
            discountCents: 2100,
            totalCents: 11900,
            hasPhysicalItems: true,
        });

        const shipment = dispatchShipment(
            'fulfillment://shipments/shp-9001',
            vipExpressOrder,
            'FastShip',
            'FS-12345',
        );
        assert.equal(shipment.instanceof(ShipmentType), true);
        assert.equal(universe.resolve('fulfillment://shipments/shp-9001'), shipment);
    });

    it('rejects shipment dispatch for digital-only orders', () => {
        const digitalSummary = calculateOrderSummary(digitalOnlyOrder);
        assert.deepEqual(digitalSummary, {
            subtotalCents: 4000,
            discountCents: 0,
            totalCents: 4000,
            hasPhysicalItems: false,
        });

        assert.throws(
            () => {
                dispatchShipment(
                    'fulfillment://shipments/shp-9002',
                    digitalOnlyOrder,
                    'FastShip',
                    'FS-99999',
                );
            },
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Cannot dispatch physical shipment for digital-only order "fulfillment://orders/ord-1002"';
            },
        );
    });

    it('isolates the example universe from multiverse', () => {
        assert.equal(universe.has('crm://customers/alice'), true);
        assert.equal(multiverse.has('crm://customers/alice'), false);
    });

    it('validates and serializes orders via parseJSON and serialize', () => {
        const serializedOrder: string = vipExpressOrder.serialize();
        const parsedEnvelope = JSON.parse(serializedOrder) as {
            readonly uei: string
            readonly type: string
            readonly attributes: unknown
        };
        assert.equal(parsedEnvelope.uei, 'fulfillment://orders/ord-1001');
        assert.equal(parsedEnvelope.type, 'fulfillment://types/express-order');

        const roundTripped = ExpressOrderType.parseJSON(
            JSON.stringify(parsedEnvelope.attributes),
        );
        assert.equal(roundTripped.status, 'confirmed');
        assert.equal(roundTripped.expedited, true);
    });
});
