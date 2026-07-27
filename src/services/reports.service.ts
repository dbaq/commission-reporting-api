import { AppError } from "../errors/app-error";
import {
    COMMISSION_STATUSES,
    PARTY_TYPES
} from "../types/reporting";
import type {
    PartyType,
    PartyTypeSummary,
    StatusSummary,
    SummaryQuery,
    SummaryReader,
    SummaryResponse
} from "../types/reporting";

export class ReportsService {
    public constructor(
        private readonly summaryReader: SummaryReader
    ) {}

    /**
     * Produces aggregate commission metrics for a reporting period,
     * including breakdowns by status and allocation party type.
     */
    public async getSummary(
        query: SummaryQuery
    ): Promise<SummaryResponse> {
        this.validateDateRange(query);

        const [statusRows, partyTypeRows] = await Promise.all([
            this.summaryReader.getStatusSummaries(query),
            this.summaryReader.getPartyTypeSummaries(query)
        ]);

        // Initialize every known category so periods with no matching rows
        // still return a stable response shape with zero values.
        const byStatus = this.createEmptyStatusSummary();
        const byPartyType = this.createEmptyPartyTypeSummary();

        for (const row of statusRows) {
            byStatus[row.status] = {
                commissionCount: row.commissionCount,
                totalGciCents: row.totalGciCents
            };
        }

        for (const row of partyTypeRows) {
            byPartyType[row.partyType] = {
                allocationCount: row.allocationCount,
                totalAmountCents: row.totalAmountCents
            };
        }

        const commissionCount = statusRows.reduce(
            (total, row) => total + row.commissionCount,
            0
        );

        const totalGciCents = statusRows.reduce(
            (total, row) => total + row.totalGciCents,
            0
        );

        return {
            period: {
                startDate: query.startDate,
                endDate: query.endDate,
                teamId: query.teamId ?? null
            },
            currency: "USD",
            commissionCount,
            totalGciCents,
            byStatus,
            byPartyType
        };
    }

    private validateDateRange(query: SummaryQuery): void {
        if (query.startDate > query.endDate) {
            throw new AppError(
                400,
                "INVALID_DATE_RANGE",
                "startDate must be on or before endDate"
            );
        }
    }

    private createEmptyStatusSummary(): Record<
        (typeof COMMISSION_STATUSES)[number],
        StatusSummary
    > {
        return Object.fromEntries(
            COMMISSION_STATUSES.map((status) => [
                status,
                {
                    commissionCount: 0,
                    totalGciCents: 0
                }
            ])
        ) as Record<
            (typeof COMMISSION_STATUSES)[number],
            StatusSummary
        >;
    }

    private createEmptyPartyTypeSummary(): Record<
        PartyType,
        PartyTypeSummary
    > {
        return Object.fromEntries(
            PARTY_TYPES.map((partyType) => [
                partyType,
                {
                    allocationCount: 0,
                    totalAmountCents: 0
                }
            ])
        ) as Record<PartyType, PartyTypeSummary>;
    }
}