<?php

declare(strict_types=1);

/**
 * @author      Andreas Knollmann
 * @copyright   Copyright (c) 2014-2026 Softwareentwicklung Andreas Knollmann
 * @license     http://www.opensource.org/licenses/mit-license.php MIT
 */

namespace Infrangible\FormStorage\Test\Unit\Block;

use Infrangible\FormStorage\Block\Forms;
use Magento\Framework\App\Config\ScopeConfigInterface;
use Magento\Framework\Serialize\Serializer\Json;
use Magento\Framework\Serialize\Serializer\JsonHexTag;
use Magento\Framework\View\Element\Template\Context;
use Magento\Framework\View\Layout\ProcessorInterface;
use Magento\Framework\View\LayoutInterface;
use Magento\Store\Model\ScopeInterface;
use PHPUnit\Framework\TestCase;

/**
 * Tests the forms that the block starts the form storage for.
 */
class FormsTest extends TestCase
{
    /**
     * Tests that no forms are returned without configuration.
     *
     * @return void
     */
    public function testGetFormsWithoutConfiguration(): void
    {
        $block = $this->createBlock(null);

        self::assertSame([], $block->getForms());
        self::assertSame('', $block->getInitScript());
    }

    /**
     * Tests that an invalid configuration value is ignored.
     *
     * @return void
     */
    public function testGetFormsWithInvalidConfiguration(): void
    {
        self::assertSame([], $this->createBlock('{invalid')->getForms());
        self::assertSame([], $this->createBlock('"text"')->getForms());
    }

    /**
     * Tests the options of the configured forms: the storage name is passed only if set, rows without selector are
     * skipped, values are trimmed.
     *
     * @return void
     */
    public function testGetForms(): void
    {
        $block = $this->createBlock(
            $this->getConfigValue(
                [
                    ['selector' => ' #contact-form ', 'storage_name' => '', 'layout_handle' => ''],
                    ['selector' => '#newsletter', 'storage_name' => ' newsletter ', 'layout_handle' => ''],
                    ['selector' => '', 'storage_name' => 'missing', 'layout_handle' => ''],
                    ['storage_name' => 'incomplete'],
                    'invalid'
                ]
            )
        );

        self::assertSame(
            [
                '#contact-form' => [],
                '#newsletter'   => ['storageName' => 'newsletter']
            ],
            $block->getForms()
        );
    }

    /**
     * Tests that forms with a layout handle are returned only on pages with that handle.
     *
     * @return void
     */
    public function testGetFormsWithLayoutHandle(): void
    {
        $block = $this->createBlock(
            $this->getConfigValue(
                [
                    ['selector' => '#contact-form', 'storage_name' => '', 'layout_handle' => 'contact_index_index'],
                    ['selector' => '#review-form', 'storage_name' => '', 'layout_handle' => 'catalog_product_view']
                ]
            ),
            ['default', 'contact_index_index']
        );

        self::assertSame(['#contact-form' => []], $block->getForms());
    }

    /**
     * Tests that the init script maps each selector to the widget with its options, with options as JSON object and
     * HTML characters escaped.
     *
     * @return void
     */
    public function testGetInitScript(): void
    {
        $block = $this->createBlock(
            $this->getConfigValue(
                [
                    ['selector' => '#contact-form', 'storage_name' => '', 'layout_handle' => ''],
                    ['selector' => 'form[name="a"]</script>', 'storage_name' => 'x<y', 'layout_handle' => '']
                ]
            )
        );

        $initScript = $block->getInitScript();

        self::assertSame(
            '{"#contact-form":{"formStorage":{}},' .
            '"form[name=\\"a\\"]\u003C\/script\u003E":{"formStorage":{"storageName":"x\u003Cy"}}}',
            $initScript
        );
        self::assertStringNotContainsString('<', $initScript);
    }

    /**
     * Returns the stored configuration value of the given rows like Magento's serialized array backend.
     *
     * @param array $rows
     *
     * @phpstan-param array<int, mixed> $rows
     *
     * @return string
     */
    private function getConfigValue(array $rows): string
    {
        $value = (new Json())->serialize($rows);
        self::assertIsString($value);

        return $value;
    }

    /**
     * Creates the block with the configured forms and the layout handles of the page.
     *
     * @param string|null $formsConfig
     * @param string[]    $handles
     *
     * @return Forms
     */
    private function createBlock(?string $formsConfig, array $handles = ['default']): Forms
    {
        $scopeConfig = $this->createStub(ScopeConfigInterface::class);
        $scopeConfig->method('getValue')->willReturnCallback(
            static fn(string $path, string $scopeType): ?string =>
                $path === Forms::CONFIG_PATH_FORMS && $scopeType === ScopeInterface::SCOPE_STORE ? $formsConfig : null
        );

        $update = $this->createStub(ProcessorInterface::class);
        $update->method('getHandles')->willReturn($handles);

        $layout = $this->createStub(LayoutInterface::class);
        $layout->method('getUpdate')->willReturn($update);

        $context = $this->createStub(Context::class);
        $context->method('getScopeConfig')->willReturn($scopeConfig);
        $context->method('getLayout')->willReturn($layout);

        return new Forms(
            $context,
            new Json(),
            new JsonHexTag()
        );
    }
}
