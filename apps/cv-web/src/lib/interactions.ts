export const interactions = ['contact.message_sent', 'search.question_asked'] as const;

export type Interaction = (typeof interactions)[number];
