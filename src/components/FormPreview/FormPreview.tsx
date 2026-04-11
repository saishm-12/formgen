import { useFormStore } from '../../store/formStore';
import { FormRenderer } from '../../renderer/FormRenderer';

export function FormPreview() {
    const { tabs, formName, applicantCard, infoBanner } = useFormStore();

    return (
        <div className="max-w-5xl mx-auto p-6">
            <FormRenderer
                tabs={tabs}
                formName={formName}
                infoBanner={infoBanner}
                applicantCard={applicantCard}
            />
        </div>
    );
}
