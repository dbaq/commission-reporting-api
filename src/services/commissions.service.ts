import { AppError } from "../errors/app-error";
import type {
    CommissionReader,
    CommissionListQuery,
    CommissionListResponse,
    NormalizedCommissionListQuery
} from "../types/reporting";

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;

export class CommissionsService {
    public constructor(
        private readonly commissionsRepository: CommissionReader
    ) {}

    /**
     * Returns a paginated list of commissions matching the supplied filters.
     * The repository includes allocation breakdowns for each commission.
     */
    public async list(
        query: CommissionListQuery
    ): Promise<CommissionListResponse> {
        const normalizedQuery = this.normalizeQuery(query);

        const [total, commissions] = await Promise.all([
            this.commissionsRepository.count(normalizedQuery),
            this.commissionsRepository.findMany(normalizedQuery)
        ]);

        return {
            data: commissions,
            pagination: {
                page: normalizedQuery.page,
                limit: normalizedQuery.limit,
                total,
                totalPages:
                    total === 0
                        ? 0
                        : Math.ceil(total / normalizedQuery.limit)
            }
        };
    }

    private normalizeQuery(
        query: CommissionListQuery
    ): NormalizedCommissionListQuery {
        const page = query.page ?? DEFAULT_PAGE;
        const limit = query.limit ?? DEFAULT_LIMIT;

        if (
            query.startDate !== undefined &&
            query.endDate !== undefined &&
            query.startDate > query.endDate
        ) {
            throw new AppError(
                400,
                "INVALID_DATE_RANGE",
                "startDate must be on or before endDate"
            );
        }

        return {
            ...(query.teamId !== undefined && {
                teamId: query.teamId
            }),
            ...(query.status !== undefined && {
                status: query.status
            }),
            ...(query.startDate !== undefined && {
                startDate: query.startDate
            }),
            ...(query.endDate !== undefined && {
                endDate: query.endDate
            }),
            page,
            limit,
            offset: (page - 1) * limit
        };
    }
}