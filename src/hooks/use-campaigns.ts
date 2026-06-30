import { useEffect, useState } from 'react';

export function useCampaigns() {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCampaigns = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/campaigns');
      const data = await res.json();
      if (data.success) {
        setCampaigns(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch campaigns');
      }
    } catch (err) {
      setError('An error occurred while fetching campaigns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCampaigns();
  }, []);

  return { campaigns, loading, error, mutate: fetchCampaigns };
}

export function useCampaignSteps(campaignId: string | null) {
  const [steps, setSteps] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchSteps = async () => {
    if (!campaignId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/steps`);
      const data = await res.json();
      if (data.success) {
        setSteps(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch steps');
      }
    } catch (err) {
      setError('An error occurred while fetching steps');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSteps();
  }, [campaignId]);

  return { steps, loading, error, mutate: fetchSteps };
}

export function useCampaignRecipients(campaignId: string | null, search: string = '') {
  const [recipients, setRecipients] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchRecipients = async () => {
    if (!campaignId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/recipients?search=${encodeURIComponent(search)}`);
      const data = await res.json();
      if (data.success) {
        setRecipients(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch recipients');
      }
    } catch (err) {
      setError('An error occurred while fetching recipients');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecipients();
  }, [campaignId, search]);

  return { recipients, loading, error, mutate: fetchRecipients };
}

export function useSchedules() {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/campaigns/schedules/all');
      const data = await res.json();
      if (data.success) {
        setSchedules(data.data || []);
      } else {
        setError(data.error || 'Failed to fetch schedules');
      }
    } catch (err) {
      setError('An error occurred while fetching schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, []);

  return { schedules, loading, error, mutate: fetchSchedules };
}
