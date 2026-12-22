import { type CvApiClient, createCvApiClient } from 'cv-api-client';
import { headers } from 'next/headers';
import { getConfig } from './config.ts';

export async function notesApi(): Promise<CvApiClient> {
  const cookie = (await headers()).get('cookie');
  return createCvApiClient({
    baseUrl: getConfig().API_URL,
    ...(cookie === null ? {} : { headers: { cookie } }),
  });
}
