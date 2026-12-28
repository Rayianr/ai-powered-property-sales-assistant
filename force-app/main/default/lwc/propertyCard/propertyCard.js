import { LightningElement, api, wire } from 'lwc';
import { getRecord, getFieldValue } from 'lightning/uiRecordApi';

import NAME_FIELD from '@salesforce/schema/Property__c.Name';
import PRICE_FIELD from '@salesforce/schema/Property__c.Price__c';
import CITY_FIELD from '@salesforce/schema/Property__c.City__c';
import TYPE_FIELD from '@salesforce/schema/Property__c.Property_Type__c';
import BEDROOMS_FIELD from '@salesforce/schema/Property__c.Bedrooms__c';
import BATHROOMS_FIELD from '@salesforce/schema/Property__c.Bathrooms__c';
import STATUS_FIELD from '@salesforce/schema/Property__c.Status__c';
import IMAGE_FIELD from '@salesforce/schema/Property__c.Image_URL__c';

const REQUIRED_FIELDS = [NAME_FIELD];
const OPTIONAL_FIELDS = [
    PRICE_FIELD,
    CITY_FIELD,
    TYPE_FIELD,
    BEDROOMS_FIELD,
    BATHROOMS_FIELD,
    STATUS_FIELD,
    IMAGE_FIELD
];

export default class PropertyCard extends LightningElement {
    @api recordId;

    @wire(getRecord, {
        recordId: '$recordId',
        fields: REQUIRED_FIELDS,
        optionalFields: OPTIONAL_FIELDS
    })
    property;

    get hasRecord() {
        return Boolean(this.recordId && this.property?.data);
    }

    get hasError() {
        return Boolean(this.recordId && this.property?.error);
    }

    get isLoading() {
        return Boolean(this.recordId && !this.hasRecord && !this.hasError);
    }

    fieldValue(field) {
        if (!this.hasRecord) return undefined;
        return getFieldValue(this.property.data, field);
    }

    displayValue(field) {
        const value = this.fieldValue(field);
        return value === null || value === undefined || value === ''
            ? 'Not available'
            : value;
    }

    get propertyName() {
        return this.fieldValue(NAME_FIELD) || 'Property details';
    }

    get price() { return this.displayValue(PRICE_FIELD); }
    get city() { return this.displayValue(CITY_FIELD); }
    get propertyType() { return this.displayValue(TYPE_FIELD); }
    get bedrooms() { return this.displayValue(BEDROOMS_FIELD); }
    get bathrooms() { return this.displayValue(BATHROOMS_FIELD); }
    get status() { return this.displayValue(STATUS_FIELD); }
    get imageUrl() { return this.fieldValue(IMAGE_FIELD); }
    get imageAlt() { return 'Photo of ' + this.propertyName; }
}
