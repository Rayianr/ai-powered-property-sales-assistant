import {properties, leads, initialShowings, searchProperties, scoreLead, evaluateShowing, createShowing} from './case-model.mjs';

export function mountDemo(document) {
  const $ = id => document.getElementById(id);
  const filterForm = $('filters'), booking = $('booking');
  const propSelect = $('property'), leadSelect = $('lead'), confirm = $('confirm');
  const money = new Intl.NumberFormat('en-SA',{style:'currency',currency:'SAR',maximumFractionDigits:0});
  let showings = [...initialShowings], pending = null;
  const element = (tag, text, cls) => {
    const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className=cls; return e;
  };
  const option = (select, value, text) => {const o=element('option',text);o.value=value;select.append(o);};
  for (const p of properties.filter(p=>p.status==='Available')) option(propSelect,p.id,p.id+' · '+p.name);
  for (const l of leads) option(leadSelect,l.id,l.name);
  const get = (form,n) => form.elements.namedItem(n).value;
  const num = v => v === '' ? null : Number(v);
  const message = (id, text, state='') => {$(id).textContent=text;$(id).dataset.state=state;};
  const invalidate = () => {pending=null;confirm.disabled=true;message('booking-result','');};
  function renderCards(records) {
    $('cards').replaceChildren();
    $('result-count').textContent=records.length+' matching properties';
    if (!records.length) $('cards').append(element('p','No available properties match these criteria. Try changing the filters.','muted'));
    for (const p of records) {
      const card=element('article',undefined,'card');
      card.append(element('strong',p.name),element('span',p.id+' · '+p.city+' · '+p.type,'muted'),
        element('span',money.format(p.price),'price'),element('span',p.bedrooms===null?'Bedrooms: not applicable':'Bedrooms: '+p.bedrooms));
      const btn=element('button','Select for showing');btn.type='button';
      btn.addEventListener('click',()=>{propSelect.value=p.id;invalidate();propSelect.focus();});
      card.append(btn);$('cards').append(card);
    }
  }
  function renderLead() {
    const l=leads.find(l=>l.id===leadSelect.value), result=scoreLead(l);
    $('lead-details').replaceChildren(element('strong',result.score+'/100 · '+result.status),
      element('p','Preferred city: '+(l.city??'Not supplied')+' | Budget: '+(l.maximumBudget===null?'Not supplied':money.format(l.maximumBudget))+
      ' | Bedrooms: '+(l.bedrooms??'Not supplied')));
  }
  function renderShowings() {
    $('showings').replaceChildren();
    for (const s of showings) {
      const row=element('tr');
      for (const val of [s.id,s.propertyId,s.leadId,s.start.slice(0,16).replace('T',' '),s.end.slice(0,16).replace('T',' '),s.status]) row.append(element('td',val));
      $('showings').append(row);
    }
  }
  filterForm.addEventListener('submit',e=>{
    e.preventDefault();message('search-error','');
    try {renderCards(searchProperties(properties,{city:get(filterForm,'city'),type:get(filterForm,'type'),maxPrice:num(get(filterForm,'maxPrice')),bedrooms:num(get(filterForm,'bedrooms'))}));}
    catch(err){renderCards([]);message('search-error',err.message,'error');}
  });
  $('reset').addEventListener('click',()=>{filterForm.reset();renderCards(searchProperties(properties));message('search-error','');});
  leadSelect.addEventListener('change',()=>{renderLead();invalidate();});
  booking.addEventListener('input',invalidate);
  booking.addEventListener('change',invalidate);
  booking.addEventListener('submit',e=>{
    e.preventDefault();const start=get(booking,'start'),end=get(booking,'end');
    const request={propertyId:propSelect.value,leadId:leadSelect.value,start:start?start+'Z':'',end:end?end+'Z':''};
    const result=evaluateShowing(request,properties,leads,showings);
    pending=result.ok?request:null;confirm.disabled=!result.ok;message('booking-result',result.message,result.ok?'ready':'error');
  });
  confirm.addEventListener('click',()=>{
    if(!pending)return;
    const result=createShowing(pending,showings);showings=result.showings;
    pending=null;confirm.disabled=true;message('booking-result',result.message,result.ok?'ready':'error');
    renderShowings();
  });
  renderCards(searchProperties(properties));renderLead();renderShowings();
}
if (typeof document !== 'undefined' && document.getElementById('filters')) mountDemo(document);
