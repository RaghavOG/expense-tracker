export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    const { warmDbConnection } = await import('@/server/db');
    warmDbConnection();
  }
}
