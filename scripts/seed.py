"""
Seed ArchIQ with a realistic codebase decision history.
Commits, architectural decisions, failed experiments, tradeoffs.
"""
import asyncio, os
from dotenv import load_dotenv
load_dotenv()
import cognee

DATASET = "codebase"

DOCS = [
    """ADR-001: Database Selection — PostgreSQL over MongoDB (March 2024)
Decision: We chose PostgreSQL over MongoDB for the primary datastore.
Context: We evaluated both for 3 weeks. MongoDB felt faster to prototype with.
Reasoning: Our data has strong relational structure — users own projects, projects
have members, members have roles and permissions. MongoDB's flexible schema was
actually a liability here, not an asset. We had three incidents in week 2 where
schema inconsistency caused silent data corruption.
Performance test results: PostgreSQL handled our join-heavy queries 3x faster than
MongoDB with proper indexing. MongoDB won on write throughput but we're read-heavy.
Decision maker: Sarah Chen (Lead Architect). Approved by: Full team.
Rejected alternative: MongoDB. Reason: schema flexibility caused data integrity issues.
Do NOT revisit this decision without a compelling new reason.""",

    """Incident Report: The Great Auth Outage (April 2024)
What happened: Production went down for 47 minutes on April 12th.
Root cause: JWT tokens were being validated on every request without caching.
At 10,000 concurrent users, the crypto operations saturated the CPU entirely.
What we tried first: Horizontal scaling. Added 3 more API servers. Didn't help —
the bottleneck was CPU-bound crypto, not I/O.
Fix implemented: Redis cache for validated tokens with 15-minute TTL.
Result: CPU usage dropped from 98% to 12% at the same load.
Lesson learned: Never do expensive crypto in the hot path without caching.
Follow-up: James wrote the TokenCache middleware. Lives in /middleware/auth.py.
Future engineers: if you're touching auth, READ THIS FIRST.""",

    """Why we abandoned GraphQL (May 2024)
We spent 6 weeks building a GraphQL API. We threw it away.
The problem: our frontend team had 2 engineers. GraphQL's flexibility is valuable
when you have many clients with different data needs. We had one client.
The N+1 query problem hit us hard — without DataLoader properly configured,
every nested query became a database massacre. We had queries taking 8 seconds.
DataLoader helped but added enormous complexity for our small team to maintain.
Final straw: a junior engineer spent 4 days debugging a resolver that turned out
to be a circular dependency in the schema. REST would have been 30 minutes.
Decision: Migrate back to REST. Took 2 weeks. Worth it.
We are a REST shop. This is not up for debate until we have 5+ frontend clients.""",

    """The Microservices Mistake and Why We Went Back to Monolith (June 2024)
In May we split into 4 microservices: auth, users, projects, notifications.
By June we had deeply regretted it.
Problems encountered:
1. Network latency between services added 200-400ms to every request.
2. Distributed tracing was a full-time job to maintain.
3. Database transactions across services were impossible — we had 3 data
   consistency bugs in 6 weeks that would never happen in a monolith.
4. Deployment complexity tripled. Our 2-person DevOps team was drowning.
Decision: Re-merge into a modular monolith. Keep the service boundaries as
Python modules but run in one process. Deploy as one unit.
Result: Latency dropped by 300ms average. Deployment time halved.
This is a well-known pattern. We learned it the hard way.
Reference: "Modular Monolith" by Sam Newman. Read before proposing microservices.""",

    """Performance Investigation: Slow Dashboard (July 2024)
Symptom: Dashboard page taking 4-6 seconds to load. Users complaining.
Investigation log:
- First suspect: frontend bundle size. Checked. 280KB gzipped. Not the issue.
- Second suspect: API response time. Added timing. API was fast (120ms).
- Third suspect: Too many API calls. Dashboard made 12 separate API calls on load.
- Root cause confirmed: waterfall of sequential API calls. Each waited for previous.
Fix: Created a /api/dashboard/summary endpoint that aggregates all data in one query.
Result: Dashboard load time: 340ms. Users stopped complaining immediately.
Pattern learned: When a page is slow, count your API calls before optimising anything else.
Engineer: Marcus Webb. PR #847. Merged July 18th 2024.""",

    """Why the Notification System Was Rewritten Twice (August 2024)
First version: Simple email via SendGrid. Synchronous in the request path.
Problem: If SendGrid was slow, our API was slow. Timeouts caused request failures.
Second version: Async task queue with Celery + Redis. Better but complex.
Problem: Celery workers kept dying silently. Notifications would disappear with no error.
Monitoring was hard. Dead letter queues were not configured correctly.
Third version (current): BullMQ with proper dead letter queues, retry logic,
and Slack alerts when jobs fail. Workers are stateless Docker containers.
Lesson: Async job queues are harder than they look. Always configure:
1. Dead letter queues for failed jobs
2. Alerting when queue depth spikes
3. Idempotency keys so retries don't duplicate notifications
Current owner: Priya Sharma. Do not touch without talking to her first.""",

    """Architectural Decision: Why We Use UUIDs Not Auto-increment IDs (September 2024)
Early codebase used auto-increment integers as primary keys.
Problem discovered: IDs were predictable. A user could enumerate resources by
incrementing the ID in the URL. Security audit flagged this as IDOR vulnerability.
We had 3 endpoints that were vulnerable.
Migration to UUIDs: painful. Took 3 weeks. Required a full database migration
with zero downtime. Used the expand-and-contract pattern.
Why UUID v7 specifically: time-ordered, so database index performance is similar
to auto-increment. UUID v4 caused index fragmentation that degraded write performance.
Current standard: all new tables use UUID v7 primary keys. No exceptions.
If you're adding a new table with an integer ID, you're doing it wrong.""",
]


async def main():
    cognee.config.data_root_directory(os.getenv("DATA_ROOT_DIRECTORY"))
    cognee.config.system_root_directory(os.getenv("SYSTEM_ROOT_DIRECTORY"))

    print("🏗️  Seeding ArchIQ codebase memory...\n")
    for i, doc in enumerate(DOCS, 1):
        label = doc.split('\n')[0][:60]
        print(f"  [{i}/{len(DOCS)}] {label}…")
        await cognee.remember(doc, dataset_name=DATASET)

    print("\n✅ ArchIQ memory ready.")
    print('   Try: "Why did we choose PostgreSQL?"')
    print('   Try: "What decisions should I know before touching the auth system?"')
    print('   Try: "Why did the microservices approach fail?"')


asyncio.run(main())