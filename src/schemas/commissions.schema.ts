import { COMMISSION_STATUSES } from "../types/reporting";

export const commissionListQuerySchema = {
    type: "object",
    additionalProperties: false,
    properties: {
        teamId: {
            type: "string",
            format: "uuid"
        },
        status: {
            type: "string",
            enum: [...COMMISSION_STATUSES]
        },
        startDate: {
            type: "string",
            format: "date"
        },
        endDate: {
            type: "string",
            format: "date"
        },
        page: {
            type: "integer",
            minimum: 1,
            default: 1
        },
        limit: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 20
        }
    }
} as const;