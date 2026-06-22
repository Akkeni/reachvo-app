export async function getLocationFromIP(ip: string): Promise<{ country_code?: string } | null> {
  try {
    const baseUrl = process.env.IPINFO_BASE_URL || 'https://ipinfo.io';
    const token = process.env.IPINFO_TOKEN;
    const url = token ? `${baseUrl}/${ip}?token=${token}` : `${baseUrl}/${ip}/json`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error('Could not fetch location data');
    }
    
    if (response.status === 429 || response.status === 420) {
      console.warn('Rate limit exceeded for IP location service');
      return null;
    }

    const data = await response.json();
    return {
      country_code: data.country_code || data.country,
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    console.warn('Error fetching location for IP:', errMsg);
    return null;
  }
}
