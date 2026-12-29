export async function api(path, options = {}) {
  const response = await fetch('/api' + path, { cache: 'no-store', ...options });
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    const reason = data?.message || 'Could not reach the booking service. Please try again.';
    const error = new Error(reason);
    error.status = response.status;
    throw error;
  }
  return data;
}
