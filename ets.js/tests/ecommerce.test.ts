/**
  * Concrete Use-Case Test: Multi-Namespace E-Commerce Order Fulfillment
  *
  * Demonstrates end-to-end usage of `@crabwire/ets.js` from data modeling
  * through `universe` registration, entity instantiation, type-driven
  * business logic, and UEI/hierarchy validation:
  * - `crm://...` for Account -> Customer -> VipCustomer
  * - `catalog://...` for Product -> PhysicalProduct / DigitalProduct
  * - `fulfillment://...` for Order -> ExpressOrder and Shipment
  */

'use strict';

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import {
    Entity,
    EntityType,
    EtsError,
    formatUei,
    parseUei,
    ueiEquals,
    universe,
    type EntityTypeDescriptorBase,
    type UniverseNode,
    type _schema_of,
} from '../index.ts';


/**
  * ============================================================================
  * 1. Domain Data Modeling (Multi-Namespace Federation)
  * ============================================================================
  */

// --- CRM Namespace (`crm://...`) ---

const AccountType = universe.ets.attrib.struct(
    {
        email: universe.ets.attrib.str,
        active: universe.ets.attrib.bool,
    },
    'crm://types/account',
);

const CustomerType = AccountType.extend(
    'crm://types/customer',
    {
        attributes: {
            fullName: universe.ets.attrib.str,
            loyaltyPoints: universe.ets.attrib.num,
        },
    },
);

const VipCustomerType = CustomerType.extend(
    'crm://types/vip-customer',
    {
        attributes: {
            tier: universe.ets.attrib.str('vip'),
            discountRate: universe.ets.attrib.num,
        },
    },
);

// --- Catalog Namespace (`catalog://...`) ---

const ProductType = universe.ets.attrib.struct(
    {
        sku: universe.ets.attrib.str,
        title: universe.ets.attrib.str,
        priceCents: universe.ets.attrib.num,
    },
    'catalog://types/product',
);

const PhysicalProductType = ProductType.extend(
    'catalog://types/physical-product',
    {
        attributes: {
            dimensionsCm: universe.ets.attrib.tuple(
                universe.ets.attrib.num,
                universe.ets.attrib.num,
                universe.ets.attrib.num,
            ),
            weightKg: universe.ets.attrib.num,
        },
    },
);

const DigitalProductType = ProductType.extend(
    'catalog://types/digital-product',
    {
        attributes: {
            downloadUrl: universe.ets.attrib.str,
            requiresLicense: universe.ets.attrib.bool(true),
        },
    },
);

// --- Fulfillment Namespace (`fulfillment://...`) ---

const OrderType = universe.ets.attrib.struct(
    {
        customerUei: universe.ets.uei,
        itemUeis: universe.ets.attrib.list(universe.ets.uei),
        status: universe.ets.attrib.str('confirmed'),
    },
    'fulfillment://types/order',
);

const ExpressOrderType = OrderType.extend(
    'fulfillment://types/express-order',
    {
        attributes: {
            expedited: universe.ets.attrib.bool(true),
        },
    },
);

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
  * 2. Domain Business Logic Using ETS Types & Universe Lookups
  * ============================================================================
  */

type CustomerEntity = ReturnType<typeof CustomerType.instance>;
type VipCustomerEntity = ReturnType<typeof VipCustomerType.instance>;
type ProductEntity = ReturnType<typeof ProductType.instance>;
type OrderEntity = ReturnType<typeof OrderType.instance>;
type ExpressOrderEntity = ReturnType<typeof ExpressOrderType.instance>;
type ShipmentEntity = ReturnType<typeof ShipmentType.instance>;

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
  * @param {ReturnType<typeof parseUei>} uei -
  *     Structured UEI to resolve.
  * @param {TExpected} expectedType -
  *     Entity type that the resolved entity must instantiate.
  *
  * Returns
  * -------
  * @returns {Entity<_schema_of<TExpected>>}
  *     Registered entity matching `uei` and `expectedType`.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If no entity is registered at `uei` or it is not an instance of `expectedType`.
  */
function requireEntity<TExpected extends EntityTypeDescriptorBase>(
    uei: ReturnType<typeof parseUei>,
    expectedType: TExpected,
): Entity<_schema_of<TExpected>> {
    const canonical: string = formatUei(uei);
    const resolved = universe.resolve(canonical);
    if (resolved === undefined) {
        throw new EtsError(`Unregistered entity reference: "${canonical}"`);
    }
    if (!resolved.instanceof(expectedType)) {
        throw new EtsError(
            `Entity "${canonical}" is not an instance of "${formatUei(expectedType.uei)}"`,
        );
    }
    return resolved as unknown as Entity<_schema_of<TExpected>>;
}

/**
  * Compute order pricing and shipping eligibility using ETS `instanceof` checks.
  *
  * Parameters
  * ----------
  * @param {OrderEntity | ExpressOrderEntity} order -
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
function calculateOrderSummary(order: OrderEntity | ExpressOrderEntity): OrderLineSummary {
    const attrs = order.attributes;
    if (attrs === undefined) {
        throw new EtsError(`Order "${formatUei(order.uei)}" is missing attributes`);
    }

    const customer: CustomerEntity = requireEntity(attrs.customerUei, CustomerType);

    let subtotalCents: number = 0;
    let hasPhysicalItems: boolean = false;

    for (const itemUei of attrs.itemUeis) {
        const item: ProductEntity = requireEntity(itemUei, ProductType);
        subtotalCents += item.attributes?.priceCents ?? 0;

        if (item.instanceof(PhysicalProductType)) {
            hasPhysicalItems = true;
        }
    }

    let discountRate: number = 0;
    if (customer.instanceof(VipCustomerType)) {
        const vipCustomer = customer as unknown as VipCustomerEntity;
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
  * @param {OrderEntity | ExpressOrderEntity} order -
  *     Target order entity.
  * @param {string} carrier -
  *     Shipping carrier name.
  * @param {string} trackingCode -
  *     Carrier tracking identifier.
  *
  * Returns
  * -------
  * @returns {ShipmentEntity}
  *     Created shipment entity.
  *
  * Raises
  * ------
  * @throws {EtsError}
  *     If the order contains only digital items or `shipmentUei` collides.
  */
function dispatchShipment(
    shipmentUei: string,
    order: OrderEntity | ExpressOrderEntity,
    carrier: string,
    trackingCode: string,
): ShipmentEntity {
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
  * 3. End-to-End E-Commerce Use-Case Scenario
  * ============================================================================
  */

describe('E-Commerce Order Fulfillment Use Case', () => {
    // Instantiate entities across crm://, catalog://, and fulfillment://
    const standardProto = CustomerType.instance(undefined, {
        email: 'bob@example.com',
        active: true,
        fullName: 'Bob Standard',
        loyaltyPoints: 50,
    });
    const bob = standardProto.create('crm://customers/bob');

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

    it('verifies multi-level type inheritance and entity instanceof relationships', () => {
        assert.equal(VipCustomerType.extends(CustomerType), true);
        assert.equal(VipCustomerType.extends(AccountType), true);
        assert.equal(VipCustomerType.extends(universe.ets.attrib.struct), true);
        assert.equal(VipCustomerType.extends(universe.ets.dogmatic), true);

        assert.equal(alice.instanceof(VipCustomerType), true);
        assert.equal(alice.instanceof(CustomerType), true);
        assert.equal(alice.instanceof(AccountType), true);
        assert.equal(alice.instanceof(ProductType), false);

        assert.equal(bob.instanceof(CustomerType), true);
        assert.equal(bob.instanceof(VipCustomerType), false);

        assert.equal(vipExpressOrder.instanceof(ExpressOrderType), true);
        assert.equal(vipExpressOrder.instanceof(OrderType), true);
    });

    it('resolves federated entities dynamically through the universe registry', () => {
        const crmCustomers = universe.crm?.customers as UniverseNode | undefined;
        const catalogItems = universe.catalog?.items as UniverseNode | undefined;
        const fulfillmentOrders = universe.fulfillment?.orders as UniverseNode | undefined;

        assert.equal(crmCustomers?.alice, alice);
        assert.equal(crmCustomers?.bob, bob);
        assert.equal(catalogItems?.keyboard, keyboard);
        assert.equal(fulfillmentOrders?.['ord-1001'], vipExpressOrder);

        assert.equal(universe.has('crm://customers/alice'), true);
        assert.equal(universe.resolve('catalog://items/ts-handbook'), ebook);
        assert.equal(
            ueiEquals(parseUei('fulfillment://orders/ord-1001'), vipExpressOrder.uei),
            true,
        );
    });

    it('applies VIP discount and dispatches shipment only for orders with physical items', () => {
        const vipSummary: OrderLineSummary = calculateOrderSummary(vipExpressOrder);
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
        const fulfillmentShipments = universe.fulfillment?.shipments as UniverseNode | undefined;
        assert.equal(shipment.instanceof(ShipmentType), true);
        assert.equal(fulfillmentShipments?.['shp-9001'], shipment);

        const digitalSummary: OrderLineSummary = calculateOrderSummary(digitalOnlyOrder);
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
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('digital-only order'),
        );
    });

    it('prevents duplicate UEIs, path collisions, and malformed UEIs', () => {
        assert.throws(
            () => {
                VipCustomerType.instance('crm://customers/alice', {
                    email: 'duplicate@example.com',
                    active: true,
                    fullName: 'Duplicate Alice',
                    loyaltyPoints: 0,
                    tier: 'vip',
                    discountRate: 0.1,
                });
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('UEI collision'),
        );

        assert.throws(
            () => {
                CustomerType.instance('crm://customers/alice/profile', {
                    email: 'nested@example.com',
                    active: true,
                    fullName: 'Nested Profile',
                    loyaltyPoints: 0,
                });
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('UEI collision'),
        );

        assert.throws(
            () => {
                CustomerType.instance('invalid-uei-without-scheme');
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('Invalid UEI'),
        );

        assert.throws(
            () => {
                CustomerType.instance('fulfillment://orders');
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('sub-branch'),
        );
    });

    it('validates UEI parsing, formatting, equality, and cycle detection', () => {
        assert.throws(() => parseUei(''), EtsError);
        assert.throws(() => parseUei('crm://'), EtsError);
        assert.throws(() => parseUei('crm://customers//alice'), EtsError);

        assert.throws(
            () => formatUei({ namespace: '', segments: [], identifier: 'id' }),
            EtsError,
        );
        assert.throws(
            () => formatUei({ namespace: 'crm', segments: ['something'], identifier: '' }),
            EtsError,
        );
        assert.throws(
            () => formatUei({ namespace: 'crm', segments: [''], identifier: 'id' }),
            EtsError,
        );
        assert.equal(formatUei(parseUei('crm://alice')), 'crm://alice');

        assert.equal(
            ueiEquals(parseUei('crm://a/x'), parseUei('catalog://a/x')),
            false,
        );
        assert.equal(
            ueiEquals(parseUei('crm://a/x'), parseUei('crm://a/b/x')),
            false,
        );
        assert.equal(
            ueiEquals(parseUei('crm://a/x'), parseUei('crm://b/x')),
            false,
        );

        // Circular extension guard
        const nodeA = new EntityType('crm://types/cycle-a');
        const nodeB = nodeA.extend('crm://types/cycle-b');
        (nodeA as unknown as { parent: EntityType }).parent = nodeB;
        assert.throws(
            () => {
                new EntityType('crm://types/cycle-c', { extends: nodeB });
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('Circular extension'),
        );
    });

    it('protects federated namespaces from rogue writes and unregistered payloads', () => {
        const auditEvent = new Entity('audit://events/checkout-boot');
        assert.equal(auditEvent.instanceof(universe.ets.dogmatic), true);
        assert.equal(universe.audit?.events !== undefined, true);
        assert.equal(universe.has('audit://events/checkout-boot'), true);
        assert.equal(universe.has('audit://events/non-existent'), false);

        const crmRoot = universe.crm as unknown as Record<string | symbol, unknown>;
        assert.equal(crmRoot[Symbol.toStringTag], undefined);
        assert.equal((universe as unknown as Record<symbol, unknown>)[Symbol.toStringTag], undefined);

        // Overwriting a federated root namespace or writing non-entity payloads must fail
        assert.throws(
            () => {
                (universe as unknown as Record<string, unknown>).crm = {};
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('Cannot overwrite root namespace'),
        );
        assert.throws(
            () => {
                crmRoot[Symbol('rogue')] = alice;
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('Universe keys must be strings'),
        );
        assert.throws(
            () => {
                crmRoot.rogueCustomer = { email: 'fake@example.com' };
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('Cannot assign non-entity value'),
        );
        assert.throws(
            () => {
                crmRoot.reassignedAlice = alice;
            },
            (err: unknown): boolean =>
                err instanceof EtsError && err.message.includes('UEI collision'),
        );
    });

    it('reuses canonical specialized attribute types across independent domain schemas', () => {
        // Two independent domain types (Invoice and ReturnRequest) share canonical
        // specialized attribute descriptors without UEI collisions
        const InvoiceType = universe.ets.attrib.struct(
            {
                currency: universe.ets.attrib.str('$'),
                paymentTermDays: universe.ets.attrib.num(30, 'fulfillment://types/net-30-days'),
                paid: universe.ets.attrib.bool(true),
                lineIds: universe.ets.attrib.list(universe.ets.uei),
                taxRate: universe.ets.attrib.num(),
                notes: universe.ets.attrib.str(),
                flags: universe.ets.attrib.bool(),
                emptyMeta: universe.ets.attrib.struct({}),
                emptyCoords: universe.ets.attrib.tuple(),
                coupon: universe.ets.attrib.struct({ code: universe.ets.attrib.str }),
            },
            'fulfillment://types/invoice',
        );

        const ReturnRequestType = universe.ets.attrib.struct(
            {
                vipTier: universe.ets.attrib.str('vip'),
                goldTier: universe.ets.attrib.str('gold', 'crm://types/gold-tier'),
                packageCm: universe.ets.attrib.tuple(
                    universe.ets.attrib.num,
                    universe.ets.attrib.num,
                    universe.ets.attrib.num,
                ),
                refundWindowDays: universe.ets.attrib.num(30),
                restockable: universe.ets.attrib.bool(true),
                nonReturnable: universe.ets.attrib.bool(false, 'fulfillment://types/non-returnable'),
                returnedItems: universe.ets.attrib.list(universe.ets.uei),
                reasonCode: universe.ets.attrib.str(),
                reasonEmpty: universe.ets.attrib.str(''),
                feeCents: universe.ets.attrib.num(),
                autoApprove: universe.ets.attrib.bool(),
                emptyContext: universe.ets.attrib.struct({}),
                emptyTag: universe.ets.attrib.tuple(),
                promo: universe.ets.attrib.struct({ code: universe.ets.attrib.str }),
            },
            'fulfillment://types/return-request',
        );

        // Shared specializations resolve to the exact same canonical EntityType instances
        assert.equal(ReturnRequestType.attributes.vipTier, VipCustomerType.attributes.tier);
        assert.equal(ReturnRequestType.attributes.packageCm, PhysicalProductType.attributes.dimensionsCm);
        assert.equal(ReturnRequestType.attributes.returnedItems, OrderType.attributes.itemUeis);
        assert.equal(ReturnRequestType.attributes.restockable, InvoiceType.attributes.paid);
        assert.equal(ReturnRequestType.attributes.reasonCode, InvoiceType.attributes.notes);
        assert.equal(ReturnRequestType.attributes.feeCents, InvoiceType.attributes.taxRate);
        assert.equal(ReturnRequestType.attributes.autoApprove, InvoiceType.attributes.flags);
        assert.equal(ReturnRequestType.attributes.emptyContext, InvoiceType.attributes.emptyMeta);
        assert.equal(ReturnRequestType.attributes.emptyTag, InvoiceType.attributes.emptyCoords);
        assert.equal(ReturnRequestType.attributes.promo, InvoiceType.attributes.coupon);
        assert.equal(ReturnRequestType.attributes.refundWindowDays, universe.ets.attrib.num(30));

        // Custom-UEI attribute specializations are registered in their domain namespaces
        assert.equal(ReturnRequestType.attributes.goldTier.extends(universe.ets.attrib.str), true);
        assert.equal(InvoiceType.attributes.paymentTermDays.extends(universe.ets.attrib.num), true);
        assert.equal(ReturnRequestType.attributes.nonReturnable.extends(universe.ets.attrib.bool), true);
        assert.equal(universe.has('crm://types/gold-tier'), true);
        assert.equal(universe.has('fulfillment://types/net-30-days'), true);
        assert.equal(universe.has('fulfillment://types/non-returnable'), true);
    });
});
