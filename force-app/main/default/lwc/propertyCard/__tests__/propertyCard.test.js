import { createElement } from '@lwc/engine-dom';
import { getRecord } from 'lightning/uiRecordApi';
import PropertyCard from 'c/propertyCard';

const record = {
    apiName: 'Property__c',
    id: 'a05000000000001AAA',
    fields: {
        Name: { value: 'Demo Apartment' },
        Price__c: { value: 850000 },
        City__c: { value: 'Riyadh' },
        Property_Type__c: { value: 'Apartment' },
        Bedrooms__c: { value: 0 },
        Bathrooms__c: { value: 2 },
        Status__c: { value: 'Available' },
        Image_URL__c: { value: null }
    }
};

const flush = () => Promise.resolve();

function mount(recordId) {
    const element = createElement('c-property-card', { is: PropertyCard });
    if (recordId) element.recordId = recordId;
    document.body.appendChild(element);
    return element;
}

function find(element, testId) {
    return element.shadowRoot.querySelector('[data-testid="' + testId + '"]');
}

describe('c-property-card', () => {
    afterEach(() => {
        while (document.body.firstChild) {
            document.body.removeChild(document.body.firstChild);
        }
    });

    it('explains that a property record is needed on non-record pages', async () => {
        const element = mount();
        await flush();
        expect(find(element, 'no-record').textContent).toContain('Open a property record');
        expect(find(element, 'details')).toBeNull();
    });

    it('shows loading while waiting for Salesforce record data', async () => {
        const element = mount(record.id);
        await flush();
        expect(find(element, 'loading')).not.toBeNull();
        expect(find(element, 'details')).toBeNull();
    });

    it('renders actual CRM data and preserves a zero bedroom count', async () => {
        const element = mount(record.id);
        getRecord.emit(record);
        await flush();
        expect(element.shadowRoot.querySelector('lightning-card').title).toBe('Demo Apartment');
        expect(find(element, 'price').textContent).toContain('850000');
        expect(find(element, 'city').textContent).toContain('Riyadh');
        expect(find(element, 'bedrooms').textContent).toMatch(/Bedrooms:\s*0/);
        expect(find(element, 'status').textContent).toContain('Available');
        expect(element.shadowRoot.querySelector('img')).toBeNull();
        expect(find(element, 'loading')).toBeNull();
    });

    it('uses a safe fallback for inaccessible or empty optional fields', async () => {
        const element = mount(record.id);
        getRecord.emit({ ...record, fields: { Name: record.fields.Name, City__c: { value: '' } } });
        await flush();
        expect(find(element, 'price').textContent).toContain('Not available');
        expect(find(element, 'city').textContent).toContain('Not available');
    });

    it('shows an accessible error and hides stale property data', async () => {
        const element = mount(record.id);
        getRecord.emit(record);
        await flush();
        getRecord.error();
        await flush();
        expect(find(element, 'error').getAttribute('role')).toBe('alert');
        expect(find(element, 'details')).toBeNull();
        expect(find(element, 'loading')).toBeNull();
    });

    it('recovers after a record error and displays an image alt description', async () => {
        const element = mount(record.id);
        getRecord.error();
        await flush();
        getRecord.emit({
            ...record,
            fields: { ...record.fields, Image_URL__c: { value: 'https://example.com/demo.jpg' } }
        });
        await flush();
        expect(find(element, 'error')).toBeNull();
        expect(find(element, 'details')).not.toBeNull();
        expect(element.shadowRoot.querySelector('img').alt).toBe('Photo of Demo Apartment');
    });
});
