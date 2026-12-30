"""Offline structural regression checks. Does not compile/deploy Salesforce flows."""
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path

NS = {"sf": "http://soap.sforce.com/2006/04/metadata"}
ROOT = Path(__file__).resolve().parents[1] / "force-app/main/default/flows"
def flow(name):
    return ET.parse(ROOT / f"{name}.flow-meta.xml").getroot()
def value(el, path):
    return el.findtext("/".join("sf:" + p for p in path.split("/")), namespaces=NS)
def named(el, tag, name):
    return next(x for x in el.findall("sf:" + tag, NS) if value(x,"name")==name)
def items(el, tag, key):
    return {value(x,key):x for x in el.findall("sf:"+tag,NS)}
def left_refs(rule):
    return {value(x,"leftValueReference") for x in rule.findall("sf:conditions",NS)}

class FlowMetadataTests(unittest.TestCase):
    def test_all_local_flow_graph_targets_exist(self):
        for file in ROOT.glob("*.flow-meta.xml"):
            with self.subTest(file=file.name):
                root=ET.parse(file).getroot()
                names={value(item,"name") for item in root if value(item,"name")}
                for target in root.findall(".//sf:targetReference", NS):
                    self.assertIn(target.text,names)
    def test_search_filters_available_records(self):
        root=flow("Search_Available_Properties")
        lookup=named(root,"recordLookups","Find_Available_Properties")
        f=items(lookup,"filters","field")
        self.assertEqual(value(f["Status__c"],"value/stringValue"),"Available")
        self.assertEqual(value(lookup,"connector/targetReference"),"Loop_Properties")
    def test_search_checks_each_optional_filter_and_preserves_zero(self):
        root=flow("Search_Available_Properties")
        rule=named(named(root,"decisions","Matches_Requested_Criteria"),"rules","Matches")
        self.assertEqual(value(rule,"conditionLogic"),"(1 OR 2) AND (3 OR (4 AND 5)) AND (6 OR 7) AND (8 OR (9 AND 10))")
        expected={"CityMissing","maxPriceInput","TypeMissing","bedroomsInput",
                  "Loop_Properties.City__c","Loop_Properties.Price__c","Loop_Properties.Property_Type__c","Loop_Properties.Bedrooms__c"}
        self.assertEqual(left_refs(rule),expected)
        self.assertTrue(any(value(c,"leftValueReference")=="bedroomsInput" and value(c,"operator")=="IsNull"
                            for c in rule.findall("sf:conditions",NS)))
    def test_search_outputs_both_filtered_collections(self):
        root=flow("Search_Available_Properties")
        loop=named(root,"loops","Loop_Properties")
        self.assertEqual(value(loop,"noMoreValuesConnector/targetReference"),"Assignment_property")
        add=named(root,"assignments","Add_Matching_Property")
        item=add.find("sf:assignmentItems",NS)
        self.assertEqual(value(item,"assignToReference"),"matchingProperties")
        self.assertEqual(value(item,"operator"),"Add")
        finish=named(root,"assignments","Assignment_property").find("sf:assignmentItems",NS)
        self.assertEqual(value(finish,"assignToReference"),"foundProperties")
        self.assertEqual(value(finish,"value/elementReference"),"matchingProperties")
    def test_search_and_agent_booking_no_forced_without_sharing(self):
        for name in ["Search_Available_Properties","Create_Showing_From_Agent"]:
            self.assertEqual(value(flow(name),"runInMode"),"DefaultMode")
    def test_screen_booking_rechecks_property_and_requires_future_range(self):
        root=flow("Schedule_Property_Showing")
        screen=named(root,"screens","Showing_Details_Screen")
        self.assertEqual(value(screen,"connector/targetReference"),"Recheck_Property")
        recheck=named(root,"recordLookups","Recheck_Property")
        self.assertEqual(value(recheck,"connector/targetReference"),"Check_Property_Status")
        fields=items(screen,"fields","name")
        for field in ["Start_Date_Time","End_Date_Time"]:
            self.assertEqual(value(fields[field],"isRequired"),"true")
        decision=named(root,"decisions","Check_Property_Status")
        self.assertEqual(value(decision,"defaultConnector/targetReference"),"Invalid_Showing")
        rule=named(decision,"rules","Available")
        self.assertTrue({"Recheck_Property.Id","Recheck_Property.Status__c","Start_Date_Time","End_Date_Time","Lead_Customer.recordId"} <= left_refs(rule))
    def test_screen_and_agent_share_boolean_only_overlap_checker(self):
        helper=flow("Check_Property_Availability")
        lookup=named(helper,"recordLookups","Check_Conflicting_Showings")
        f=items(lookup,"filters","field")
        self.assertEqual(value(f["Start_Date_Time__c"],"operator"),"LessThan")
        self.assertEqual(value(f["End_Date_Time__c"],"operator"),"GreaterThan")
        self.assertEqual(value(f["Status__c"],"value/stringValue"),"Cancelled")
        self.assertEqual(value(helper,"runInMode"),"SystemModeWithoutSharing")
        outputs=[x for x in helper.findall("sf:variables",NS) if value(x,"isOutput")=="true"]
        self.assertEqual([(value(x,"name"),value(x,"dataType")) for x in outputs],[("isAvailable","Boolean")])
        self.assertEqual(value(outputs[0],"value/booleanValue"),"false")
        for file, name, decision_name, default in [
                ("Schedule_Property_Showing","Check_Existing_Showings","Is_There_a_Conflict","Show_Conflict"),
                ("Create_Showing_From_Agent","Get_Data","Check_Conflict","Def")]:
            root=flow(file)
            sub=named(root,"subflows",name)
            self.assertEqual(value(sub,"flowName"),"Check_Property_Availability")
            self.assertEqual(value(sub.find("sf:outputAssignments",NS),"name"),"isAvailable")
            d=named(root,"decisions",decision_name)
            self.assertEqual(value(d,"defaultConnector/targetReference"),default)
            self.assertEqual(value(d.find("sf:rules/sf:conditions",NS),"leftValueReference"),"propertySlotAvailable")
            self.assertEqual(value(d.find("sf:rules/sf:conditions",NS),"rightValue/booleanValue"),"true")
    def test_booking_persists_lead_and_notes_and_uses_fault_path(self):
        for file,lead,notes,fault in [
            ("Schedule_Property_Showing","Lead_Customer.recordId","Notes","Showing_Error"),
            ("Create_Showing_From_Agent","Get_Lead.Id","notes","Set_Record_Error")]:
            with self.subTest(flow=file):
                create=named(flow(file),"recordCreates","Create_Showing")
                a=items(create,"inputAssignments","field")
                self.assertEqual(value(a["Lead__c"],"value/elementReference"),lead)
                self.assertEqual(value(a["Notes__c"],"value/elementReference"),notes)
                self.assertEqual(value(a["Status__c"],"value/stringValue"),"Requested")
                self.assertEqual(value(create,"faultConnector/targetReference"),fault)
    def test_agent_booking_requires_existing_lead(self):
        root=flow("Create_Showing_From_Agent")
        rule=named(named(root,"decisions","Validate_Data"),"rules","Valid")
        self.assertTrue({"LeadEmailPresent","Get_Lead.Id","Get_Duplicate_Lead.Id","requestedStart","requestedEnd"} <= left_refs(rule))
        create=named(root,"recordCreates","Create_Showing")
        self.assertEqual(value(create,"connector/targetReference"),"Set_Success")
    def test_availability_fails_closed(self):
        root=flow("Check_Agent_Availability")
        self.assertEqual(value(root.find("sf:start",NS),"connector/targetReference"),"Validate_Input")
        d=named(root,"decisions","Validate_Input")
        self.assertEqual(value(d,"defaultConnector/targetReference"),"there_conf")
        self.assertEqual(value(named(root,"variables","isAvailable"),"value/booleanValue"),"false")
        self.assertEqual(value(named(root,"recordLookups","Check_Conflicting_Showings"),"faultConnector/targetReference"),"there_conf")
    def test_duplicate_email_checks_reject_ambiguous_matches(self):
        for file, first_lookup, decision_name, rule_name in [
                ("Create_Showing_From_Agent","Get_Lead","Validate_Data","Valid"),
                ("Update_Lead_Preferences","Get_Lead_by_Email","Validate_Effective_Budget","Validate_Effective_Budget_Yes")]:
            with self.subTest(flow=file):
                root=flow(file)
                dup=named(root,"recordLookups","Get_Duplicate_Lead")
                f=items(dup,"filters","field")
                self.assertEqual(value(f["Id"],"operator"),"NotEqualTo")
                self.assertEqual(value(f["Id"],"value/elementReference"),first_lookup+".Id")
                self.assertEqual(value(f["Email"],"value/elementReference"),"TrimmedLeadEmail")
                decision=named(root,"decisions",decision_name)
                rule=named(decision,"rules",rule_name)
                checks=items(rule,"conditions","leftValueReference")
                self.assertEqual(value(checks["Get_Duplicate_Lead.Id"],"rightValue/booleanValue"),"true")
                self.assertIn(value(decision,"defaultConnector/targetReference"),["Set_Failure","Update_Rejected"])
    def test_preference_update_uses_sparse_record_and_only_supplied_inputs(self):
        root=flow("Update_Lead_Preferences")
        update=named(root,"recordUpdates","Update_Lead_by_Email")
        self.assertEqual(value(update,"inputReference"),"leadToUpdate")
        self.assertEqual(value(update,"faultConnector/targetReference"),"Update_Error")
        self.assertEqual(value(update,"connector/targetReference"),"Update_Succeeded")
        for name in ["bedrooms","maxBudget","minBudget","preferredCity","propertyType","purchaseTimeline"]:
            d=named(root,"decisions","Has_"+name)
            rule=named(d,"rules","Has_"+name+"_Yes")
            self.assertEqual(value(rule,"connector/targetReference"),"Set_"+name)
            self.assertNotEqual(value(d,"defaultConnector/targetReference"),"Set_"+name)
        self.assertIn("MOD",value(named(root,"formulas","BedroomsValid"),"expression"))
        self.assertEqual(value(root,"runInMode"),"DefaultMode")
    def test_preference_update_checks_stored_budget_when_only_one_bound_changes(self):
        root=flow("Update_Lead_Preferences")
        rule=named(named(root,"decisions","Validate_Effective_Budget"),"rules","Validate_Effective_Budget_Yes")
        self.assertIn("13 AND 4 AND (9 OR 10)",value(rule,"conditionLogic"))
        self.assertIn("2 AND 14 AND (11 OR 12)",value(rule,"conditionLogic"))
        self.assertIn("Get_Lead_by_Email.Minimum_Budget__c",left_refs(rule))
    def test_availability_checks_active_user(self):
        root=flow("Check_Agent_Availability")
        lookup=named(root,"recordLookups","Get_Active_User")
        self.assertEqual(value(lookup,"object"),"User")
        self.assertEqual(value(items(lookup,"filters","field")["IsActive"],"value/booleanValue"),"true")
        d=named(root,"decisions","Agent_Exists")
        self.assertEqual(value(d,"defaultConnector/targetReference"),"there_conf")
if __name__ == "__main__":
    unittest.main()
