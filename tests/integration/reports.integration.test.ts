import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it
} from "vitest";

import { buildApp } from "../../src/app";
import { dataSource } from "../../src/db/data-source";

describe("GET /api/v1/reports/summary", () => {
    const app = buildApp({
        logger: false
    });

    beforeAll(async () => {
        if (!dataSource.isInitialized) {
            await dataSource.initialize();
        }

        await app.ready();
    });

    afterAll(async () => {
        await app.close();

        if (dataSource.isInitialized) {
            await dataSource.destroy();
        }
    });

    it("returns exact March totals for all teams", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2025-03-01" +
                "&endDate=2025-03-31"
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            period: {
                startDate: "2025-03-01",
                endDate: "2025-03-31",
                teamId: null
            },
            currency: "USD",
            commissionCount: 9,
            totalGciCents: 5220000,
            byStatus: {
                draft: {
                    commissionCount: 2,
                    totalGciCents: 650000
                },
                pending_approval: {
                    commissionCount: 1,
                    totalGciCents: 400000
                },
                approved: {
                    commissionCount: 2,
                    totalGciCents: 930000
                },
                finalized: {
                    commissionCount: 4,
                    totalGciCents: 3240000
                }
            },
            byPartyType: {
                team_member: {
                    allocationCount: 9,
                    totalAmountCents: 2815500
                },
                external_agent: {
                    allocationCount: 5,
                    totalAmountCents: 1051000
                },
                brokerage: {
                    allocationCount: 9,
                    totalAmountCents: 1353500
                }
            }
        });
    });

    it("returns exact March totals for team Alpha", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2025-03-01" +
                "&endDate=2025-03-31" +
                "&teamId=a1a1a1a1-0000-4000-8000-000000000001"
        });

        expect(response.statusCode).toBe(200);

        const body = response.json();

        expect(body.period.teamId).toBe(
            "a1a1a1a1-0000-4000-8000-000000000001"
        );

        expect(body.commissionCount).toBe(5);
        expect(body.totalGciCents).toBe(2850000);

        expect(body.byStatus).toEqual({
            draft: {
                commissionCount: 1,
                totalGciCents: 430000
            },
            pending_approval: {
                commissionCount: 1,
                totalGciCents: 400000
            },
            approved: {
                commissionCount: 1,
                totalGciCents: 550000
            },
            finalized: {
                commissionCount: 2,
                totalGciCents: 1470000
            }
        });

        expect(body.byPartyType).toEqual({
            team_member: {
                allocationCount: 5,
                totalAmountCents: 1548500
            },
            external_agent: {
                allocationCount: 3,
                totalAmountCents: 520000
            },
            brokerage: {
                allocationCount: 5,
                totalAmountCents: 781500
            }
        });
    });

    it("returns zero for missing draft commissions in February", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2025-02-01" +
                "&endDate=2025-02-28"
        });

        expect(response.statusCode).toBe(200);

        const body = response.json();

        expect(body.commissionCount).toBe(5);
        expect(body.totalGciCents).toBe(2930000);

        expect(body.byStatus.draft).toEqual({
            commissionCount: 0,
            totalGciCents: 0
        });
    });

    it("returns all zeros for an empty period", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2030-01-01" +
                "&endDate=2030-01-31"
        });

        expect(response.statusCode).toBe(200);

        expect(response.json()).toEqual({
            period: {
                startDate: "2030-01-01",
                endDate: "2030-01-31",
                teamId: null
            },
            currency: "USD",
            commissionCount: 0,
            totalGciCents: 0,
            byStatus: {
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
            },
            byPartyType: {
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
            }
        });
    });

    it("rejects a missing end date", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2025-03-01"
        });

        expect(response.statusCode).toBe(400);

        expect(response.json()).toMatchObject({
            code: "VALIDATION_ERROR"
        });
    });

    it("rejects an invalid date range", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/reports/summary" +
                "?startDate=2025-04-01" +
                "&endDate=2025-03-01"
        });

        expect(response.statusCode).toBe(400);

        expect(response.json()).toEqual({
            code: "INVALID_DATE_RANGE",
            message: "startDate must be on or before endDate"
        });
    });
});