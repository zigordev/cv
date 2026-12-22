import type { FieldErrors, FieldValues, Resolver } from 'react-hook-form';
import * as z from 'zod';

z.config({ jitless: true });

export const contactLength = { name: 200, email: 254, message: 5000 } as const;

export type FieldProblem =
  'required' | 'email' | 'name-too-long' | 'email-too-long' | 'message-too-long';

const filled = z.string().trim().min(1, { error: 'required' });

export const contactFields = z.object({
  name: filled.max(contactLength.name, { error: 'name-too-long' }),
  email: filled
    .max(contactLength.email, { error: 'email-too-long' })
    .pipe(z.email({ error: 'email' })),
  message: filled.max(contactLength.message, { error: 'message-too-long' }),
  website: z.string(),
});

export type ContactValues = z.output<typeof contactFields>;

export function zodResolver<Input extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, Input>
): Resolver<Input, unknown, Output> {
  return async (values) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) {
      return { values: result.data, errors: {} };
    }
    const errors: Record<string, { type: string; message: string }> = {};
    for (const issue of result.error.issues) {
      errors[issue.path.join('.')] ??= { type: issue.code, message: issue.message };
    }
    return { values: {}, errors: errors as FieldErrors<Input> };
  };
}
