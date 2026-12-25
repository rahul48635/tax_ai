#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/d03d288ccee4256742b6826498934c5cf71b292b6a644a1fb192c2ba9ceffe59/contract';
import endContract from '../../snapshots/d03d288ccee4256742b6826498934c5cf71b292b6a644a1fb192c2ba9ceffe59/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/da91794e5d46011d3d8e9b8471d364b811b52e68142f4a71f3e8223758b1b495/contract';
import startContract from '../../snapshots/da91794e5d46011d3d8e9b8471d364b811b52e68142f4a71f3e8223758b1b495/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

const { sql: db } = postgres({ contract: contractFromJson<End>(endContract) });

const OPEN = ['reading', 'working', 'review_figures', 'choose_regime', 'approve_form', 'blocked', 'failed'] as const;
const newer = db.public.Filing.as('newer');

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Filing',
        column: col('beforeLimit', 'bool', {
          notNull: true,
          default: lit(false),
          codecRef: { codecId: 'pg/bool@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Document',
        constraint: 'Document_kind_check_42c5751c',
        expression: sql`"kind" IN ('form16', 'ais', 'form26as', 'bank', 'proof')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Filing',
        constraint: 'Filing_status_check_b5304314',
        expression: sql`"status" IN ('reading', 'working', 'review_figures', 'choose_regime', 'approve_form', 'blocked', 'failed', 'submitted', 'discarded')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Filing',
        constraint: 'Filing_submitted_has_receipt_f1f545f5',
        expression: sql`status <> 'submitted' OR ("ackNumber" IS NOT NULL AND "submittedAt" IS NOT NULL)`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Profile',
        constraint: 'Profile_situations_check_518187bf',
        expression: sql`array_remove("situations", NULL) <@ '{"notResident","rent","capitalGains","business","foreign","director"}'`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'User',
        constraint: 'User_email_lowercase_9b410a78',
        expression: sql`email = lower(email)`,
      }),
      // Two requests at once could leave a person with two open returns. They all stay open: the
      // older ones are only marked, so that the limit of one skips them.
      this.dataTransform(this.endContract, 'mark-older-open-filings', {
        check: () =>
          db.public.Filing.select('id')
            .where((f, fns) =>
              fns.and(
                fns.in(f.status, [...OPEN]),
                fns.eq(f.beforeLimit, false),
                fns.exists(
                  newer.select('id').where((n, fns) =>
                    fns.and(
                      fns.eq(n.newer.userId, f.Filing.userId),
                      fns.in(n.newer.status, [...OPEN]),
                      fns.or(
                        fns.gt(n.newer.createdAt, f.Filing.createdAt),
                        fns.and(fns.eq(n.newer.createdAt, f.Filing.createdAt), fns.gt(n.newer.id, f.Filing.id)),
                      ),
                    ),
                  ),
                ),
              ),
            )
            .limit(1),
        run: () =>
          // Turns false into true, and keeps updatedAt, which would otherwise be set to a new time.
          db.public.Filing.update((f, fns) => ({
            beforeLimit: fns.eq(f.beforeLimit, false),
            updatedAt: f.updatedAt,
          })).where((f, fns) =>
            fns.and(
              fns.in(f.status, [...OPEN]),
              fns.eq(f.beforeLimit, false),
              fns.exists(
                newer.select('id').where((n, fns) =>
                  fns.and(
                    fns.eq(n.newer.userId, f.Filing.userId),
                    fns.in(n.newer.status, [...OPEN]),
                    fns.or(
                      fns.gt(n.newer.createdAt, f.Filing.createdAt),
                      fns.and(fns.eq(n.newer.createdAt, f.Filing.createdAt), fns.gt(n.newer.id, f.Filing.id)),
                    ),
                  ),
                ),
              ),
            ),
          ),
      }),
      this.createIndex({
        schema: 'public',
        table: 'Filing',
        index: 'Filing_one_open_cec76798',
        columns: ['userId'],
        extras: {
          where: sql`status NOT IN ('submitted', 'discarded') AND NOT "beforeLimit"`,
          unique: true,
        },
      }),
      this.createIndex({
        schema: 'public',
        table: 'Filing',
        index: 'Filing_one_submitted_fbb5ada4',
        columns: ['userId', 'assessmentYear'],
        extras: { where: sql`status = 'submitted'`, unique: true },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'PracticeSubmission',
        foreignKey: {
          name: 'PracticeSubmission_filingId_fkey',
          columns: ['filingId'],
          references: { schema: 'public', table: 'Filing', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
