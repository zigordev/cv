export const interactions = ['contact.message_sent', 'search.result_chosen'] as const;

export type Interaction = (typeof interactions)[number];
