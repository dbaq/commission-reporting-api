import {
    describe,
    expect,
    it,
    vi
} from "vitest";

import { ReportsService } from "../../src/services/reports.service";
import type {
    SummaryReader
} from "../../src/types/reporting";

describe("ReportsService", () => {
    it("builds overall totals and complete breakdowns", async () => {
        const reader: SummaryReader = {
            getStatusSummaries: vi.fn().mockResolvedValue([
                {
                    status: "draft",
                    commissionCount: 2,
                    totalGciCents: 650000
                },
                {
                    status: "approved",
                    commissionCount: 2,
                    totalGciCents: 930000
                },
                {
                    status: "finalized",
                    commissionCount: 4,
                    totalGciCents: 3240000
                },
                {
                    status: "pending_approval",
                    commissionCount: 1,
                    totalGciCents: 400000
                }
            ]),
            getPartyTypeSummaries: vi.fn().mockResolvedValue([
                {
                    partyType: "team_member",
                    allocationCount: 9,
                    totalAmountCents: 2815500
                },
                {
                    partyType: "external_agent",
                    allocationCount: 5,
                    totalAmountCents: 1051000
                },
                {
                    partyType: "brokerage",
                    allocationCount: 9,
                    totalAmountCents: 1353500
                }
            ])
        };

        const service = new ReportsService(reader);

        const result = await service.getSummary({
            startDate: "2025-03-01",
            endDate: "2025-03-31"
        });

        expect(result.commissionCount).toBe(9);
        expect(result.totalGciCents).toBe(5220000);

        expect(result.byStatus.finalized).toEqual({
            commissionCount: 4,
            totalGciCents: 3240000
        });

        expect(result.byPartyType.external_agent).toEqual({
            allocationCount: 5,
            totalAmountCents: 1051000
        });
    });

    it("fills missing statuses and party types with zeros", async () => {
        const reader: SummaryReader = {
            getStatusSummaries: vi.fn().mockResolvedValue([
                {
                    status: "approved",
                    commissionCount: 2,
                    totalGciCents: 1000000
                }
            ]),
            getPartyTypeSummaries: vi.fn().mockResolvedValue([
                {
                    partyType: "team_member",
                    allocationCount: 2,
                    totalAmountCents: 700000
                }
            ])
        };

        const service = new ReportsService(reader);

        const result = await service.getSummary({
            startDate: "2025-02-01",
            endDate: "2025-02-28"
        });

        expect(result.byStatus.draft).toEqual({
            commissionCount: 0,
            totalGciCents: 0
        });

        expect(result.byStatus.approved).toEqual({
            commissionCount: 2,
            totalGciCents: 1000000
        });

        expect(result.byPartyType.external_agent).toEqual({
            allocationCount: 0,
            totalAmountCents: 0
        });

        expect(result.byPartyType.brokerage).toEqual({
            allocationCount: 0,
            totalAmountCents: 0
        });
    });

    it("returns an all-zero response when repositories return no rows", async () => {
        const reader: SummaryReader = {
            getStatusSummaries: vi.fn().mockResolvedValue([]),
            getPartyTypeSummaries: vi.fn().mockResolvedValue([])
        };

        const service = new ReportsService(reader);

        const result = await service.getSummary({
            startDate: "2030-01-01",
            endDate: "2030-01-31"
        });

        expect(result.commissionCount).toBe(0);
        expect(result.totalGciCents).toBe(0);

        expect(result.byStatus).toEqual({
            draft: {
                commissionCount: 0,
                totalGciCents: 0
            },
            pending_approval: {
                commissionCount: 0,
                totalGciCents: 0
            },
            approved: {
                commissionCount: 0,
                totalGciCents: 0
            },
            finalized: {
                commissionCount: 0,
                totalGciCents: 0
            }
        });

        expect(result.byPartyType).toEqual({
            team_member: {
                allocationCount: 0,
                totalAmountCents: 0
            },
            external_agent: {
                allocationCount: 0,
                totalAmountCents: 0
            },
            brokerage: {
                allocationCount: 0,
                totalAmountCents: 0
            }
        });
    });

    it("includes the optional team in the reporting period", async () => {
        const reader: SummaryReader = {
            getStatusSummaries: vi.fn().mockResolvedValue([]),
            getPartyTypeSummaries: vi.fn().mockResolvedValue([])
        };

        const service = new ReportsService(reader);

        const result = await service.getSummary({
            startDate: "2025-03-01",
            endDate: "2025-03-31",
            teamId: "a1a1a1a1-0000-4000-8000-000000000001"
        });

        expect(result.period.teamId).toBe(
            "a1a1a1a1-0000-4000-8000-000000000001"
        );
    });

    it("rejects an invalid date range before querying the repository", async () => {
        const reader: SummaryReader = {
            getStatusSummaries: vi.fn(),
            getPartyTypeSummaries: vi.fn()
        };

        const service = new ReportsService(reader);

        await expect(
            service.getSummary({
                startDate: "2025-04-01",
                endDate: "2025-03-01"
            })
        ).rejects.toMatchObject({
            statusCode: 400,
            code: "INVALID_DATE_RANGE"
        });

        expect(reader.getStatusSummaries).not.toHaveBeenCalled();
        expect(reader.getPartyTypeSummaries).not.toHaveBeenCalled();
    });
});