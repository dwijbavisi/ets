/**
  * End-to-End Example Test: Federated Database Schema & Entry Import/Export
  * @module tests/examples/database
  *
  * @author Dwij Bavisi <dwij.bavisi@crabwire.net>
  * @license GPL-3.0-or-later
  *
  *
  * @overview
  * Demonstrates a database engine built on `@crabwire/ets.js` v0.2.0 that
  * defines versioned nested table schemas, exports both schemas (`EntityType`)
  * and rows (`EntityInstance`) as JSON snapshots, and rehydrates the full
  * database into an empty replica `Universe`.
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
    type Entity,
    type EntityDescriptorBase,
    type EntityTypeDescriptorBase,
    type Universe,
} from '../../index.ts';


/**
  * ============================================================================
  * 1. Reusable Database Schema & Snapshot Helpers
  * ============================================================================
  */

/**
  * Serialized database snapshot containing exported schemas and entity rows.
  */
interface DatabaseSnapshot {
    readonly exportedAt: number
    readonly schemas: readonly string[]
    readonly entries: readonly string[]
}

/**
  * Export a list of schemas and registered {@link EntityInstance} rows into a
  * portable {@link DatabaseSnapshot}.
  *
  * Parameters
  * ----------
  * @param {readonly EntityTypeDescriptorBase[]} schemas -
  *     Ordered `EntityType` schemas (dependencies first) to serialize.
  * @param {readonly EntityDescriptorBase[]} rows -
  *     Database rows to serialize.
  * @param {number} exportedAt -
  *     Export timestamp.
  *
  * Returns
  * -------
  * @returns {DatabaseSnapshot}
  *     Snapshot containing serialized schema and row ETS envelopes.
  */
function exportSnapshot(
    schemas: readonly EntityTypeDescriptorBase[],
    rows: readonly EntityDescriptorBase[],
    exportedAt: number,
): DatabaseSnapshot {
    return {
        exportedAt,
        schemas: schemas.map((schema: EntityTypeDescriptorBase): string => {
            return schema.serialize();
        }),
        entries: rows.map((row: EntityDescriptorBase): string => {
            return row.serialize();
        }),
    };
}

/**
  * Import all serialized schemas and rows from a {@link DatabaseSnapshot} into
  * a target `Universe`.
  *
  * Parameters
  * ----------
  * @param {Universe} targetDb -
  *     Target `Universe` into which schemas and rows are rehydrated.
  * @param {DatabaseSnapshot} snapshot -
  *     Snapshot to rehydrate.
  *
  * Returns
  * -------
  * @returns {readonly EntityDescriptorBase[]}
  *     Rehydrated and registered {@link EntityInstance} rows.
  */
function importSnapshot(
    targetDb: Universe,
    snapshot: DatabaseSnapshot,
): readonly EntityDescriptorBase[] {
    for (const schemaJson of snapshot.schemas) {
        targetDb.ets['ntt-type'].parseJSON<EntityType>(schemaJson);
    }
    return snapshot.entries.map((entryJson: string): EntityDescriptorBase => {
        return targetDb.ets.dogmatic.parseJSON<EntityInstance>(entryJson);
    });
}


/**
  * ============================================================================
  * 2. End-to-End Database Import / Export Scenario
  * ============================================================================
  */

describe('Example: Database Schema & Entry Import/Export', () => {
    it('exports schemas (including nested structs) and rows into an empty replica universe', () => {
        const primaryDb: Universe = multiverse.branch();
        const { str, num, bool, list, struct } = primaryDb.ets.attrib;

        const ContactInfoType = struct(
            {
                email: str,
                region: str,
            },
            'db://types/contact-info',
        );

        const RecordType = struct(
            {
                id: str,
                createdAt: num,
            },
            'db://types/record',
        );

        const UserRowType = RecordType.extend('db://types/user-row', {
            attributes: {
                username: str,
                contact: ContactInfoType,
                active: bool,
            },
        });

        const AuditLogType = RecordType.extend('db://types/audit-log', {
            attributes: {
                actorUei: primaryDb.ets.uei,
                action: str,
                targetUeis: list(primaryDb.ets.uei),
            },
        });

        // Validate incoming nested write payload with safeParse before inserting
        const incomingWrite: unknown = JSON.parse(
            '{"id":"usr-1","createdAt":1700000000,"username":"ada","contact":{"email":"ada@db.local","region":"eu-west"},"active":true}',
        );
        const writeCheck = UserRowType.safeParse(incomingWrite);
        assert.equal(writeCheck.success, true);
        if (!writeCheck.success) {
            assert.fail('Expected writeCheck to succeed');
        }

        const ada = UserRowType.instance('db://rows/users/usr-1', writeCheck.data);
        const grace = UserRowType.instance('db://rows/users/usr-2', {
            id: 'usr-2',
            createdAt: 1700000010,
            username: 'grace',
            contact: { email: 'grace@db.local', region: 'us-east' },
            active: true,
        });
        const audit = AuditLogType.instance('db://rows/audit/evt-1', {
            id: 'evt-1',
            createdAt: 1700000020,
            actorUei: ada.uei,
            action: 'GRANT_ADMIN',
            targetUeis: [grace.uei],
        });

        // Export all schemas (dependencies first) and rows into a portable JSON snapshot
        const snapshot: DatabaseSnapshot = exportSnapshot(
            [
                AuditLogType.attributes.targetUeis,
                ContactInfoType,
                RecordType,
                UserRowType,
                AuditLogType,
            ],
            [ada, grace, audit],
            1700000100,
        );
        assert.equal(snapshot.schemas.length, 5);
        assert.equal(snapshot.entries.length, 3);

        // Rehydrate both schemas and rows into a completely empty replica universe
        const replicaDb: Universe = multiverse.branch();
        const importedRows = importSnapshot(replicaDb, snapshot);

        assert.equal(importedRows.length, 3);
        assert.equal(replicaDb.has('db://types/contact-info'), true);
        assert.equal(replicaDb.has('db://types/user-row'), true);
        assert.equal(replicaDb.has('db://rows/users/usr-1'), true);
        assert.equal(replicaDb.has('db://rows/audit/evt-1'), true);

        const ReplicaRecordType = replicaDb.resolve('db://types/record') as typeof RecordType;
        const ReplicaUserRowType = replicaDb.resolve('db://types/user-row') as typeof UserRowType;
        const ReplicaAuditLogType = replicaDb.resolve('db://types/audit-log') as typeof AuditLogType;

        const replicaAda = replicaDb.resolve('db://rows/users/usr-1') as EntityInstance;
        const replicaAudit = replicaDb.resolve('db://rows/audit/evt-1') as EntityInstance;
        assert.equal(replicaAda.instanceof(ReplicaUserRowType), true);
        assert.equal(replicaAda.instanceof(ReplicaRecordType), true);
        assert.equal(replicaAudit.instanceof(ReplicaAuditLogType), true);
        assert.equal(replicaAudit.instanceof(ReplicaRecordType), true);

        // Rehydrated nested struct schema continues enforcing nested validation
        assert.throws(
            () =>
                ReplicaUserRowType.parse({
                    id: 'usr-3',
                    createdAt: 1700000030,
                    username: 'linus',
                    contact: { email: 'linus@db.local', region: 42 },
                    active: true,
                }),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'Invalid value at "$.contact.region": expected string, got number';
            },
        );

        // Cross-row UEI reference resolves cleanly inside the replica universe
        const auditAttrs = replicaAudit.attributes as {
            readonly actorUei: ReturnType<typeof ReplicaUserRowType.instance>['uei']
        };
        assert.equal(replicaDb.resolve(formatUei(auditAttrs.actorUei)), replicaAda);
    });

    it('exports raw payloads, detects invalid writes, and guards duplicate imports', () => {
        const db: Universe = multiverse.branch();
        const { str, num, bool, list, struct } = db.ets.attrib;

        const MigrationType = struct(
            {
                version: num,
                name: str,
                applied: bool(true),
                tags: list(str),
            },
            'db://types/migration',
        );

        const rawMigration: Entity<typeof MigrationType> = {
            version: 1,
            name: 'init-users-table',
            applied: true,
            tags: ['core', 'auth'],
        };
        const exportedJson: string = MigrationType.serialize(rawMigration);
        const importedMigration = MigrationType.parseJSON(exportedJson);
        assert.deepEqual(importedMigration, rawMigration);

        const badWrite = MigrationType.safeParse({
            version: 2,
            name: 'bad-migration',
            applied: false,
            tags: ['core'],
        });
        assert.equal(badWrite.success, false);
        if (!badWrite.success) {
            assert.equal(
                badWrite.error.message,
                'Invalid value at "$.applied": expected true, got false',
            );
        }

        const m1 = MigrationType.instance('db://migrations/001', importedMigration);
        assert.throws(
            () => MigrationType.parseJSON(m1.serialize()),
            (err: unknown): boolean => {
                return err instanceof EtsError &&
                    err.message === 'UEI collision: "db://migrations/001" is already registered';
            },
        );
    });
});
