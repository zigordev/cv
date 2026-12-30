'use client';

import { recordInteraction } from '@zigordev/rum';
import { Alert, Button, Icon, LinkButton, TextArea, TextField } from '@zigordev/ui';
import { createCvApiClient } from 'cv-api-client';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { useFieldError } from '../../../lib/field-errors.ts';
import { contactFields, zodResolver } from '../../../lib/forms.ts';
import { Link } from '../../../lib/link.ts';
import { SidePage } from '../side-page.tsx';
import styles from './contact.module.css';

type Outcome = 'sent' | 'failed' | 'limited';

const tooMany = 429;

const contactClient = createCvApiClient({
  baseUrl: '',
  fetch: (request) => globalThis.fetch(request),
});

export interface ContactFormProps {
  readonly title: string;
  readonly crumbs: ReactNode;
}

export function ContactForm({ title, crumbs }: ContactFormProps) {
  const t = useTranslations('contact');
  const language = useLocale();
  const fieldError = useFieldError();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [early, setEarly] = useState<FormData | null>(null);
  const sent = useRef<HTMLDivElement>(null);
  const {
    register,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(contactFields),
    defaultValues: { name: '', email: '', message: '', website: '' },
  });
  const problems = Object.keys(errors).length;

  useEffect(() => {
    if (outcome === 'sent') {
      sent.current?.focus();
    }
  }, [outcome]);

  const send = handleSubmit(async (fields) => {
    setOutcome(null);
    try {
      const { response } = await contactClient.POST('/api/v1/contact-messages', {
        body: { ...fields, language },
      });
      if (response.ok) {
        recordInteraction('contact.message_sent');
        setOutcome('sent');
      } else {
        setOutcome(response.status === tooMany ? 'limited' : 'failed');
      }
    } catch {
      setOutcome('failed');
    }
  });

  const sendEarly = useEffectEvent((typed: FormData) => {
    for (const name of contactFields.keyof().options) {
      setValue(name, String(typed.get(name) ?? ''));
    }
    void send();
  });

  useEffect(() => {
    if (early !== null) {
      sendEarly(early);
    }
  }, [early]);

  if (outcome === 'sent') {
    return (
      <SidePage title={title} crumbs={crumbs}>
        <div ref={sent} className={styles.sent} tabIndex={-1}>
          <Alert tone="success" title={t('sentTitle')}>
            {t('sentText')}
          </Alert>
          <div>
            <LinkButton
              render={<Link href="/" />}
              variant="outline"
              tone="neutral"
              startIcon={<Icon name="arrow-left" />}
            >
              {t('back')}
            </LinkButton>
          </div>
        </div>
      </SidePage>
    );
  }

  return (
    <SidePage
      title={title}
      crumbs={crumbs}
      foot={
        <div className={styles.notice}>
          <p>{t('notice')}</p>
          <p>{t('object')}</p>
          <p>
            <Link href="/privacy">{t('privacy')}</Link>
          </p>
        </div>
      }
    >
      <form className={styles.form} action={setEarly} onSubmit={send} noValidate>
        {problems > 0 ? <Alert tone="danger">{t('fix', { count: problems })}</Alert> : null}
        <TextField
          label={t('name')}
          autoComplete="name"
          error={fieldError(errors.name?.message)}
          {...register('name')}
        />
        <TextField
          label={t('email')}
          type="email"
          autoComplete="email"
          spellCheck={false}
          description={t('emailHint')}
          error={fieldError(errors.email?.message)}
          {...register('email')}
        />
        <TextArea
          label={t('message')}
          rows={7}
          error={fieldError(errors.message?.message)}
          {...register('message')}
        />
        <div className={styles.trap} aria-hidden="true">
          <label>
            {t('website')}
            <input type="text" tabIndex={-1} autoComplete="off" {...register('website')} />
          </label>
        </div>
        <div>
          <Button type="submit" size="lg" loading={isSubmitting} startIcon={<Icon name="send" />}>
            {t('send')}
          </Button>
        </div>
        {outcome === 'failed' ? <Alert tone="danger">{t('failed')}</Alert> : null}
        {outcome === 'limited' ? <Alert tone="warning">{t('limited')}</Alert> : null}
      </form>
    </SidePage>
  );
}
