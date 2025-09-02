# Product Requirements Document (PRD)

## Project: AI Workflow Job Queue & Real-Time UI

### Overview

Our AI content generation currently blocks the UI for 30+ seconds. We
need a job queue system with centralized state management and real-time
UI components to handle multi-brand AI workflows effectively.

------------------------------------------------------------------------

## Goals

-   Decouple long-running AI jobs from the UI.
-   Provide progress tracking and retry logic for AI workflows.
-   Enable multi-tenant brand context (Brand1, Brand2, Brand3).
-   Support 4 job types:
    -   Text Generation
    -   Image Generation
    -   Video Generation
    -   Model Fine-tuning
-   Provide real-time job updates in the UI with cancel/retry
    capabilities.
-   Webhook callbacks for model fine-tuning completion.

------------------------------------------------------------------------

## Assumptions

-   Node.js backend with BullMQ and Redis as the job queue.
-   React frontend with Redux Toolkit for state management.
-   Server-Sent Events (SSE) for real-time updates (WebSocket optional
    later).
-   Each job contains metadata: type, brand, payload, priority.
-   Webhooks are called on job completion for fine-tuning tasks.

------------------------------------------------------------------------

## Functional Requirements

### 1. Job Queue System (Backend)

-   Queue system using **BullMQ** connected to Redis.
-   API Endpoints:
    -   `POST /jobs` → Create job (type, brand, payload).
    -   `GET /jobs/:type/:id` → Fetch job status & progress.
    -   `POST /jobs/cancel` → Cancel job.
    -   `POST /jobs/retry` → Retry failed job.
-   Features:
    -   Retry logic (3 attempts, exponential backoff).
    -   Progress updates via events.
    -   Webhook callback for fine-tuning jobs.

### 2. State Management (Frontend)

-   Centralized store using **Redux Toolkit**.
-   Features:
    -   Brand context (multi-tenant).
    -   Optimistic UI updates with rollback support.
    -   Middleware to handle SSE events and API calls.
    -   Store job states: pending, processing, completed, failed,
        cancelled.

### 3. Real-Time UI Components (Frontend)

-   React components to display job progress.
-   SSE client with auto-reconnect + backoff.
-   Cancel & Retry buttons integrated with backend API.
-   Graceful handling of connection drops.
-   Job list filtered by brand and type.

------------------------------------------------------------------------

## Non-Functional Requirements

-   **Scalability**: Support thousands of jobs across multiple brands.
-   **Security**: Input validation (Zod), rate-limiting, CORS, HTTPS.
-   **Resilience**: Auto-reconnect on SSE failures, retries for
    transient job errors.
-   **Observability**: Logs and monitoring for queue and worker health.

------------------------------------------------------------------------

## Deliverables

1.  **Backend**
    -   Node.js + Express server with BullMQ queues.
    -   Worker scripts for each job type.
    -   API with validation and error handling.
2.  **Frontend**
    -   Redux Toolkit store for brands + jobs.
    -   React job progress component with SSE integration.
    -   Optimistic cancel/retry handling.
3.  **Integration**
    -   End-to-end working demo.
    -   Docker Compose setup for Redis + backend.
    -   README with setup and usage instructions.

------------------------------------------------------------------------

## Timeline Estimate

-   Backend (Job Queue): 8--12 hours
-   State Management: 10--14 hours
-   Real-time UI: 8--12 hours
-   Integration & Testing: 4--6 hours

**Total: 30--44 hours (\~4--5 working days)**

------------------------------------------------------------------------

## Success Metrics

-   Jobs no longer block the UI.
-   Real-time progress visible in frontend.
-   Cancel/retry actions work reliably.
-   Fine-tune webhook fires and logs correctly.
-   Multi-brand workflows are supported without race conditions.
