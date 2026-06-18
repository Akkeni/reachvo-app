/**
 * Sanitizes error messages by redacting authorization headers, tokens, passwords, and emails
 * to prevent leaking credentials/PII into database logs.
 */
export function sanitizeLogErrorMessage(message: string | null | undefined): string {
  if (!message) return '';
  
  return message
    // Redact Bearer Tokens
    .replace(/bearer\s+[a-zA-Z0-9_\-\.]+/gi, 'Bearer [REDACTED]')
    // Redact basic auth or inline authorization parameters
    .replace(/authorization[=:\s]+[a-zA-Z0-9_\-\.\/]+/gi, 'Authorization=[REDACTED]')
    // Redact API Keys
    .replace(/api[-_]?key[=:][a-zA-Z0-9_\-\.]+/gi, 'api_key=[REDACTED]')
    // Redact passwords or access keys in query parameters or json
    .replace(/(password|token|secret|key|pass)[=:][a-zA-Z0-9_\-\.%@]+/gi, '$1=[REDACTED]')
    // Redact Email Addresses
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[EMAIL_REDACTED]')
    // Redact IP Addresses
    .replace(/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/g, '[IP_REDACTED]');
}
