# Changelog

## 2.1.0

### Added

- Hyvä themes: the entries of the configured forms are stored and restored by a script without jQuery.

## 2.0.0

### Breaking changes

- Requires Magento 2.4.6 or newer and PHP 8.1 or newer. Older versions of Magento and PHP 7.1 to 8.0 are no longer
  supported; use version 1.x for these.
- Requires `infrangible/m2-foundation` 3.0.
- Password fields are no longer stored, and values of password fields stored by version 1 are removed.
- The block method `getFormData()` was replaced by `getForms()` and `getInitScript()`; the block constructor changed.
- The script option `textareaFields` was merged into `textFields`, the new option `excludedFields` lists the fields
  that are never stored, and the methods of the script were reorganized.

### Fixed

- A stored checked checkbox was unchecked again when it was already checked on load, and a stored unchecked
  checkbox stayed checked if it was checked by default.
- Selectors and storage names from the configuration are escaped in the page.
- Fields added later inside a new container element were not restored.
- Fields without a name were stored under the name "undefined".
- Broken stored data no longer stops the script.

### Changed

- Checkboxes whose name ends with `[]` are stored as a group of checked values.
- Field changes are observed on the form, so fields added later by scripts are saved without binding them again.
- The configuration field explains its columns, and its table fits next to the field label (narrower columns).
- The texts of the configuration are translated into 24 locales.
- The module is loaded after the modules it uses.
- Checks with PHPStan level 9, the Magento coding standard, ESLint and unit tests on every push.
