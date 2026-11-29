<?php

declare(strict_types=1);

/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

namespace Infrangible\FormStorage\Block;

use Magento\Framework\Exception\LocalizedException;
use Magento\Framework\Serialize\Serializer\Json;
use Magento\Framework\Serialize\Serializer\JsonHexTag;
use Magento\Framework\View\Element\Template;
use Magento\Store\Model\ScopeInterface;

/**
 * Initializes the form storage script for the forms configured for the current page.
 */
class Forms extends Template
{
    /** Configuration path of the configured forms */
    public const CONFIG_PATH_FORMS = 'infrangible_formstorage/settings/forms';

    /**
     * @param Template\Context $context
     * @param Json             $json
     * @param JsonHexTag       $jsonHexTag
     * @param array            $data
     *
     * @phpstan-param array<string, mixed> $data
     */
    public function __construct(
        Template\Context $context,
        private readonly Json $json,
        private readonly JsonHexTag $jsonHexTag,
        array $data = []
    ) {
        parent::__construct(
            $context,
            $data
        );
    }

    /**
     * Returns the widget options of the forms configured for the current page, with the selector of the form as key.
     *
     * @return array<string, array<string, string>>
     */
    public function getForms(): array
    {
        $formsConfig = $this->_scopeConfig->getValue(
            self::CONFIG_PATH_FORMS,
            ScopeInterface::SCOPE_STORE
        );

        if (!is_string($formsConfig) || trim($formsConfig) === '') {
            return [];
        }

        try {
            $rows = $this->json->unserialize($formsConfig);
        } catch (\InvalidArgumentException) {
            return [];
        }

        if (!is_array($rows)) {
            return [];
        }

        try {
            $handles = $this->getLayout()->getUpdate()->getHandles();
        } catch (LocalizedException) {
            $handles = [];
        }

        $forms = [];

        foreach ($rows as $row) {
            if (!is_array($row)) {
                continue;
            }

            $selector = $this->getRowValue($row, 'selector');

            if ($selector === '') {
                continue;
            }

            $layoutHandle = $this->getRowValue($row, 'layout_handle');

            if ($layoutHandle !== '' && !in_array($layoutHandle, $handles, true)) {
                continue;
            }

            $options = [];

            $storageName = $this->getRowValue($row, 'storage_name');

            if ($storageName !== '') {
                $options['storageName'] = $storageName;
            }

            $forms[$selector] = $options;
        }

        return $forms;
    }

    /**
     * Returns the x-magento-init script content for the forms of the current page, or an empty string without forms.
     *
     * The options are passed as object, so that forms without options get {} instead of [].
     *
     * @return string
     */
    public function getInitScript(): string
    {
        $init = array_map(
            static fn(array $options): array => ['formStorage' => (object)$options],
            $this->getForms()
        );

        return $init === [] ? '' : $this->jsonHexTag->serialize($init);
    }

    /**
     * Returns the trimmed text of a column of a configured row, or an empty string if it is missing.
     *
     * @param array  $row
     * @param string $column
     *
     * @phpstan-param array<int|string, mixed> $row
     *
     * @return string
     */
    private function getRowValue(array $row, string $column): string
    {
        $value = $row[$column] ?? '';

        return is_string($value) ? trim($value) : '';
    }
}
