export const reportsSummaryQuerySchema = {
    type: "object",
    additionalProperties: false,
    required: [
        "startDate",
        "endDate"
    ],
    properties: {
        startDate: {
            type: "string",
            format: "date"
        },
        endDate: {
            type: "string",
            format: "date"
        },
        teamId: {
            type: "string",
            format: "uuid"
        }
    }
} as const;