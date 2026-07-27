# AI Tool Usage

I used ChatGPT during this assignment as a collaborative development and review tool.

## How AI was used

AI assistance was used for:

- Discussing API design alternatives and trade-offs
- Reviewing the project structure
- Drafting portions of TypeScript and SQL implementation
- Suggesting unit and integration test cases
- Debugging TypeScript and environment configuration issues
- Reviewing documentation and README structure

## Suggestions accepted and modified

Several suggestions were used as starting points and then reviewed, adapted, and tested manually. Examples include:

- The layered Route → Controller → Service → Repository structure
- Using parameterized raw SQL for reporting queries
- Paginating commissions before joining allocations
- Returning a stable zero-filled summary response
- Running integration tests against an isolated PostgreSQL database

## Suggestions rejected or changed

Some suggestions were changed after reviewing the requirements and trade-offs. Examples include:

- The project structure was changed from feature-based folders to a layered structure because it was simpler and more familiar for this service.
- A status filter was not added to the summary endpoint because the requirement emphasizes providing a breakdown across statuses.
- Additional production indexes were documented rather than added speculatively to the provided seed schema.
- Several initial tooling and TypeScript configuration suggestions were corrected after testing against the installed versions.

## Validation performed

All AI-assisted code was manually reviewed and validated through:

- TypeScript strict-mode type checking
- Manual API requests
- Unit tests
- PostgreSQL-backed integration tests
- A complete production build

I understand and can explain the code and design decisions included in this submission.