import {
    afterAll,
    beforeAll,
    describe,
    expect,
    it
} from "vitest";

import { dataSource } from "../../src/db/data-source";

interface CountRow {
    count: number;
}

describe("test database", () => {
    beforeAll(async () => {
        if (!dataSource.isInitialized) {
            await dataSource.initialize();
        }
    });

    afterAll(async () => {
        if (dataSource.isInitialized) {
            await dataSource.destroy();
        }
    });

    it("loads the known commission seed data", async () => {
        const rows = await dataSource.query<CountRow[]>(`
      SELECT COUNT(*)::int AS count
      FROM commissions
    `);

        expect(rows).toEqual([
            {
                count: 25
            }
        ]);
    });
});