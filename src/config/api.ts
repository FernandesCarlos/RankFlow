const LOCAL_DEVELOPMENT_API_URL = 'http://localhost:8000';

/**
 * Resolve a única URL-base usada pelos serviços mobile.
 * HTTP só é permitido em desenvolvimento local; builds de produção exigem HTTPS.
 */
export function resolveApiBaseUrl(
  configuredUrl: string | undefined,
  isDevelopment: boolean,
): string {
  const candidate = configuredUrl?.trim() || (
    isDevelopment ? LOCAL_DEVELOPMENT_API_URL : ''
  );

  if (!candidate) {
    throw new Error(
      'Configure EXPO_PUBLIC_API_URL. Builds de produção precisam de uma URL HTTPS.',
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error('EXPO_PUBLIC_API_URL não contém uma URL válida.');
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    throw new Error('EXPO_PUBLIC_API_URL deve utilizar HTTP ou HTTPS.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('Não inclua credenciais na URL da API.');
  }

  if (!isDevelopment && parsed.protocol !== 'https:') {
    throw new Error('A comunicação com a API em produção exige HTTPS.');
  }

  return parsed.toString().replace(/\/+$/, '');
}

const isDevelopmentBuild =
  typeof __DEV__ !== 'undefined'
    ? __DEV__
    : process.env.NODE_ENV !== 'production';

export const API_BASE_URL = resolveApiBaseUrl(
  process.env.EXPO_PUBLIC_API_URL,
  isDevelopmentBuild,
);
