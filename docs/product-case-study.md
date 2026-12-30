# Product case study: Property Sales Assistant

## Problem and scope

Real estate sales agents need a reliable way to discover available inventory, qualify inquiries and request viewings while working with CRM records. The capstone combines Salesforce records, Flow Builder and an Agentforce assistant with a Lightning console. This is a prototype for learning and demonstration, not an operational production system.

**Primary user:** sales agent. **Secondary user:** supervisor reviewing leads and showing activity.  
**Hypothesis:** a connected workflow can reduce manual context switching and make customer preference and viewing information more consistent. This hypothesis has not been measured with live users.

## User journey and acceptance criteria

| Step | Requirement | Acceptance criterion |
| --- | --- | --- |
| Discovery | Search current inventory | Available records only; optional city, type, maximum budget and exact bedrooms combine; explicit zero is a filter; empty result is not fabricated. |
| Qualification | Capture lead preferences | Identify a unique visible lead and change only provided preferences. Rule-based completeness scoring remains distinguishable from actual purchase likelihood. |
| Request | Choose property, lead and dates | Verify available property, known lead, future start and end after start. Reject observed non-cancelled overlapping requests; preserve lead and notes. |
| Confirmation | Make state visible | Confirm a showing request only after the write succeeds; show failure or unavailable state otherwise. |
| Reporting | Trace the workflow | Inspect resulting CRM showing status in a suitable test org; the offline demo displays synthetic session records only. |

The screen and agent request paths share a read-only, boolean-returning availability checker. Its access must be restricted to approved callers and reviewed along with the surrounding record and field permissions in a test org. Requests remain unassigned to an agent unless assignment is explicitly implemented; their status is Requested. Concurrent booking integrity requires a transaction-level design and is not established by a pre-check.

## Demonstration

Use `npm run demo` to launch the standalone walkthrough at http://127.0.0.1:8000. It is intentionally separate from Salesforce and does not call an AI model, external API or customer database.

1. Filter to Riyadh apartments below SAR 850,000, then try an exact zero-bedroom filter.
2. Change the selected synthetic lead and inspect the completeness score and status.
3. Try the overlapping 10:30–11:30 request for P-101. Observe the rejected state.
4. Change the interval to 11:00–12:00, check again and explicitly confirm. Observe a new Requested record.
5. Repeat the same interval and observe that the simulated state rejects the duplicate.
6. Reload to reset the synthetic session.

## Validation and release gate

| Local evidence | What it establishes | What it does not establish |
| --- | --- | --- |
| 6 LWC Jest tests | Mocked record rendering, missing fields, loading and errors | Salesforce org integration |
| 17 offline demo tests | Deterministic filter, score and booking rules; DOM workflow | Live assistant or actual CRM writes |
| 14 XML tests | Flow metadata graph and structural regression assertions | Salesforce compile, runtime behavior, sharing or locking |

Run `npm install` and `npm run test:portfolio` with Node.js and Python 3. Do not deploy the full metadata export as-is. In a separate Salesforce Developer Org or sandbox, run a target-org validation, least-privilege test roles and end-to-end Flow/Agentforce scenarios, including duplicate/invalid leads, partial preference updates, two concurrent requests, and authorization boundaries. No live org verification was performed in this iteration.

## Proposed success measures

- **Search match accuracy:** matching returned records / returned records on a labeled test set.
- **Showing request completion:** successful Requested records / valid attempts.
- **Conflict rejection:** rejected conflicting attempts / known conflicting attempts.
- **Lead completeness:** proportion of leads with the required qualification fields.
- **Task completion time:** median elapsed time from inquiry to recorded showing request, compared with the previous workflow in controlled UAT.

These are proposed definitions, not measured business results. The original capstone's artifacts are preserved, and the later AI-assisted portfolio review is identified separately.
