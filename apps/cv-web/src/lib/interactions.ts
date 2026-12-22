export const interactions = ['search.result_chosen'] as const;

export type Interaction = (typeof interactions)[number];
