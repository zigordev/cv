'use client';

import { useTranslations } from 'next-intl';
import { contactLength } from './forms.ts';

export type FieldErrorText = (message: string | undefined) => string | undefined;

export function useFieldError(): FieldErrorText {
  const t = useTranslations('fields');
  return (message) => {
    switch (message) {
      case undefined:
        return undefined;
      case 'required':
        return t('required');
      case 'email':
        return t('email');
      case 'name-too-long':
        return t('tooLong', { max: contactLength.name });
      case 'email-too-long':
        return t('tooLong', { max: contactLength.email });
      case 'message-too-long':
        return t('tooLong', { max: contactLength.message });
      default:
        return t('invalid');
    }
  };
}
