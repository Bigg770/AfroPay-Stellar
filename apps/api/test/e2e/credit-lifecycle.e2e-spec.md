# Credit lifecycle E2E prerequisite

The current API schema and module graph contain no Project, CreditBatch, Listing, marketplace, or retirement resources, and the contracts workspace has no credit contract. The lifecycle test remains TODO until those production surfaces are added; implementing the test before them would only test a local mock rather than NestJS, Prisma, and Soroban behavior.
