// A deterministic offline reference model for the capstone's business rules.
// Not connected to Salesforce, Agentforce or real customer records.
export const DEMO_NOW = '2030-01-15T08:00:00Z';
export const properties = Object.freeze([
  {id:'P-101', name:'Al Yasmin Apartment', city:'Riyadh', type:'Apartment', price:850000, bedrooms:3, status:'Available'},
  {id:'P-102', name:'Al Malqa Studio', city:'Riyadh', type:'Apartment', price:420000, bedrooms:0, status:'Available'},
  {id:'P-103', name:'Al Narjis Villa', city:'Riyadh', type:'Villa', price:1550000, bedrooms:4, status:'Available'},
  {id:'P-104', name:'Al Rawdah Apartment', city:'Jeddah', type:'Apartment', price:650000, bedrooms:2, status:'Available'},
  {id:'P-105', name:'Al Olaya Office', city:'Riyadh', type:'Commercial', price:1200000, bedrooms:null, status:'Available'},
  {id:'P-106', name:'Al Rabie Villa', city:'Riyadh', type:'Villa', price:1100000, bedrooms:3, status:'Sold'}
].map(Object.freeze));
export const leads = Object.freeze([
  {id:'L-001', name:'Demo lead A', contactAvailable:true, maximumBudget:900000, city:'Riyadh', preferredType:'Apartment', bedrooms:3, timeline:'Within 3 months'},
  {id:'L-002', name:'Demo lead B', contactAvailable:true, maximumBudget:500000, city:'Riyadh', preferredType:null, bedrooms:0, timeline:null},
  {id:'L-003', name:'Demo lead C', contactAvailable:false, maximumBudget:null, city:null, preferredType:null, bedrooms:null, timeline:null}
].map(Object.freeze));
export const initialShowings = Object.freeze([
  {id:'S-001', propertyId:'P-101', leadId:'L-001', start:'2030-01-15T10:00:00Z', end:'2030-01-15T11:00:00Z', status:'Requested'},
  {id:'S-002', propertyId:'P-102', leadId:'L-002', start:'2030-01-15T10:00:00Z', end:'2030-01-15T11:00:00Z', status:'Cancelled'}
].map(Object.freeze));

const provided = v => v !== null && v !== undefined && v !== '';
const validNumber = v => Number.isFinite(v) && v >= 0;

export function searchProperties(records, criteria = {}) {
  const { city, type, maxPrice, bedrooms } = criteria;
  if (provided(maxPrice) && !validNumber(maxPrice)) throw new Error('Maximum price must be a non-negative number.');
  if (provided(bedrooms) && (!validNumber(bedrooms) || !Number.isInteger(bedrooms))) {
    throw new Error('Bedrooms must be a non-negative whole number.');
  }
  return records.filter(p => p.status === 'Available'
    && (!provided(city) || p.city === city)
    && (!provided(type) || p.type === type)
    && (!provided(maxPrice) || (Number.isFinite(p.price) && p.price <= maxPrice))
    && (!provided(bedrooms) || p.bedrooms === bedrooms));
}

export function scoreLead(lead) {
  const score = (lead.contactAvailable ? 20 : 0)
    + (provided(lead.maximumBudget) ? 20 : 0)
    + (provided(lead.city) ? 15 : 0)
    + (provided(lead.preferredType) ? 15 : 0)
    + (provided(lead.bedrooms) ? 10 : 0)
    + (provided(lead.timeline) ? 20 : 0);
  return { score, status: score >= 70 ? 'Qualified' : score >= 50 ? 'Warm' : 'Nurture' };
}

function timestamp(value) {
  return typeof value === 'string' && value.length ? Date.parse(value) : NaN;
}
export function overlaps(a, b) {
  return timestamp(a.start) < timestamp(b.end) && timestamp(a.end) > timestamp(b.start);
}

export function evaluateShowing({propertyId, leadId, start, end}, records, customers, existing, now = DEMO_NOW) {
  const property = records.find(p => p.id === propertyId);
  if (!property || property.status !== 'Available') return {ok:false, code:'PROPERTY_UNAVAILABLE', message:'Property not found or not available.'};
  if (!customers.some(l => l.id === leadId)) return {ok:false, code:'LEAD_REQUIRED', message:'Choose a known lead.'};
  const from = timestamp(start), to = timestamp(end), current = timestamp(now);
  if (![from, to, current].every(Number.isFinite) || from <= current || to <= from) {
    return {ok:false, code:'INVALID_TIME', message:'Choose a future start and an end after the start.'};
  }
  const conflict = existing.some(s => s.propertyId === propertyId && s.status !== 'Cancelled' && overlaps({start,end}, s));
  return conflict ? {ok:false, code:'CONFLICT', message:'This property has an overlapping showing request.'}
    : {ok:true, code:'READY', message:'No conflict detected in the offline scenario. Confirm to create a simulated request.'};
}

export function createShowing(request, existing, records = properties, customers = leads, now = DEMO_NOW) {
  const result = evaluateShowing(request, records, customers, existing, now);
  if (!result.ok) return { ...result, showings: existing };
  const nextNumber = Math.max(0, ...existing.map(s => Number(s.id.split('-')[1]) || 0)) + 1;
  const showing = {id:'S-' + String(nextNumber).padStart(3,'0'), propertyId:request.propertyId,
    leadId:request.leadId, start:request.start, end:request.end, status:'Requested'};
  return { ok:true, code:'CREATED', message:'Simulated showing request created.', showing, showings:[...existing, showing] };
}
