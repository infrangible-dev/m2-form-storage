/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

define([
    'jquery',
    'jquery-ui-modules/widget'
], function ($) {
    'use strict';

    const globalOptions = {
        storageName: null,
        storageKey: 'formData',
        textFields: [
            'input[type=color]',
            'input[type=date]',
            'input[type=datetime-local]',
            'input[type=email]',
            'input[type=month]',
            'input[type=number]',
            'input[type=range]',
            'input[type=search]',
            'input[type=tel]',
            'input[type=time]',
            'input[type=text]',
            'input[type=url]',
            'input[type=week]',
            'textarea'
        ],
        checkboxFields: [
            'input[type=checkbox]'
        ],
        radioFields: [
            'input[type=radio]'
        ],
        selectFields: [
            'select'
        ],
        excludedFields: [
            'input[type=password]'
        ]
    };

    // $.widget() returns the constructor, which is $.infrangible.formStorage
    return $.widget('infrangible.formStorage', {
        options: globalOptions,

        _create: function () {
            const self = this;

            if (!self.options.storageName) {
                self.options.storageName = self.element.attr('name') || self.element.attr('id') || null;
            }

            if (!self.options.storageName) {
                console.warn('Form storage needs a storage name, a form name or a form id');

                return;
            }

            self.removeExcludedData();
            self.restore(self.element);

            self._on({
                input: function (event) {
                    self.saveField($(event.target));
                },
                change: function (event) {
                    self.saveField($(event.target));
                }
            });

            if (typeof MutationObserver !== 'undefined') {
                self.observer = new MutationObserver(function (mutations) {
                    $.each(mutations, function (index, mutation) {
                        $.each(mutation.addedNodes, function (nodeIndex, node) {
                            if (node.nodeType === Node.ELEMENT_NODE) {
                                self.restore($(node));
                            }
                        });
                    });
                });

                self.observer.observe(self.element[0], {
                    childList: true,
                    subtree: true
                });
            }
        },

        _destroy: function () {
            if (this.observer) {
                this.observer.disconnect();
            }
        },

        /**
         * Returns the type of the field for storing, or null if it is not stored. Fields without name are not stored
         * either, the callers check the name.
         *
         * @param {jQuery} field
         * @returns {string|null}
         */
        getFieldType: function (field) {
            if (field.is(this.options.excludedFields.join(','))) {
                return null;
            }

            if (field.is(this.options.textFields.join(','))) {
                return 'text';
            }

            if (field.is(this.options.checkboxFields.join(','))) {
                return 'checkbox';
            }

            if (field.is(this.options.radioFields.join(','))) {
                return 'radio';
            }

            if (field.is(this.options.selectFields.join(','))) {
                return 'select';
            }

            return null;
        },

        /**
         * Returns the stored fields within the container, including the container itself.
         *
         * @param {jQuery} container
         * @returns {jQuery}
         */
        findFields: function (container) {
            return container.find('input, textarea, select').addBack('input, textarea, select');
        },

        /**
         * Checkboxes whose name ends with [] form a group whose checked values are stored as a list.
         *
         * @param {string} fieldName
         * @returns {boolean}
         */
        isCheckboxGroup: function (fieldName) {
            return /\[]$/.test(fieldName);
        },

        saveField: function (field) {
            const fieldName = field.attr('name'),
                fieldType = fieldName ? this.getFieldType(field) : null;

            if (fieldType === null || this.restoring) {
                return;
            }

            if (fieldType === 'checkbox') {
                if (this.isCheckboxGroup(fieldName)) {
                    this.saveFieldData(fieldName, this.element.find('input[type=checkbox]').filter(function () {
                        return $(this).attr('name') === fieldName && $(this).is(':checked');
                    }).map(function () {
                        return $(this).val();
                    }).get());
                } else {
                    this.saveFieldData(fieldName, field.is(':checked') ? 1 : 0);
                }
            } else if (fieldType === 'radio') {
                if (field.is(':checked')) {
                    this.saveFieldData(fieldName, field.val());
                }
            } else {
                this.saveFieldData(fieldName, field.val());
            }
        },

        /**
         * Restores the stored values of the fields within the container. The change events of the restored fields
         * are not stored again, so that restoring one checkbox of a group keeps the stored values of the others.
         *
         * @param {jQuery} container
         */
        restore: function (container) {
            const self = this;

            self.restoring = true;

            try {
                self.findFields(container).each(function () {
                    self.restoreField($(this));
                });
            } finally {
                self.restoring = false;
            }
        },

        restoreField: function (field) {
            const fieldName = field.attr('name'),
                fieldType = fieldName ? this.getFieldType(field) : null,
                fieldValue = fieldType === null ? null : this.getFieldData(fieldName);
            let checked;

            if (fieldValue === null) {
                return;
            }

            if (fieldType === 'checkbox') {
                checked = Array.isArray(fieldValue) ? fieldValue.indexOf(field.val()) !== -1 : fieldValue === 1;

                if (field.prop('checked') !== checked) {
                    field.prop('checked', checked).trigger('change');
                }
            } else if (fieldType === 'radio') {
                if (String(fieldValue) === field.val() && !field.prop('checked')) {
                    field.prop('checked', true).trigger('change');
                }
            } else {
                field.val(fieldValue).trigger('input').trigger('change');
            }
        },

        /**
         * Removes stored values of excluded fields, for example passwords stored by version 1.
         */
        removeExcludedData: function () {
            const self = this,
                formData = self.getFormData();
            let changed = false;

            self.element.find(self.options.excludedFields.join(',')).each(function () {
                const fieldName = $(this).attr('name');

                if (fieldName && Object.prototype.hasOwnProperty.call(formData, fieldName)) {
                    delete formData[fieldName];
                    changed = true;
                }
            });

            if (changed) {
                self.saveFormData(formData);
            }
        },

        getStorageData: function () {
            let storageData = null;

            try {
                storageData = JSON.parse(window.localStorage.getItem(this.options.storageKey) || '{}');
            } catch (exception) {
                // the broken data is replaced when the next entry is stored
                if (!this.readFailed) {
                    console.warn('Could not read the stored form data: ' + exception);
                    this.readFailed = true;
                }
            }

            return storageData !== null && typeof storageData === 'object' ? storageData : {};
        },

        saveStorageData: function (storageData) {
            try {
                window.localStorage.setItem(this.options.storageKey, JSON.stringify(storageData));
            } catch (exception) {
                console.warn('Could not store the form data: ' + exception);
            }
        },

        getFormData: function () {
            const storageData = this.getStorageData(),
                formData = storageData[this.options.storageName];

            return formData !== null && typeof formData === 'object' ? formData : {};
        },

        saveFormData: function (formData) {
            const storageData = this.getStorageData();

            storageData[this.options.storageName] = formData;

            this.saveStorageData(storageData);
        },

        getFieldData: function (fieldName) {
            const formData = this.getFormData();

            return Object.prototype.hasOwnProperty.call(formData, fieldName) ? formData[fieldName] : null;
        },

        saveFieldData: function (fieldName, fieldValue) {
            const formData = this.getFormData();

            formData[fieldName] = fieldValue;

            this.saveFormData(formData);
        }
    });
});
