/**
 * Saves the entries of the configured forms in the browser and restores them, in Hyvä themes.
 *
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'formData',
        TEXT_TYPES = [
            'color', 'date', 'datetime-local', 'email', 'month', 'number', 'range', 'search', 'tel', 'text', 'textarea',
            'time', 'url', 'week'
        ],
        forms = JSON.parse(document.currentScript.dataset.formStorage);

    /**
     * Returns the stored entries of all forms.
     *
     * @return {Object}
     */
    function readStorage() {
        let data = null;

        try {
            data = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '{}');
        } catch (exception) {
            // the broken data is replaced when the next entry is stored
            console.warn('Could not read the stored form data: ' + exception);
        }

        return data !== null && typeof data === 'object' ? data : {};
    }

    /**
     * Returns the stored entries of a form.
     *
     * @param {String} storageName
     *
     * @return {Object}
     */
    function readForm(storageName) {
        const data = readStorage()[storageName];

        return data !== null && typeof data === 'object' ? data : {};
    }

    /**
     * Stores the entries of a form.
     *
     * @param {String} storageName
     * @param {Object} entries
     */
    function writeForm(storageName, entries) {
        try {
            window.localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(Object.assign(readStorage(), {[storageName]: entries}))
            );
        } catch (exception) {
            console.warn('Could not store the form data: ' + exception);
        }
    }

    /**
     * Returns the value of a field to store.
     *
     * @param {HTMLFormElement} form
     * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} field
     *
     * @return {String|Number|String[]|undefined} undefined if nothing is stored
     */
    function getValue(form, field) {
        if (field.type === 'checkbox') {
            // checkboxes whose name ends with [] form a group, whose checked values are stored
            return field.name.endsWith('[]') ? Array.from(form.querySelectorAll('input[type="checkbox"]')).filter(
                (checkbox) => checkbox.name === field.name && checkbox.checked
            ).map((checkbox) => checkbox.value) : Number(field.checked);
        }

        if (field.type === 'select-multiple') {
            return Array.from(field.selectedOptions).map((option) => option.value);
        }

        if (field.type === 'radio') {
            return field.checked ? field.value : undefined;
        }

        return field.type === 'select-one' || TEXT_TYPES.includes(field.type) ? field.value : undefined;
    }

    /**
     * Writes a stored value into a field.
     *
     * @param {HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement} field
     * @param {String|Number|String[]} value
     */
    function setValue(field, value) {
        if (field.type === 'checkbox') {
            field.checked = Array.isArray(value) ? value.includes(field.value) : value === 1;
        } else if (field.type === 'radio') {
            field.checked = field.checked || String(value) === field.value;
        } else if (field.type === 'select-multiple') {
            Array.from(field.options).forEach(function (option) {
                option.selected = Array.isArray(value) && value.includes(option.value);
            });
        } else if (field.type === 'select-one' || TEXT_TYPES.includes(field.type)) {
            field.value = value;
        }
    }

    /**
     * Saves the entries of a form from now on, and restores the stored ones.
     *
     * @param {HTMLFormElement} form
     * @param {String} storageName
     */
    function watch(form, storageName) {
        const entries = readForm(storageName);
        let isRestoring = false;

        /**
         * Restores the fields within an element.
         *
         * @param {HTMLElement} element
         */
        function restore(element) {
            const stored = readForm(storageName),
                fields = [element, ...element.querySelectorAll('input, select, textarea')].filter(
                    (field) => field.name && Object.hasOwn(stored, field.name) && getValue(form, field) !== undefined ||
                        field.type === 'radio' && Object.hasOwn(stored, field.name)
                );

            isRestoring = true;
            fields.forEach(function (field) {
                const before = JSON.stringify([field.value, field.checked]);

                setValue(field, stored[field.name]);

                if (before !== JSON.stringify([field.value, field.checked]) || field.type === 'select-multiple') {
                    ['input', 'change'].forEach((name) => field.dispatchEvent(new Event(name, {bubbles: true})));
                }
            });
            isRestoring = false;
        }

        /**
         * Stores the changed field.
         *
         * @param {Event} event
         */
        function save({target}) {
            const value = target.name && !isRestoring ? getValue(form, target) : undefined;

            if (value !== undefined) {
                writeForm(storageName, Object.assign(readForm(storageName), {[target.name]: value}));
            }
        }

        // passwords that version 1 stored
        form.querySelectorAll('input[type="password"]').forEach(function ({name}) {
            if (Object.hasOwn(entries, name)) {
                delete entries[name];
                writeForm(storageName, entries);
            }
        });

        restore(form);
        form.addEventListener('input', save);
        form.addEventListener('change', save);

        new MutationObserver((mutations) => mutations.forEach(
            ({addedNodes}) => addedNodes.forEach((node) => node.nodeType === Node.ELEMENT_NODE && restore(node))
        )).observe(form, {childList: true, subtree: true});
    }

    /**
     * Starts with the configured forms of the page.
     */
    function start() {
        Object.entries(forms).forEach(([selector, options]) => document.querySelectorAll(selector).forEach(
            function (form) {
                const storageName = options.storageName || form.getAttribute('name') || form.id;

                if (storageName) {
                    watch(form, storageName);
                } else {
                    console.warn('Form storage needs a storage name, a form name or a form id');
                }
            }
        ));
    }

    // Alpine, the library of Hyvä, adds its fields and listeners first
    // eslint-disable-next-line infrangible/known-window-properties
    if (window.Alpine) {
        start();
    } else {
        document.addEventListener('alpine:initialized', start, {once: true});
    }
}());
