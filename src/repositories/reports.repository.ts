import type { DataSource } from "typeorm";

import type {
    PartyType,
    PartyTypeSummaryRow,
    StatusSummaryRow,
    SummaryQuery,
    CommissionStatus
} from "../types/reporting";

interface StatusDatabaseRow {
    status: CommissionStatus;
    commission_count: string;
    total_gci_cents: string;
}

interface PartyTypeDatabaseRow {
    party_type: PartyType;
    allocation_count: string;
    total_amount_cents: string;
}

interface SqlFilter {
    clause: string;
    values: unknown[];
}

export class ReportsRepository {
    public constructor(
        private readonly dataSource: DataSource
    ) {}

    public async getStatusSummaries(
        query: SummaryQuery
    ): Promise<StatusSummaryRow[]> {
        const filter = this.buildFilter(query);

        // Group by status in PostgreSQL so the service receives only the
        // aggregated rows needed to build the reporting response.
        const sql = `
      SELECT
        c.status,
        COUNT(*)::text AS commission_count,
        COALESCE(
          SUM(c.total_cents),
          0
        )::text AS total_gci_cents
      FROM commissions c
      ${filter.clause}
      GROUP BY c.status
    `;

        const rows =
            await this.dataSource.query<StatusDatabaseRow[]>(
                sql,
                filter.values
            );

        return rows.map((row) => ({
            status: row.status,
            commissionCount: this.toSafeInteger(
                row.commission_count,
                "commission count"
            ),
            totalGciCents: this.toSafeInteger(
                row.total_gci_cents,
                "total GCI"
            )
        }));
    }

    public async getPartyTypeSummaries(
        query: SummaryQuery
    ): Promise<PartyTypeSummaryRow[]> {
        const filter = this.buildFilter(query);

        // Join allocations to filtered commissions so party-type totals use
        // the same reporting period and optional team scope.
        const sql = `
      SELECT
        a.party_type,
        COUNT(*)::text AS allocation_count,
        COALESCE(
          SUM(a.amount_cents),
          0
        )::text AS total_amount_cents
      FROM allocations a
      INNER JOIN commissions c
        ON c.id = a.commission_id
      ${filter.clause}
      GROUP BY a.party_type
    `;

        const rows =
            await this.dataSource.query<PartyTypeDatabaseRow[]>(
                sql,
                filter.values
            );

        return rows.map((row) => ({
            partyType: row.party_type,
            allocationCount: this.toSafeInteger(
                row.allocation_count,
                "allocation count"
            ),
            totalAmountCents: this.toSafeInteger(
                row.total_amount_cents,
                "allocation total"
            )
        }));
    }

    /**
     * Creates the shared reporting-period filter used by both summary queries.
     */
    private buildFilter(
        query: SummaryQuery
    ): SqlFilter {
        const conditions = [
            "c.close_date >= $1::date",
            "c.close_date <= $2::date"
        ];

        const values: unknown[] = [
            query.startDate,
            query.endDate
        ];

        if (query.teamId !== undefined) {
            values.push(query.teamId);

            conditions.push(
                `c.team_id = $${values.length}::uuid`
            );
        }

        return {
            clause: `WHERE ${conditions.join(" AND ")}`,
            values
        };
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
}