import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { logAdminAction } from '../lib/auditLogger';

export const DEFAULT_SITE_SETTINGS = {
  id: 1,
  pre_pleating_rate: 350,
  bridal_draping_rate: 3500,
  additional_drape_rate: 1200,
  heavy_zari_addon: 100,
  madisar_addon: 500,
  express_pre_pleating_fee: 150,
  express_draping_fee: 1000,
  discount_tier_5_pct: 10,
  discount_tier_10_pct: 15,
  daily_max_bookings: 3,
  studio_whatsapp: '918946092718',
  studio_phone: '8946092718',
  contact_email: 'raghulraja2006@gmail.com',
  studio_address: 'Madurantakam, Chengalpattu District, Tamil Nadu (By Appointment)',
  working_hours: '9:00 AM – 6:00 PM IST',
  maintenance_banner_enabled: false,
  maintenance_banner_text: '',
  pause_new_bookings: false,
};

const SiteConfigContext = createContext(null);

export function SiteConfigProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [blockedDates, setBlockedDates] = useState([]);
  const [loaded, setLoaded] = useState(!isSupabaseConfigured);

  const refreshConfig = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [sRes, bRes] = await Promise.all([
      supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
      supabase.from('blocked_dates').select('*').order('block_date', { ascending: true }),
    ]);
    if (!sRes.error && sRes.data) {
      setSettings((prev) => ({ ...prev, ...sRes.data }));
    }
    if (!bRes.error && Array.isArray(bRes.data)) {
      setBlockedDates(bRes.data);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return undefined;
    refreshConfig();

    const ch = supabase
      .channel('public:site_config_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (payload) => {
        if (payload.new) setSettings((prev) => ({ ...prev, ...payload.new }));
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'blocked_dates' }, () => {
        refreshConfig();
      })
      .subscribe();

    const onVis = () => {
      if (document.visibilityState === 'visible') refreshConfig();
    };
    window.addEventListener('visibilitychange', onVis);

    return () => {
      window.removeEventListener('visibilitychange', onVis);
      supabase.removeChannel(ch);
    };
  }, [refreshConfig]);

  const updateSettings = useCallback(
    async (patch) => {
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured' };
      const previous = settings;
      const optimistic = { ...settings, ...patch };
      setSettings(optimistic);

      const { data, error } = await supabase
        .from('site_settings')
        .update(patch)
        .eq('id', 1)
        .select()
        .single();

      if (error || !data) {
        setSettings(previous);
        return { ok: false, error: error?.message || 'Failed to update settings' };
      }

      setSettings(data);
      await logAdminAction({
        action: 'SETTINGS_UPDATED',
        targetType: 'site_settings',
        targetId: '1',
        summary: `Updated live studio configuration (${Object.keys(patch).join(', ')})`,
        beforeData: previous,
        afterData: data,
      });
      return { ok: true, data };
    },
    [settings]
  );

  const blockDate = useCallback(async ({ blockDate: d, timeSlot = 'ALL_DAY', maxCapacity = null, reason }) => {
    if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured' };
    const cleanReason = (reason || 'Fully booked / Studio unavailable').trim();
    const { data, error } = await supabase
      .from('blocked_dates')
      .upsert(
        [
          {
            block_date: d,
            time_slot: timeSlot,
            max_capacity: maxCapacity ? Number(maxCapacity) : null,
            reason: cleanReason,
          },
        ],
        { onConflict: 'block_date,time_slot' }
      )
      .select()
      .single();

    if (error) return { ok: false, error: error.message };
    await refreshConfig();
    await logAdminAction({
      action: 'DATE_BLOCKED',
      targetType: 'blocked_dates',
      targetId: `${d}:${timeSlot}`,
      summary: `Blocked ${d} (${timeSlot}): ${cleanReason}`,
      afterData: data,
    });
    return { ok: true, data };
  }, [refreshConfig]);

  const unblockDate = useCallback(async (row) => {
    if (!isSupabaseConfigured || !supabase || !row?.id) return { ok: false, error: 'Invalid date block' };
    const { error } = await supabase.from('blocked_dates').delete().eq('id', row.id);
    if (error) return { ok: false, error: error.message };
    await refreshConfig();
    await logAdminAction({
      action: 'DATE_UNBLOCKED',
      targetType: 'blocked_dates',
      targetId: `${row.block_date}:${row.time_slot}`,
      summary: `Unblocked ${row.block_date} (${row.time_slot})`,
      beforeData: row,
    });
    return { ok: true };
  }, [refreshConfig]);

  const getPublicAvailability = useCallback(async (isoDate) => {
    if (!isoDate) return null;
    if (!isSupabaseConfigured || !supabase) {
      const localMatches = blockedDates.filter((b) => b.block_date === isoDate);
      const allDay = localMatches.some((b) => b.time_slot === 'ALL_DAY');
      return {
        check_date: isoDate,
        booked_count: 0,
        max_capacity: settings.daily_max_bookings || 3,
        is_blocked: allDay,
        blocked_slots: localMatches.map((b) => b.time_slot),
        block_reason: localMatches[0]?.reason || '',
      };
    }
    const { data, error } = await supabase.rpc('get_public_date_availability', { p_date: isoDate });
    if (!error && Array.isArray(data) && data.length > 0) {
      return data[0];
    }
    return null;
  }, [blockedDates, settings.daily_max_bookings]);

  return (
    <SiteConfigContext.Provider
      value={{
        settings,
        blockedDates,
        loaded,
        refreshConfig,
        updateSettings,
        blockDate,
        unblockDate,
        getPublicAvailability,
      }}
    >
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig() {
  const ctx = useContext(SiteConfigContext);
  if (!ctx) throw new Error('useSiteConfig must be used within SiteConfigProvider');
  return ctx;
}
