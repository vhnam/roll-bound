/** HTTP status codes the web app sends itself. Add a code when a handler first needs it. */
export const HTTP_STATUS = {
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  BAD_GATEWAY: 502,
} as const;
