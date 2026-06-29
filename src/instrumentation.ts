export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { UnipileService } = await import('@/backend/services/unipile.service');
    UnipileService.autoInitializeWebhook().catch((err) => {
      console.error('[Unipile Webhook Startup Init] Background error:', err);
    });
  }
}
