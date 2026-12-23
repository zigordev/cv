export const interactions = [
  'contact.message_sent',
  'search.question_asked',
  'search.result_chosen',
] as const;

export type Interaction = (typeof interactions)[number];
