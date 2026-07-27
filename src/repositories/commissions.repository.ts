import type { DataSource } from "typeorm";

import type {
    CommissionResponse,
    CommissionStatus,
    NormalizedCommissionListQuery,
    PartyType
} from "../types/reporting";

interface CountRow {
    total: string;
}

interface CommissionRow {
    id: string;
    team_id: string;
    status: CommissionStatus;
    close_date: string;
    total_cents: string;
    currency: string;
    created_at: Date | string;
    updated_at: Date | string;
    allocations: unknown;
}

interface AllocationRow {
    id: string;
    partyId: string;
    partyType: PartyType;
    percentage: string;
    amountCents: string;
}

interface SqlFilter {
    clause: string;
    values: unknown[];
}

export class CommissionsRepository {
    public constructor(
        private readonly dataSource: DataSource
    ) {}

    public async count(
        query: NormalizedCommissionListQuery
    ): Promise<number> {
        const filter = this.buildFilter(query);

        const sql = `
      SELECT COUNT(*)::text AS total
      FROM commissions c
      ${filter.clause}
    `;

        const rows = await this.dataSource.query<CountRow[]>(
            sql,
            filter.values
        );

        const total = rows[0]?.total;

        if (total === undefined) {
            throw new Error(
                "Commission count query returned no result"
            );
        }

        return this.toSafeInteger(
            total,
            "commission count"
        );
    }

    public async findMany(
        query: NormalizedCommissionListQuery
    ): Promise<CommissionResponse[]> {
        const filter = this.buildFilter(query);

        const limitParameter =
            filter.values.length + 1;

        const offsetParameter =
            filter.values.length + 2;

        // Paginate commissions before joining allocations so LIMIT/OFFSET
        // applies to commissions rather than multiplied allocation rows.
        const sql = `
      WITH paged_commissions AS (
        SELECT
          c.id,
          c.team_id,
          c.status,
          c.close_date,
          c.total_cents,
          c.currency,
          c.created_at,
          c.updated_at
        FROM commissions c
        ${filter.clause}
        ORDER BY
          c.close_date DESC,
          c.id DESC
        LIMIT $${limitParameter}
        OFFSET $${offsetParameter}
      )
      SELECT
        pc.id,
        pc.team_id,
        pc.status,
        pc.close_date::text AS close_date,
        pc.total_cents::text AS total_cents,
        pc.currency,
        pc.created_at,
        pc.updated_at,
        COALESCE(
          jsonb_agg(
            jsonb_build_object(
              'id', a.id,
              'partyId', a.party_id,
              'partyType', a.party_type,
              'percentage', a.percentage::text,
              'amountCents', a.amount_cents::text
            )
            ORDER BY
              a.created_at,
              a.id
          ) FILTER (
            WHERE a.id IS NOT NULL
          ),
          '[]'::jsonb
        ) AS allocations
      FROM paged_commissions pc
      LEFT JOIN allocations a
        ON a.commission_id = pc.id
      GROUP BY
        pc.id,
        pc.team_id,
        pc.status,
        pc.close_date,
        pc.total_cents,
        pc.currency,
        pc.created_at,
        pc.updated_at
      ORDER BY
        pc.close_date DESC,
        pc.id DESC
    `;

        const values = [
            ...filter.values,
            query.limit,
            query.offset
        ];

        const rows =
            await this.dataSource.query<CommissionRow[]>(
                sql,
                values
            );

        return rows.map((row) =>
            this.mapCommission(row)
        );
    }

    /**
     * Builds a parameterized WHERE clause from optional filters.
     * SQL expressions are controlled by the application, while user values
     * are passed separately to PostgreSQL.
     */
    private buildFilter(
        query: NormalizedCommissionListQuery
    ): SqlFilter {
        const conditions: string[] = [];
        const values: unknown[] = [];

        const addCondition = (
            expression: string,
            value: unknown
        ): void => {
            values.push(value);

            const parameter = `$${values.length}`;

            conditions.push(
                expression.replace("?", parameter)
            );
        };

        if (query.teamId !== undefined) {
            addCondition(
                "c.team_id = ?::uuid",
                query.teamId
            );
        }

        if (query.status !== undefined) {
            addCondition(
                "c.status = ?",
                query.status
            );
        }

        if (query.startDate !== undefined) {
            addCondition(
                "c.close_date >= ?::date",
                query.startDate
            );
        }

        if (query.endDate !== undefined) {
            addCondition(
                "c.close_date <= ?::date",
                query.endDate
            );
        }

        return {
            clause:
                conditions.length === 0
                    ? ""
                    : `WHERE ${conditions.join(" AND ")}`,
            values
        };
    }

    private mapCommission(
        row: CommissionRow
    ): CommissionResponse {
        const allocations =
            this.parseAllocations(row.allocations);

        return {
            id: row.id,
            teamId: row.team_id,
            status: row.status,
            closeDate: row.close_date,
            totalCents: this.toSafeInteger(
                row.total_cents,
                "commission total"
            ),
            currency: row.currency,
            createdAt: this.toIsoString(
                row.created_at
            ),
            updatedAt: this.toIsoString(
                row.updated_at
            ),
            allocations: allocations.map(
                (allocation) => ({
                    id: allocation.id,
                    partyId: allocation.partyId,
                    partyType: allocation.partyType,
                    percentage: allocation.percentage,
                    amountCents: this.toSafeInteger(
                        allocation.amountCents,
                        "allocation amount"
                    )
                })
            )
        };
    }

    private parseAllocations(
        value: unknown
    ): AllocationRow[] {
        if (!Array.isArray(value)) {
            throw new Error(
                "Unexpected allocations result from database"
            );
        }

        return value as AllocationRow[];
    }

    private toSafeInteger(
        value: string,
        fieldName: string
    ): number {
        const parsed = Number(value);

        if (!Number.isSafeInteger(parsed)) {
            throw new Error(
                `${fieldName} exceeds JavaScript's safe integer range`
            );
        }

        return parsed;
    }

    private toIsoString(
        value: Date | string
    ): string {
        const date =
            value instanceof Date
                ? value
                : new Date(value);

        if (Number.isNaN(date.getTime())) {
            throw new Error(
                "Database returned an invalid timestamp"
            );
        }

        return date.toISOString();
    }
}