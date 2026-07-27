import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it
} from "vitest";

import { buildApp } from "../../src/app";
import { dataSource } from "../../src/db/data-source";

describe("GET /api/v1/commissions", () => {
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

    it("returns page one with exact commission IDs and allocations", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/v1/commissions?page=1&limit=2"
        });

        expect(response.statusCode).toBe(200);

        const body = response.json();

        expect(body.pagination).toEqual({
            page: 1,
            limit: 2,
            total: 25,
            totalPages: 13
        });

        expect(body.data).toHaveLength(2);

        expect(body.data[0]).toMatchObject({
            id: "10000000-0000-4000-8000-000000000025",
            teamId: "c3c3c3c3-0000-4000-8000-000000000003",
            status: "draft",
            closeDate: "2025-04-28",
            totalCents: 290000,
            currency: "USD",
            allocations: [
                {
                    id: "20000000-0025-4000-8000-000000000001",
                    partyType: "team_member",
                    percentage: "0.7000",
                    amountCents: 203000
                },
                {
                    id: "20000000-0025-4000-8000-000000000002",
                    partyType: "brokerage",
                    percentage: "0.3000",
                    amountCents: 87000
                }
            ]
        });

        expect(body.data[1].id).toBe(
            "10000000-0000-4000-8000-000000000024"
        );

        expect(body.data[1].allocations).toHaveLength(3);
    });

    it("filters March commissions for team Alpha", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/commissions" +
                "?teamId=a1a1a1a1-0000-4000-8000-000000000001" +
                "&startDate=2025-03-01" +
                "&endDate=2025-03-31"
        });

        expect(response.statusCode).toBe(200);

        const body = response.json();

        expect(body.pagination).toEqual({
            page: 1,
            limit: 20,
            total: 5,
            totalPages: 1
        });

        expect(body.data).toHaveLength(5);

        expect(
            body.data.every(
                (commission: { teamId: string }) =>
                    commission.teamId ===
                    "a1a1a1a1-0000-4000-8000-000000000001"
            )
        ).toBe(true);

        expect(body.data.map(
            (commission: { id: string }) => commission.id
        )).toEqual([
            "10000000-0000-4000-8000-000000000015",
            "10000000-0000-4000-8000-000000000014",
            "10000000-0000-4000-8000-000000000013",
            "10000000-0000-4000-8000-000000000012",
            "10000000-0000-4000-8000-000000000011"
        ]);
    });

    it("filters commissions by status", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/v1/commissions?status=draft"
        });

        expect(response.statusCode).toBe(200);

        const body = response.json();

        expect(body.pagination.total).toBe(4);
        expect(body.data).toHaveLength(4);

        expect(
            body.data.every(
                (commission: { status: string }) =>
                    commission.status === "draft"
            )
        ).toBe(true);
    });

    it("rejects an invalid date range", async () => {
        const response = await app.inject({
            method: "GET",
            url:
                "/api/v1/commissions" +
                "?startDate=2025-04-01" +
                "&endDate=2025-03-01"
        });

        expect(response.statusCode).toBe(400);

        expect(response.json()).toEqual({
            code: "INVALID_DATE_RANGE",
            message: "startDate must be on or before endDate"
        });
    });

    it("rejects an invalid limit", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/v1/commissions?limit=101"
        });

        expect(response.statusCode).toBe(400);

        expect(response.json()).toMatchObject({
            code: "VALIDATION_ERROR"
        });
    });

    it("rejects an invalid status", async () => {
        const response = await app.inject({
            method: "GET",
            url: "/api/v1/commissions?status=completed"
        });

        expect(response.statusCode).toBe(400);

        expect(response.json()).toMatchObject({
            code: "VALIDATION_ERROR"
        });
    });
});