-- Abort if any placeholder is still referenced. Production currently has none,
-- but this keeps the migration from deleting catalog rows that shipments still use.
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM "transfers" t
        JOIN "transporters" tr ON tr."id" = t."transporter_id"
        WHERE tr."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder transporters: rail transfers still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "avia_transfers" t
        JOIN "transporters" tr ON tr."id" = t."transporter_id"
        WHERE tr."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder transporters: avia transfers still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "transfer_receivers" l
        JOIN "receivers" r ON r."id" = l."receiver_id"
        WHERE r."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder receivers: rail transfers still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "avia_transfer_receivers" l
        JOIN "receivers" r ON r."id" = l."receiver_id"
        WHERE r."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder receivers: avia transfers still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "transporter_delay_rules" d
        JOIN "receivers" r ON r."id" = d."receiver_id"
        WHERE r."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder receivers: delay rules still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "transfer_payment_receiver_shares" s
        JOIN "receivers" r ON r."id" = s."receiver_id"
        WHERE r."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder receivers: payment shares still reference them';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM "transfer_payments" p
        JOIN "receivers" r ON r."id" = p."receiver_id"
        WHERE r."is_placeholder" = true
    ) THEN
        RAISE EXCEPTION 'Cannot remove placeholder receivers: payments still reference them';
    END IF;
END $$;

DELETE FROM "transporters" WHERE "is_placeholder" = true;
DELETE FROM "receivers" WHERE "is_placeholder" = true;

ALTER TABLE "transporters" DROP COLUMN "is_placeholder";
ALTER TABLE "receivers" DROP COLUMN "is_placeholder";
