import {
    describe,
    expect,
    it,
    vi
} from "vitest";

import { AppError } from "../../src/errors/app-error";
import { CommissionsService } from "../../src/services/commissions.service";
import type {
    CommissionReader,
    CommissionResponse
} from "../../src/types/reporting";

function createCommission(
    overrides: Partial<CommissionResponse> = {}
): CommissionResponse {
    return {
        id: "10000000-0000-4000-8000-000000000001",
        teamId: "a1a1a1a1-0000-4000-8000-000000000001",
        status: "approved",
        closeDate: "2025-03-18",
        totalCents: 550000,
        currency: "USD",
        createdAt: "2025-03-16T14:00:00.000Z",
        updatedAt: "2025-03-18T09:00:00.000Z",
        allocations: [],
        ...overrides
    };
}

describe("CommissionsService", () => {
    it("applies default pagination and calculates total pages", async () => {
        const repository: CommissionReader = {
            count: vi.fn().mockResolvedValue(25),
            findMany: vi.fn().mockResolvedValue([
                createCommission()
            ])
        };

        const service = new CommissionsService(repository);

        const result = await service.list({});

        expect(repository.count).toHaveBeenCalledWith({
            page: 1,
            limit: 20,
            offset: 0
        });

        expect(repository.findMany).toHaveBeenCalledWith({
            page: 1,
            limit: 20,
            offset: 0
        });

        expect(result.pagination).toEqual({
            page: 1,
            limit: 20,
            total: 25,
            totalPages: 2
        });

        expect(result.data).toHaveLength(1);
    });

    it("calculates the correct offset for a requested page", async () => {
        const repository: CommissionReader = {
            count: vi.fn().mockResolvedValue(0),
            findMany: vi.fn().mockResolvedValue([])
        };

        const service = new CommissionsService(repository);

        await service.list({
            page: 3,
            limit: 10
        });

        expect(repository.findMany).toHaveBeenCalledWith({
            page: 3,
            limit: 10,
            offset: 20
        });
    });

    it("passes filters to the repository", async () => {
        const repository: CommissionReader = {
            count: vi.fn().mockResolvedValue(1),
            findMany: vi.fn().mockResolvedValue([
                createCommission()
            ])
        };

        const service = new CommissionsService(repository);

        await service.list({
            teamId: "a1a1a1a1-0000-4000-8000-000000000001",
            status: "approved",
            startDate: "2025-03-01",
            endDate: "2025-03-31"
        });

        expect(repository.count).toHaveBeenCalledWith({
            teamId: "a1a1a1a1-0000-4000-8000-000000000001",
            status: "approved",
            startDate: "2025-03-01",
            endDate: "2025-03-31",
            page: 1,
            limit: 20,
            offset: 0
        });
    });

    it("returns zero total pages when there are no results", async () => {
        const repository: CommissionReader = {
            count: vi.fn().mockResolvedValue(0),
            findMany: vi.fn().mockResolvedValue([])
        };

        const service = new CommissionsService(repository);

        const result = await service.list({});

        expect(result).toEqual({
            data: [],
            pagination: {
                page: 1,
                limit: 20,
                total: 0,
                totalPages: 0
            }
        });
    });

    it("rejects an invalid date range before querying the repository", async () => {
        const repository: CommissionReader = {
            count: vi.fn(),
            findMany: vi.fn()
        };

        const service = new CommissionsService(repository);

        await expect(
            service.list({
                startDate: "2025-04-01",
                endDate: "2025-03-01"
            })
        ).rejects.toMatchObject({
            statusCode: 400,
            code: "INVALID_DATE_RANGE",
            message: "startDate must be on or before endDate"
        });

        expect(repository.count).not.toHaveBeenCalled();
        expect(repository.findMany).not.toHaveBeenCalled();
    });
});