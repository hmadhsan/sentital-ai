/**
 * App config - single source for URLs and env
 */

export const config = {
  bridgeUrl: import.meta.env.VITE_BRIDGE_URL || 'http://localhost:3001',
  chatApi: () => `${config.bridgeUrl}/api/chat`,
  fsApi: () => `${config.bridgeUrl}/api/fs`,
  commApi: () => `${config.bridgeUrl}/api/comm`,
} as const;
