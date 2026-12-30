# AI-Powered Property Sales Assistant

A Salesforce capstone prototype for real estate sales teams, built during the AI Career Accelerator for Future Engineers (AI CAFE) program. The project connects a conversational Agentforce assistant with CRM records, Flow Builder automation, and a Lightning console.

**Status:** Capstone implementation and submitted deliverables; Salesforce metadata preserved in this repository. A live Salesforce org is not required to review the project, but is required to deploy or execute Agentforce and Flows.

## Try the offline product walkthrough

The [offline demo](demo/index.html) models selected capstone workflows with synthetic records and a deterministic clock. It is **not a live Agentforce session** and makes no calls to Salesforce. To run it locally:

```bash
npm run demo
# Open http://127.0.0.1:8000 in your browser
```

Search the inventory, select a lead, test an overlapping showing request, then confirm a valid interval. See the [product case study and validation plan](docs/product-case-study.md) for the user journey, requirements and proposed metrics.

## Product overview

Real estate sales agents need to answer property questions, qualify leads and coordinate viewings without repeatedly switching between systems. The prototype brings those workflows into a common Salesforce workspace.

| User need | Implemented artifact |
| --- | --- |
| Inspect a property and its availability | Property records, record pages and the Property Card Lightning Web Component |
| Search available properties | Search Available Properties autolaunched Flow |
| Schedule a viewing | Schedule Property Showing screen Flow and Create Showing From Agent autolaunched Flow |
| Check agent availability | Check Agent Availability Flow |
| Maintain lead preferences and qualification | Update Lead Preferences Flow and Lead Qualification Before Save Flow |
| Track sales activity | Real Estate Agent Console, dashboards and custom CRM objects |

## Architecture

```mermaid
flowchart LR
    Agent[Sales agent] --> Console[Lightning agent console]
    Agent --> Assistant[Agentforce assistant]
    Console --> Card[Property Card LWC]
    Assistant --> Flows[Salesforce Flow actions]
    Console --> Flows
    Card --> CRM[(Salesforce CRM data)]
    Flows --> CRM
    CRM --> Reports[Reports and dashboard]
```

The main custom objects include `Property__c`, `Showing__c` and `Offer__c`. Leads are maintained on Salesforce's standard Lead object. The assistant is designed to work with recorded CRM data, rather than inventing property details.

## Walk through the project

1. Open the Real Estate Agent Console and review a Property record using the Property Card.
2. Ask the assistant about a known property and compare the answer to the CRM record.
3. Try an unknown property; verify it does not invent information.
4. Request a property viewing, confirm the details, and inspect the resulting Showing record.
5. Review lead preferences and the qualification score and status.

These are demo and acceptance scenarios, not current test results from a live org.

### Original capstone evidence

- [Project plan and solution architecture (PDF)](deliverables/project-plan-solution-architecture-document/01_Project_Plan_and_Solution_Architecture.pdf)
- [Salesforce application and Agentforce configuration (PDF)](deliverables/developed-salesforce-application-agentforce-configuration/02_Salesforce_App_and_Agentforce_Configuration.pdf)
- [Flow Builder implementations (PDF)](deliverables/flow-builder-implementations/03_Flow_Builder_Implementations.pdf)
- [Test plan workbook and screenshots](deliverables/test-plan-results-and-uat-summary/)
- [Final presentation](deliverables/final-project-presentation-live-demo/05_Final_Project_Presentation.pptx) · [Original demo link](deliverables/final-project-presentation-live-demo/Live%20demo)

## Repository map

```text
force-app/main/default/
  applications/      Lightning application
  bots/              Agentforce bot metadata
  flows/             Business automation flows and shared availability check
  flexipages/        Lightning record and app pages
  lwc/propertyCard/  Custom property display component and tests
  objects/           CRM object and field metadata
  dashboards/        Salesforce dashboard definitions
deliverables/        Capstone documentation and evidence
tasks/               Original work breakdown structure
demo/                Standalone synthetic-data walkthrough
tests/               Offline model, DOM and Flow metadata regression checks
docs/                Product case study and validation plan
```

## Local development and validation

Salesforce CLI authentication is not needed for local Lightning Web Component unit tests. With a compatible Node.js version installed:

```bash
npm install
npm run test:portfolio
```

The combined command runs the existing Salesforce LWC Jest tests, Node.js/JSDOM demo tests, and Python 3 XML structure checks. It does not compile Salesforce metadata or execute real Flows. The demo can run with Python 3 alone using a local static HTTP server.

For Salesforce deployment, use a separate Developer Edition or sandbox with the required Agentforce features, obtain your own credentials, and review the metadata against its feature set. This repository includes a broad export from the original training org, not a minimal, verified deployable package. Do not deploy the full export to a production org as-is. Review permissions, sharing, custom dependencies and active Flow settings first. See [Salesforce CLI documentation](https://developer.salesforce.com/tools/salesforcecli).

## Portfolio iteration

- Apply optional city, budget, property type and bedroom criteria to available-property search. Preserve both existing output collection names.
- Align screen and assistant showing requests around a common boolean-only availability check, validate the requested interval, and retain the selected lead and notes.
- Validate agent identity and lead inputs, reject ambiguous visible email matches, and update only provided preferences.
- Add accessible success, conflict and error states and a synthetic-data product walkthrough with repeatable tests.

**Verification boundary:** 6 LWC tests, 17 offline demo tests (including a DOM interaction test), and 14 metadata structure tests pass locally. These are not live Salesforce UAT, performance benchmarks or measured customer outcomes. The implementation is a review-stage prototype; access configuration, Flow compilation and concurrent booking integrity need a Salesforce test org and validation before any production deployment.

## Credits

Original capstone by Rayian Harboosh, through the AI CAFE program delivered by TheSmartBridge in collaboration with Salesforce and IBM SkillsBuild. The later portfolio hardening and offline walkthrough are an AI-assisted review iteration; the original submitted capstone evidence remains unchanged.
