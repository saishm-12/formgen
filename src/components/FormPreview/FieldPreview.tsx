/**
 * FieldPreview — standalone preview of a single field.
 *
 * Wraps RenderedField with local state management so it can be used
 * outside a full FormRenderer context (e.g. property panel live preview,
 * component gallery, or field-level testing).
 */

import { useState, useCallback } from 'react';
import type { Field } from '../../types/form';
import { RenderedField } from '../../renderer/RenderedField';
import type { FieldOverrides } from '../../engine/conditionEngine';

interface FieldPreviewProps {
    field: Field;
    initialValue?: unknown;
    overrides?: Partial<FieldOverrides>;
}

const DEFAULT_OVERRIDES: FieldOverrides = {
    visible: true,
    required: undefined,
    readonly: false,
    disabled: false,
    value: undefined,
    clearValue: false,
};

export function FieldPreview({ field, initialValue, overrides }: FieldPreviewProps) {
    const [value, setValue] = useState<unknown>(initialValue);

    const handleChange = useCallback((next: unknown) => {
        setValue(next);
    }, []);

    const merged: FieldOverrides = { ...DEFAULT_OVERRIDES, ...overrides };

    if (merged.visible === false) {
        return (
            <div className="border border-dashed border-gray-200 rounded-lg p-4 text-center text-xs text-gray-400">
                Field hidden by conditional rule
            </div>
        );
    }

    return (
        <RenderedField
            field={field}
            value={value}
            onChange={handleChange}
            overrides={merged}
            formData={{}}
        />
    );
}
