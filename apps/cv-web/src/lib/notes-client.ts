'use client';

import { createCvApiClient } from 'cv-api-client';
import createQueryHooks from 'openapi-react-query';

export const notesClient = createQueryHooks(createCvApiClient({ baseUrl: '' }));
