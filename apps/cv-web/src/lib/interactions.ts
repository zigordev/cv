export const interactions = [] as const;

export type Interaction = (typeof interactions)[number];
