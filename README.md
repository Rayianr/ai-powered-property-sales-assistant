# AI-Powered Property Sales Assistant

A Salesforce capstone prototype for real estate sales teams, built during the AI Career Accelerator for Future Engineers (AI CAFE) program. The project connects a conversational Agentforce assistant with CRM records, Flow Builder automation, and a Lightning console.

**Status:** Capstone implementation and submitted deliverables; Salesforce metadata preserved in this repository. A live Salesforce org is not required to review the project, but is required to deploy or execute Agentforce and Flows.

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
  flows/             Six business automation flows
  flexipages/        Lightning record and app pages
  lwc/propertyCard/  Custom property display component and tests
  objects/           CRM object and field metadata
  dashboards/        Salesforce dashboard definitions
deliverables/        Capstone documentation and evidence
tasks/               Original work breakdown structure
```

## Local development and validation

Salesforce CLI authentication is not needed for local Lightning Web Component unit tests. With a compatible Node.js version installed:

```bash
npm install
npm run test:unit -- -- --runInBand
```

The Property Card suite contains six tested scenarios: missing record context, loading, record rendering (including zero values), inaccessible or empty fields, errors, and recovery. All six passed in a local Jest run; no Salesforce org was used.

For Salesforce deployment, use a separate Developer Edition or sandbox with the required Agentforce features, obtain your own credentials, and review the metadata against its feature set. This repository includes a broad export from the original training org, not a minimal, verified deployable package. Do not deploy the full export to a production org as-is. Review permissions, sharing, custom dependencies and active Flow settings first. See [Salesforce CLI documentation](https://developer.salesforce.com/tools/salesforcecli).

## Product and engineering follow-up

- Property search currently retrieves available records but declares city, price, property type and bedroom inputs without applying them as lookup filters. Apply and validate the optional filters in a suitable Salesforce test org before advertising filtered search.
- Check org sharing and permissions: the exported search flow runs in system mode without sharing. Validate that assistant actions return only records and fields the intended users are authorized to access.
- Re-test overlapping viewing requests, invalid time ranges and confirmation behavior in a Salesforce environment. Do not use real customer data for test runs.
- Measure success with proposed metrics such as property inquiry accuracy, time to schedule a viewing, lead record completeness and double-booking prevention. No production KPI results have been measured in this repository.

## Credits

Original capstone by Rayian Harboosh, through the AI CAFE program delivered by TheSmartBridge in collaboration with Salesforce and IBM SkillsBuild.
