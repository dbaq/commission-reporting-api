export const COMMISSION_STATUSES = [
    "draft",
    "pending_approval",
    "approved",
    "finalized"
] as const;

export type CommissionStatus =
    (typeof COMMISSION_STATUSES)[number];

export const PARTY_TYPES = [
    "team_member",
    "external_agent",
    "brokerage"
] as const;

export type PartyType =
    (typeof PARTY_TYPES)[number];

export interface CommissionReader {
    count(
        query: NormalizedCommissionListQuery
    ): Promise<number>;

    findMany(
        query: NormalizedCommissionListQuery
    ): Promise<CommissionResponse[]>;
}

export interface CommissionListQuery {
    teamId?: string;
    status?: CommissionStatus;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
}

export interface NormalizedCommissionListQuery {
    teamId?: string;
    status?: CommissionStatus;
    startDate?: string;
    endDate?: string;
    page: number;
    limit: number;
    offset: number;
}

export interface AllocationResponse {
    id: string;
    partyId: string;
    partyType: PartyType;

    /**
     * Kept as a string because PostgreSQL NUMERIC is exact,
     * while JavaScript numbers use floating-point representation.
     */
    percentage: string;

    amountCents: number;
}

export interface CommissionResponse {
    id: string;
    teamId: string;
    status: CommissionStatus;
    closeDate: string;
    totalCents: number;
    currency: string;
    createdAt: string;
    updatedAt: string;
    allocations: AllocationResponse[];
}

export interface PaginationResponse {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
}

export interface CommissionListResponse {
    data: CommissionResponse[];
    pagination: PaginationResponse;
}