import { SetMetadata } from '@nestjs/common';

export const FORM_KEY = 'permissions:form';

/** Binds a controller or handler to a form defined in the forms table. */
export const Form = (formKey: string) => SetMetadata(FORM_KEY, formKey);
