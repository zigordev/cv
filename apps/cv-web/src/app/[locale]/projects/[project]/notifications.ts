import type { ProjectPageTexts, ProjectPageTranslator } from './project-pages.ts';

export function notificationsTexts(t: ProjectPageTranslator): ProjectPageTexts {
  return {
    map: {
      pieces: [
        { id: 'api', icon: 'app-window', name: t('notifications.pieces.api') },
        { id: 'requests', icon: 'arrow-right', name: t('notifications.pieces.requests') },
        { id: 'answers', icon: 'arrow-left', name: t('notifications.pieces.answers') },
        { id: 'reader', icon: 'download', name: t('notifications.pieces.reader') },
        { id: 'postgres', icon: 'database', name: 'PostgreSQL' },
        { id: 'worker', icon: 'send', name: t('notifications.pieces.worker') },
        { id: 'ses', icon: 'mail', name: 'Amazon SES' },
        { id: 'firebase', icon: 'bell-ring', name: 'Firebase' },
        { id: 'rules', icon: 'list-checks', name: t('notifications.pieces.rules') },
        { id: 'phone', icon: 'smartphone', name: t('notifications.pieces.phone') },
      ],
      places: [
        { id: 'product', name: t('notifications.places.product'), pieces: ['api'] },
        { id: 'kafka', name: 'Kafka', pieces: ['requests', 'answers'] },
        {
          id: 'service',
          name: t('notifications.places.service'),
          pieces: ['reader', 'postgres', 'worker'],
        },
        { id: 'aws', name: 'AWS', pieces: ['ses'] },
        { id: 'google', name: 'Google', pieces: ['firebase'] },
        { id: 'grafana', name: 'Grafana', pieces: ['rules'] },
        { id: 'me', name: t('notifications.places.me'), pieces: ['phone'] },
      ],
      rows: [
        'api requests reader . ses .',
        '. answers postgres worker . rules',
        '. . . . firebase phone',
      ],
      flows: [
        {
          id: 'email',
          label: t('notifications.email.label'),
          title: t('notifications.email.title'),
          text: t('notifications.email.text'),
          steps: [
            { piece: 'api', text: t('notifications.email.steps.api') },
            { piece: 'requests', text: t('notifications.email.steps.requests') },
            { piece: 'reader', text: t('notifications.email.steps.reader') },
            { piece: 'postgres', text: t('notifications.email.steps.postgres') },
            { piece: 'worker', text: t('notifications.email.steps.worker') },
            { piece: 'ses', text: t('notifications.email.steps.ses') },
          ],
          note: { icon: 'lock', text: t('notifications.email.note') },
        },
        {
          id: 'push',
          label: t('notifications.push.label'),
          title: t('notifications.push.title'),
          text: t('notifications.push.text'),
          steps: [
            { piece: 'api', text: t('notifications.push.steps.api') },
            { piece: 'requests', text: t('notifications.push.steps.requests') },
            { piece: 'reader', text: t('notifications.push.steps.reader') },
            { piece: 'postgres', text: t('notifications.push.steps.postgres') },
            { piece: 'worker', text: t('notifications.push.steps.worker') },
            { piece: 'firebase', text: t('notifications.push.steps.firebase') },
          ],
          note: { icon: 'info', text: t('notifications.push.note') },
        },
        {
          id: 'answer',
          label: t('notifications.answer.label'),
          title: t('notifications.answer.title'),
          text: t('notifications.answer.text'),
          steps: [
            { piece: 'worker', text: t('notifications.answer.steps.worker') },
            { piece: 'postgres', text: t('notifications.answer.steps.postgres') },
            { piece: 'answers', text: t('notifications.answer.steps.answers') },
            { piece: 'api', text: t('notifications.answer.steps.api') },
          ],
          note: { icon: 'info', text: t('notifications.answer.note') },
        },
        {
          id: 'failure',
          label: t('notifications.failure.label'),
          title: t('notifications.failure.title'),
          text: t('notifications.failure.text'),
          steps: [
            { piece: 'worker', text: t('notifications.failure.steps.worker') },
            { piece: 'postgres', text: t('notifications.failure.steps.postgres') },
            { piece: 'answers', text: t('notifications.failure.steps.answers') },
            { piece: 'rules', after: ['worker'], text: t('notifications.failure.steps.rules') },
            { piece: 'phone', text: t('notifications.failure.steps.phone') },
          ],
          note: { icon: 'pause', text: t('notifications.failure.note') },
        },
      ],
    },
    choices: [
      {
        id: 'kafka',
        name: 'Kafka',
        does: t('notifications.choices.kafka.does'),
        why: t('notifications.choices.kafka.why'),
      },
      {
        id: 'outbox',
        name: 'Outbox',
        does: t('notifications.choices.outbox.does'),
        why: t('notifications.choices.outbox.why'),
      },
      {
        id: 'pgBoss',
        name: 'pg-boss',
        does: t('notifications.choices.pgBoss.does'),
        why: t('notifications.choices.pgBoss.why'),
      },
      {
        id: 'worker',
        name: t('notifications.choices.worker.name'),
        does: t('notifications.choices.worker.does'),
        why: t('notifications.choices.worker.why'),
      },
      {
        id: 'ses',
        name: 'Amazon SES',
        does: t('notifications.choices.ses.does'),
        why: t('notifications.choices.ses.why'),
      },
      {
        id: 'firebase',
        name: 'Firebase Cloud Messaging',
        does: t('notifications.choices.firebase.does'),
        why: t('notifications.choices.firebase.why'),
      },
      {
        id: 'schemas',
        name: t('notifications.choices.schemas.name'),
        does: t('notifications.choices.schemas.does'),
        why: t('notifications.choices.schemas.why'),
      },
      {
        id: 'reactEmail',
        name: 'React Email',
        does: t('notifications.choices.reactEmail.does'),
        why: t('notifications.choices.reactEmail.why'),
      },
      {
        id: 'cleanUp',
        name: t('notifications.choices.cleanUp.name'),
        does: t('notifications.choices.cleanUp.does'),
        why: t('notifications.choices.cleanUp.why'),
      },
      {
        id: 'alerts',
        name: t('notifications.choices.alerts.name'),
        does: t('notifications.choices.alerts.does'),
        why: t('notifications.choices.alerts.why'),
      },
    ],
  };
}
