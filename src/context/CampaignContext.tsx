import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

export interface CampaignStep {
  id?: string;
  tempId?: string;
  step_type_id: string;
  delayTime?: number;
  delayUnit?: string;
  config_data?: any;
  branch?: string;
  parent_step_id?: string;
  label?: string;
  stepType?: {
    typeName: string;
    displayName: string;
    category: string;
  };
}

export interface CampaignContact {
  id: string;
  firstName: string;
  lastName?: string;
  workEmail?: string;
  company?: string;
  title?: string;
  status?: string;
}

interface CampaignContextType {
  campaignId: string | null;
  campaignName: string;
  folderId: string | null;
  selectedTags: Array<{ id?: string; name: string }>;
  currentStep: number;
  sequenceSteps: CampaignStep[];
  recipients: CampaignContact[];
  scheduleMode: 'now' | 'later';
  scheduleDate: string;
  scheduleTimezone: string;
  scheduleId: string | null;
  isSaving: boolean;
  
  setCampaignId: (id: string | null) => void;
  setCampaignName: (name: string) => void;
  setFolderId: (id: string | null) => void;
  setSelectedTags: (tags: Array<{ id?: string; name: string }>) => void;
  setCurrentStep: (step: number) => void;
  setSequenceSteps: (steps: CampaignStep[]) => void;
  setRecipients: (contacts: CampaignContact[]) => void;
  setScheduleSettings: (settings: { mode: 'now' | 'later'; date?: string; timezone?: string; scheduleId?: string | null }) => void;
  
  createDraftCampaign: (name?: string, folder?: string | null, tags?: Array<{ id?: string; name: string }>, newFolderName?: string) => Promise<string | null>;
  saveSequence: () => Promise<boolean>;
  assignRecipients: (contacts: any[]) => Promise<boolean>;
  submitSchedule: (settings?: { mode: 'now' | 'later'; date?: string; timezone?: string; scheduleId?: string | null }) => Promise<boolean>;
  loadCampaignDraft: (campaignId: string) => Promise<boolean>;
  resetWizard: () => void;
}

const CampaignContext = createContext<CampaignContextType | undefined>(undefined);

export function CampaignProvider({ children }: { children: React.ReactNode }) {
  const [campaignId, setCampaignIdState] = useState<string | null>(null);
  const [campaignName, setCampaignNameState] = useState('');
  const [folderId, setFolderIdState] = useState<string | null>(null);
  const [selectedTags, setSelectedTagsState] = useState<Array<{ id?: string; name: string }>>([]);
  const [currentStep, setCurrentStepState] = useState(0);
  const [sequenceSteps, setSequenceStepsState] = useState<CampaignStep[]>([]);
  const [recipients, setRecipientsState] = useState<CampaignContact[]>([]);
  const [scheduleMode, setScheduleModeState] = useState<'now' | 'later'>('now');
  const [scheduleDate, setScheduleDateState] = useState('');
  const [scheduleTimezone, setScheduleTimezoneState] = useState('UTC');
  const [scheduleId, setScheduleIdState] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Initialize from sessionStorage on mount (client-side only)
  useEffect(() => {
    try {
      const storedId = sessionStorage.getItem('reachvo_campaign_id');
      const storedName = sessionStorage.getItem('reachvo_campaign_name');
      const storedFolder = sessionStorage.getItem('reachvo_campaign_folder');
      const storedTags = sessionStorage.getItem('reachvo_campaign_tags');
      const storedStep = sessionStorage.getItem('reachvo_campaign_step');
      const storedSteps = sessionStorage.getItem('reachvo_campaign_steps');
      const storedRecipients = sessionStorage.getItem('reachvo_campaign_recipients');
      const storedMode = sessionStorage.getItem('reachvo_campaign_mode');
      const storedDate = sessionStorage.getItem('reachvo_campaign_date');
      const storedTimezone = sessionStorage.getItem('reachvo_campaign_timezone');
      const storedScheduleId = sessionStorage.getItem('reachvo_campaign_schedule_id');

      if (storedId) setCampaignIdState(storedId);
      if (storedName) setCampaignNameState(storedName);
      if (storedFolder) setFolderIdState(storedFolder);
      if (storedTags) setSelectedTagsState(JSON.parse(storedTags));
      if (storedStep) setCurrentStepState(Number(storedStep));
      if (storedSteps) setSequenceStepsState(JSON.parse(storedSteps));
      if (storedRecipients) setRecipientsState(JSON.parse(storedRecipients));
      if (storedMode) setScheduleModeState(storedMode as 'now' | 'later');
      if (storedDate) setScheduleDateState(storedDate);
      if (storedTimezone) setScheduleTimezoneState(storedTimezone);
      if (storedScheduleId) setScheduleIdState(storedScheduleId);
    } catch (err) {
      console.warn('[CampaignContext] Failed to load from sessionStorage:', err);
    }
  }, []);

  const setCampaignId = useCallback((id: string | null) => {
    setCampaignIdState(id);
    if (id) sessionStorage.setItem('reachvo_campaign_id', id);
    else sessionStorage.removeItem('reachvo_campaign_id');
  }, []);

  const setCampaignName = useCallback((name: string) => {
    setCampaignNameState(name);
    sessionStorage.setItem('reachvo_campaign_name', name);
  }, []);

  const setFolderId = useCallback((id: string | null) => {
    setFolderIdState(id);
    if (id) sessionStorage.setItem('reachvo_campaign_folder', id);
    else sessionStorage.removeItem('reachvo_campaign_folder');
  }, []);

  const setSelectedTags = useCallback((tags: Array<{ id?: string; name: string }>) => {
    setSelectedTagsState(tags);
    sessionStorage.setItem('reachvo_campaign_tags', JSON.stringify(tags));
  }, []);

  const setCurrentStep = useCallback((step: number) => {
    setCurrentStepState(step);
    sessionStorage.setItem('reachvo_campaign_step', String(step));
  }, []);

  const setSequenceSteps = useCallback((steps: CampaignStep[]) => {
    setSequenceStepsState(steps);
    sessionStorage.setItem('reachvo_campaign_steps', JSON.stringify(steps));
  }, []);

  const setRecipients = useCallback((contacts: CampaignContact[]) => {
    setRecipientsState(contacts);
    sessionStorage.setItem('reachvo_campaign_recipients', JSON.stringify(contacts));
  }, []);

  const setScheduleSettings = useCallback((settings: { mode: 'now' | 'later'; date?: string; timezone?: string; scheduleId?: string | null }) => {
    setScheduleModeState(settings.mode);
    sessionStorage.setItem('reachvo_campaign_mode', settings.mode);
    if (settings.date) {
      setScheduleDateState(settings.date);
      sessionStorage.setItem('reachvo_campaign_date', settings.date);
    }
    if (settings.timezone) {
      setScheduleTimezoneState(settings.timezone);
      sessionStorage.setItem('reachvo_campaign_timezone', settings.timezone);
    }
    setScheduleIdState(settings.scheduleId || null);
    if (settings.scheduleId) {
      sessionStorage.setItem('reachvo_campaign_schedule_id', settings.scheduleId);
    } else {
      sessionStorage.removeItem('reachvo_campaign_schedule_id');
    }
  }, []);

  const resetWizard = useCallback(() => {
    setCampaignIdState(null);
    setCampaignNameState('');
    setFolderIdState(null);
    setSelectedTagsState([]);
    setCurrentStepState(0);
    setSequenceStepsState([]);
    setRecipientsState([]);
    setScheduleModeState('now');
    setScheduleDateState('');
    setScheduleTimezoneState('UTC');
    setScheduleIdState(null);

    try {
      sessionStorage.removeItem('reachvo_campaign_id');
      sessionStorage.removeItem('reachvo_campaign_name');
      sessionStorage.removeItem('reachvo_campaign_folder');
      sessionStorage.removeItem('reachvo_campaign_tags');
      sessionStorage.removeItem('reachvo_campaign_step');
      sessionStorage.removeItem('reachvo_campaign_steps');
      sessionStorage.removeItem('reachvo_campaign_recipients');
      sessionStorage.removeItem('reachvo_campaign_mode');
      sessionStorage.removeItem('reachvo_campaign_date');
      sessionStorage.removeItem('reachvo_campaign_timezone');
      sessionStorage.removeItem('reachvo_campaign_schedule_id');
    } catch (err) {
      console.warn('[CampaignContext] Failed to clear sessionStorage:', err);
    }
  }, [
    setCampaignId,
    setCampaignName,
    setFolderId,
    setSelectedTags,
    setCurrentStep,
    setSequenceSteps,
    setRecipients,
    setScheduleSettings
  ]);

  const createDraftCampaign = async (
    nameOverride?: string,
    folderOverride?: string | null,
    tagsOverride?: Array<{ id?: string; name: string }>,
    newFolderName?: string
  ) => {
    setIsSaving(true);
    const targetName = nameOverride !== undefined ? nameOverride : campaignName;
    const targetFolder = folderOverride !== undefined ? folderOverride : folderId;
    const targetTags = tagsOverride !== undefined ? tagsOverride : selectedTags;

    try {
      if (campaignId) {
        const res = await fetch(`/api/campaigns/${campaignId}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: targetName,
            folderId: targetFolder || undefined,
            tags: targetTags.map(t => ({ id: t.id, name: t.name }))
          })
        });
        const data = await res.json();
        if (data.success) {
          return campaignId;
        } else {
          toast.error(data.error || 'Failed to update campaign draft.');
        }
      } else {
        const res = await fetch('/api/campaigns', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: targetName,
            folderId: targetFolder || undefined,
            newFolderName: newFolderName || undefined,
            tags: targetTags.map(t => ({ id: t.id, name: t.name }))
          })
        });

        const data = await res.json();
        if (data.success && data.data?.id) {
          setCampaignId(data.data.id);
          return data.data.id;
        } else {
          toast.error(data.error || 'Failed to create campaign draft.');
        }
      }
    } catch {
      toast.error('An error occurred while saving campaign details.');
    } finally {
      setIsSaving(false);
    }
    return null;
  };

  const saveSequence = async () => {
    if (!campaignId) return false;
    setIsSaving(true);
    try {
      const formattedSteps = sequenceSteps.map((step, idx) => ({
        id: step.id,
        tempId: step.tempId,
        step_type_id: step.step_type_id,
        delay_time: step.delayTime ?? 0,
        delay_unit: step.delayUnit ?? 'days',
        config_data: step.config_data,
        branch: step.branch || 'main',
        parent_step_id: step.parent_step_id
      }));

      const res = await fetch(`/api/campaigns/${campaignId}/save-sequence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steps: formattedSteps })
      });

      const data = await res.json();
      if (data.success) {
        // Map tempIds to real database IDs
        const updatedSteps = sequenceSteps.map(step => {
          const dbId = data.idMap?.[step.tempId || step.id || ''];
          return dbId ? { ...step, id: dbId } : step;
        });
        setSequenceSteps(updatedSteps);
        return true;
      } else {
        const errMessage = typeof data.error === 'string' 
          ? data.error 
          : (typeof data.error === 'object' && data.error?.message) 
            ? data.error.message 
            : 'Failed to save campaign sequence.';
        toast.error(errMessage);
      }
    } catch {
      toast.error('An error occurred while saving the sequence steps.');
    } finally {
      setIsSaving(false);
    }
    return false;
  };

  const assignRecipients = async (contactsInput: any[]) => {
    if (!campaignId) return false;
    setIsSaving(true);
    try {
      const contactIds = contactsInput
        .filter(c => c.id && typeof c.id === 'string' && c.id.startsWith('c') && c.id.length > 10)
        .map(c => c.id);

      const rawContacts = contactsInput.filter(c => !c.id || typeof c.id !== 'string' || !c.id.startsWith('c') || c.id.length <= 10);

      const res = await fetch(`/api/campaigns/${campaignId}/assign-contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contact_ids: contactIds,
          contacts: rawContacts.map(c => ({
            name: c.name || `${c.firstName} ${c.lastName || ''}`.trim(),
            email: c.email || c.workEmail,
            company: c.company,
            title: c.title
          }))
        })
      });

      const data = await res.json();
      if (data.success) {
        // Refetch assigned recipients
        const rRes = await fetch(`/api/campaigns/${campaignId}/recipients`);
        const rData = await rRes.json();
        if (rData.success) {
          setRecipients(rData.data);
        }
        return true;
      } else {
        toast.error(data.error || 'Failed to assign recipients.');
      }
    } catch {
      toast.error('An error occurred while assigning campaign recipients.');
    } finally {
      setIsSaving(false);
    }
    return false;
  };

  const submitSchedule = async (settings?: { mode: 'now' | 'later'; date?: string; timezone?: string; scheduleId?: string | null }) => {
    if (!campaignId) return false;
    setIsSaving(true);
    const mode = settings ? settings.mode : scheduleMode;
    const dateVal = settings ? settings.date : scheduleDate;
    const tzVal = settings ? settings.timezone : scheduleTimezone;
    const sId = settings ? settings.scheduleId : scheduleId;

    try {
      const res = await fetch(`/api/campaigns/${campaignId}/schedule`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          date: mode === 'later' ? dateVal : undefined,
          timezone: tzVal,
          schedule_id: sId || undefined
        })
      });

      const data = await res.json();
      if (data.success) {
        return true;
      } else {
        toast.error(data.error || 'Failed to schedule campaign.');
      }
    } catch {
      toast.error('An error occurred while scheduling the campaign.');
    } finally {
      setIsSaving(false);
    }
    return false;
  };

  const loadCampaignDraft = useCallback(async (id: string) => {
    setIsSaving(true);
    try {
      // 1. Fetch details
      const cRes = await fetch('/api/campaigns');
      const cData = await cRes.json();
      if (!cData.success) return false;

      const campaign = cData.data?.find((c: any) => c.id === id);
      if (!campaign) return false;

      setCampaignId(campaign.id);
      setCampaignName(campaign.name);
      setFolderId(campaign.folderId);
      
      const tags = campaign.tagMappings?.map((m: any) => ({ id: m.tag.id, name: m.tag.name })) || [];
      setSelectedTags(tags);

      // 2. Fetch steps
      const sRes = await fetch(`/api/campaigns/${id}/steps`);
      const sData = await sRes.json();
      if (sData.success) {
        setSequenceSteps(sData.data.map((step: any) => ({
          id: step.id,
          tempId: step.tempId,
          step_type_id: step.stepTypeId,
          delayTime: step.delayTime,
          delayUnit: step.delayUnit,
          config_data: step.config_data,
          branch: step.branch,
          parent_step_id: step.parentStepId,
          label: step.label,
          stepType: step.stepType
        })));
      }

      // 3. Fetch recipients
      const rRes = await fetch(`/api/campaigns/${id}/recipients`);
      const rData = await rRes.json();
      if (rData.success) {
        setRecipients(rData.data.items || []);
      }

      return true;
    } catch {
      toast.error('An error occurred while loading the campaign draft.');
    } finally {
      setIsSaving(false);
    }
    return false;
  }, [
    setCampaignId,
    setCampaignName,
    setFolderId,
    setSelectedTags,
    setSequenceSteps,
    setRecipients
  ]);

  return (
    <CampaignContext.Provider
      value={{
        campaignId,
        campaignName,
        folderId,
        selectedTags,
        currentStep,
        sequenceSteps,
        recipients,
        scheduleMode,
        scheduleDate,
        scheduleTimezone,
        scheduleId,
        isSaving,
        setCampaignId,
        setCampaignName,
        setFolderId,
        setSelectedTags,
        setCurrentStep,
        setSequenceSteps,
        setRecipients,
        setScheduleSettings,
        createDraftCampaign,
        saveSequence,
        assignRecipients,
        submitSchedule,
        loadCampaignDraft,
        resetWizard
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
}

export function useCampaign() {
  const context = useContext(CampaignContext);
  if (context === undefined) {
    throw new Error('useCampaign must be used within a CampaignProvider');
  }
  return context;
}
