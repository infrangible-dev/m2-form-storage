<?php

declare(strict_types=1);

/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

namespace Infrangible\FormStorage\Block\Adminhtml\Form\Field;

use Magento\Config\Block\System\Config\Form\Field\FieldArray\AbstractFieldArray;

/**
 * Table of the forms whose entries are stored, with one row per form.
 */
class Forms extends AbstractFieldArray
{
    /**
     * Adds the columns of the table.
     *
     * @return void
     */
    protected function _prepareToRender(): void
    {
        $this->addColumn(
            'selector',
            ['label' => __('Selector'), 'style' => 'width:160px;', 'class' => 'required-entry']
        );
        $this->addColumn(
            'storage_name',
            ['label' => __('Storage Name'), 'style' => 'width:160px;']
        );
        $this->addColumn(
            'layout_handle',
            ['label' => __('Layout Handle'), 'style' => 'width:160px;']
        );

        $this->_addAfter = false;
        $this->_addButtonLabel = __('Add Form')->render();
    }
}
