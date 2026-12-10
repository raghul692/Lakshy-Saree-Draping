import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { getSupabase, hasStoredSupabaseSession, isSupabaseConfigured, publicRestSelect } from '../lib/supabaseClient';
import { logAdminAction } from '../lib/auditLogger';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../lib/whatsappTemplates';

export const DEFAULT_CONTENT_BLOCKS = {
  hero: {
    eyebrow: 'Saree Drapist Mrs. Poonguzhali · Bespoke Atelier',
    badge: 'Muhurtham Slots Available',
    headline: 'Every Drape Carries a',
    headlineAccent: 'Family',
    headlineSuffix: 'Heritage.',
    subheadline:
      'Tailored saree pre-pleating and serene on-site bridal draping, prepared for early-morning Muhurthams and heirloom silks.',
    primaryCta: 'Request Pre-Pleating',
    secondaryCta: 'Book Bridal & Event Draping',
    badgeTitle: 'Muhurtham-Ready Atelier',
    badgeSubtitle: 'Personal availability verification',
    stat1Value: '24–48h',
    stat1Label: 'Standard Pleating',
    stat2Value: '12h',
    stat2Label: 'Express Turnaround',
    stat3Value: '100%',
    stat3Label: 'Pin-Safe Silk Care',
  },
  guarantee: {
    eyebrow: 'Heirloom Craftsmanship',
    heading: 'Pin-Safe Kanjeevaram & Zari Protection Guarantee',
    pillars: [
      {
        icon: 'verified',
        title: 'Zero-Damage Pressing',
        desc: 'Controlled steam setting tailored to pure silk, tissue, and organza weaves.',
      },
      {
        icon: 'shield',
        title: 'Zari-Safe Pinning',
        desc: 'Micro-pinning techniques that protect delicate gold zari borders from snags.',
      },
      {
        icon: 'straighten',
        title: 'Bespoke Sizing',
        desc: 'Shoulder pallu width and waist pleats calibrated to your exact height.',
      },
    ],
  },
  journey: [
    {
      num: '01',
      icon: 'inventory_2',
      title: 'Drop Saree',
      badge: 'Studio or Porter',
      desc: 'Hand over your Kanjeevaram, Banarasi, or heirloom silks with custom pleat notes.',
    },
    {
      num: '02',
      icon: 'iron',
      title: 'Steam & Precision Pleat',
      badge: 'Pin-Safe Care',
      desc: 'Gentle steam-setting and tailored shoulder-to-floor pleats matched to your silhouette.',
    },
    {
      num: '03',
      icon: 'redeem',
      title: 'Travel Box-Fold',
      badge: '24–48h Standard · 12h Express',
      desc: 'Crease-controlled box folding designed for effortless suitcase travel and storage.',
    },
    {
      num: '04',
      icon: 'auto_awesome',
      title: '3-Min Ready-to-Wear',
      badge: 'Event-Day Ease',
      desc: 'Step into crisp, balanced pleats in minutes—zero last-minute pinning stress.',
    },
  ],
  about: {
    eyebrow: 'About Lakshy Saree Draping',
    heading: 'Honouring Silk Tradition & Bridal Poise',
    bio: 'Founded by Saree Drapist Mrs. Poonguzhali, Lakshy Saree Draping offers dedicated saree pre-pleating and on-site bridal & event draping services designed to help you wear cherished sarees comfortably and effortlessly.',
    founder_name: 'Mrs. Poonguzhali',
    founder_role: 'Founder & Master Saree Draping Artist',
    founder_photo_url: '',
    founder_quote:
      'A bridal saree should never feel heavy or restrictive—when the pleats are calibrated to your posture, you carry heritage with effortless grace.',
    founder_bio:
      'With years of dedicated mastery in South Indian heirloom silks, Mrs. Poonguzhali founded Lakshy Saree Draping to bring calm, salon-grade precision to every Muhurtham morning. From pin-safe Kanjeevaram pre-pleating to bespoke on-site bridal draping, every fold is measured to flatter your silhouette and protect delicate gold zari.',
    pillars: [
      {
        icon: 'straighten',
        title: 'Precision Pleating',
        desc: 'Every saree is measured, pleated, and folded to suit your silhouette and fabric weight—from crisp Kanjeevaram to delicate organza.',
      },
      {
        icon: 'schedule',
        title: 'Personal Availability Review',
        desc: 'We intentionally use a request-based booking model so every Muhurtham, venue, and turnaround schedule is personally verified before confirmation.',
      },
      {
        icon: 'handshake',
        title: 'Direct Owner Care',
        desc: 'From your initial enquiry to final handover or venue arrival, you coordinate directly with Lakshy Saree Draping.',
      },
    ],
  },
  services: {
    eyebrow: 'Services Catalog',
    heading: 'Tailored Saree Preparation & Couture Draping',
    intro:
      'Every booking is request-based. Select the service tailored to your occasion to submit your details—pricing and slot availability are confirmed directly by the business owner.',
    prePleatingSummary:
      'Professional pleating and preparation to make your saree ready for your special occasion. Standard (24–48 hours) and Express (same-day / 12-hour with surcharge) turnaround options.',
    bridalSummary:
      'Serene, meticulous on-site bridal draping timed to your Muhurtham, photography schedule, and reception wardrobe changes.',
    eventSummary:
      'Coordinated on-site saree draping for bridesmaids, family members, and guests across engagements, weddings, and receptions.',
    prePleatingLead:
      'Crisp, ready-to-wear pleats and neatly folded pallus prepared ahead of your celebration—saving dressing time while protecting delicate silk and zari.',
    bridalLead:
      'Calm, meticulous on-site bridal draping timed to your Muhurtham, photography schedule, and reception wardrobe changes.',
    eventLead:
      'Coordinated on-site saree draping for bridesmaids, family members, and guests across engagements, weddings, and receptions.',
  },
  whatsapp_templates: DEFAULT_WHATSAPP_TEMPLATES,
};

export const DEFAULT_FAQS = [
  {
    id: 'faq-1',
    category: 'booking',
    question: 'Does submitting a form confirm my booking automatically?',
    answer:
      'No. Submitting a Pre-Pleating or Bridal & Event Draping form creates a booking request with status "New". Mrs. Poonguzhali reviews date, timing, and venue availability manually and contacts you directly to confirm.',
    sort_order: 1,
    is_published: true,
  },
  {
    id: 'faq-2',
    category: 'booking',
    question: 'How will I know my booking reference?',
    answer:
      'Immediately after submitting your request, you will see a confirmation screen with your reference ID (format: LSD-YYYY-XXXX) and a button to share your summary via WhatsApp.',
    sort_order: 2,
    is_published: true,
  },
  {
    id: 'faq-3',
    category: 'prepleating',
    question: 'How are sarees handed over for pre-pleating?',
    answer:
      'You can select either customer drop-off and collection at Lakshy Saree Draping Studio, No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100 or customer-arranged Porter / courier once readiness is confirmed.',
    sort_order: 3,
    is_published: true,
  },
  {
    id: 'faq-4',
    category: 'prepleating',
    question: 'Can I include different saree fabrics in one pre-pleating request?',
    answer:
      'Yes. Step 2 of the Pre-Pleating form lets you enter your total saree quantity and add separate fabric and handling notes for Kanjeevaram, organza, tissue, or designer sarees.',
    sort_order: 4,
    is_published: true,
  },
  {
    id: 'faq-5',
    category: 'draping',
    question: 'Can I book draping for multiple wedding functions (Muhurtham + Reception)?',
    answer:
      'Yes. In the Bridal & Event Draping form, you can add multiple event sessions—each with its own date, preferred time, and venue instructions.',
    sort_order: 5,
    is_published: true,
  },
  {
    id: 'faq-6',
    category: 'draping',
    question: 'Are early-morning Muhurtham timings supported?',
    answer:
      'Yes, early-morning bridal Muhurtham appointments are available by arrangement outside regular hours (9:00 AM – 6:00 PM IST), subject to manual schedule confirmation.',
    sort_order: 6,
    is_published: true,
  },
  {
    id: 'faq-7',
    category: 'booking',
    question: 'How are payments handled?',
    answer:
      'No online payment is collected on the website. Any quote or advance arrangement is discussed directly with you upon booking confirmation and tracked offline (UPI or cash).',
    sort_order: 7,
    is_published: true,
  },
];

function mergeContentBlocks(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    hero: { ...DEFAULT_CONTENT_BLOCKS.hero, ...(src.hero || {}) },
    guarantee: {
      ...DEFAULT_CONTENT_BLOCKS.guarantee,
      ...(src.guarantee || {}),
      pillars:
        Array.isArray(src.guarantee?.pillars) && src.guarantee.pillars.length > 0
          ? src.guarantee.pillars
          : DEFAULT_CONTENT_BLOCKS.guarantee.pillars,
    },
    journey:
      Array.isArray(src.journey) && src.journey.length > 0
        ? src.journey
        : DEFAULT_CONTENT_BLOCKS.journey,
    about: {
      ...DEFAULT_CONTENT_BLOCKS.about,
      ...(src.about || {}),
      pillars:
        Array.isArray(src.about?.pillars) && src.about.pillars.length > 0
          ? src.about.pillars
          : DEFAULT_CONTENT_BLOCKS.about.pillars,
    },
    services: { ...DEFAULT_CONTENT_BLOCKS.services, ...(src.services || {}) },
    whatsapp_templates: {
      ...DEFAULT_CONTENT_BLOCKS.whatsapp_templates,
      ...(src.whatsapp_templates || {}),
    },
  };
}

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
  studio_address: 'No. 38, 7th Street, West Anna Nagar, Narayanapuram, Pallikaranai, Chennai - 600100',
  working_hours: '9:00 AM – 6:00 PM IST',
  maintenance_banner_enabled: false,
  maintenance_banner_text: '',
  pause_new_bookings: false,
  content_blocks: DEFAULT_CONTENT_BLOCKS,
};

const SiteConfigContext = createContext(null);

export function SiteConfigProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [blockedDates, setBlockedDates] = useState([]);
  const [faqs, setFaqs] = useState(DEFAULT_FAQS);
  const [loaded, setLoaded] = useState(!isSupabaseConfigured);

  const refreshConfig = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (isAdminPath || hasStoredSupabaseSession()) {
      const supabase = await getSupabase();
      if (!supabase) return;
      const [sRes, bRes, fRes] = await Promise.all([
        supabase.from('site_settings').select('*').eq('id', 1).maybeSingle(),
        supabase.from('blocked_dates').select('*').order('block_date', { ascending: true }),
        supabase
          .from('faq_items')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('created_at', { ascending: true }),
      ]);
      if (!sRes.error && sRes.data) setSettings((prev) => ({ ...prev, ...sRes.data }));
      if (!bRes.error && Array.isArray(bRes.data)) setBlockedDates(bRes.data);
      if (!fRes.error && Array.isArray(fRes.data) && fRes.data.length > 0) setFaqs(fRes.data);
      setLoaded(true);
      return;
    }

    const [sRes, bRes, fRes] = await Promise.all([
      publicRestSelect('site_settings', 'select=*&id=eq.1'),
      publicRestSelect('blocked_dates', 'select=*&order=block_date.asc'),
      publicRestSelect('faq_items', 'select=*&order=sort_order.asc,created_at.asc'),
    ]);
    if (!sRes.error && Array.isArray(sRes.data) && sRes.data[0]) {
      setSettings((prev) => ({ ...prev, ...sRes.data[0] }));
    }
    if (!bRes.error && Array.isArray(bRes.data)) {
      setBlockedDates(bRes.data);
    }
    if (!fRes.error && Array.isArray(fRes.data) && fRes.data.length > 0) {
      setFaqs(fRes.data);
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return undefined;
    refreshConfig();

    let active = true;
    let channel = null;
    let supaRef = null;
    let idleTimer = null;

    const attachRealtime = async () => {
      const supabase = await getSupabase();
      if (!active || !supabase) return;
      supaRef = supabase;
      channel = supabase
        .channel('public:site_config_sync')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'site_settings' }, (payload) => {
          if (payload.new) setSettings((prev) => ({ ...prev, ...payload.new }));
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'blocked_dates' }, () => {
          refreshConfig();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'faq_items' }, () => {
          refreshConfig();
        })
        .subscribe();
    };

    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    if (isAdminPath || hasStoredSupabaseSession()) {
      attachRealtime();
    }

    const onVis = () => {
      if (document.visibilityState === 'visible') refreshConfig();
    };
    window.addEventListener('visibilitychange', onVis);

    return () => {
      active = false;
      window.removeEventListener('visibilitychange', onVis);
      if (supaRef && channel) supaRef.removeChannel(channel);
    };
  }, [refreshConfig]);

  const contentBlocks = useMemo(
    () => mergeContentBlocks(settings?.content_blocks),
    [settings?.content_blocks]
  );

  const updateSettings = useCallback(
    async (patch) => {
      const supabase = await getSupabase();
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

  const updateContentBlocks = useCallback(
    async (sectionKey, sectionValue) => {
      const nextBlocks = mergeContentBlocks({
        ...contentBlocks,
        [sectionKey]: sectionValue,
      });
      return updateSettings({ content_blocks: nextBlocks });
    },
    [contentBlocks, updateSettings]
  );

  const saveFaq = useCallback(
    async (faq) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured' };
      const payload = {
        category: faq.category || 'booking',
        question: String(faq.question || '').trim(),
        answer: String(faq.answer || '').trim(),
        sort_order: Number(faq.sort_order) || faqs.length + 1,
        is_published: faq.is_published !== false,
      };
      if (!payload.question || !payload.answer) {
        return { ok: false, error: 'Question and answer are required.' };
      }
      if (faq.id && !String(faq.id).startsWith('faq-')) {
        const { data, error } = await supabase
          .from('faq_items')
          .update(payload)
          .eq('id', faq.id)
          .select()
          .single();
        if (error) return { ok: false, error: error.message };
        await refreshConfig();
        await logAdminAction({
          action: 'FAQ_UPDATED',
          targetType: 'faq_items',
          targetId: faq.id,
          summary: `Updated FAQ: ${payload.question}`,
          afterData: data,
        });
        return { ok: true, data };
      }

      const { data, error } = await supabase
        .from('faq_items')
        .insert([payload])
        .select()
        .single();
      if (error) return { ok: false, error: error.message };
      await refreshConfig();
      await logAdminAction({
        action: 'FAQ_CREATED',
        targetType: 'faq_items',
        targetId: data.id,
        summary: `Added FAQ: ${payload.question}`,
        afterData: data,
      });
      return { ok: true, data };
    },
    [faqs.length, refreshConfig]
  );

  const deleteFaq = useCallback(
    async (faq) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase || !faq?.id) return { ok: false, error: 'Invalid FAQ ID' };
      const { error } = await supabase.from('faq_items').delete().eq('id', faq.id);
      if (error) return { ok: false, error: error.message };
      await refreshConfig();
      await logAdminAction({
        action: 'FAQ_DELETED',
        targetType: 'faq_items',
        targetId: faq.id,
        summary: `Deleted FAQ: ${faq.question}`,
        beforeData: faq,
      });
      return { ok: true };
    },
    [refreshConfig]
  );

  const reorderFaqs = useCallback(
    async (orderedRows) => {
      const supabase = await getSupabase();
      if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'Supabase not configured' };
      setFaqs(orderedRows);
      const results = await Promise.all(
        orderedRows.map((row, idx) =>
          supabase.from('faq_items').update({ sort_order: idx + 1 }).eq('id', row.id)
        )
      );
      const firstErr = results.find((r) => r.error)?.error;
      if (firstErr) {
        await refreshConfig();
        return { ok: false, error: firstErr.message };
      }
      await refreshConfig();
      await logAdminAction({
        action: 'FAQ_REORDERED',
        targetType: 'faq_items',
        targetId: 'batch',
        summary: `Reordered ${orderedRows.length} FAQ items`,
      });
      return { ok: true };
    },
    [refreshConfig]
  );

  const blockDate = useCallback(async ({ blockDate: d, timeSlot = 'ALL_DAY', maxCapacity = null, reason }) => {
    const supabase = await getSupabase();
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
    const supabase = await getSupabase();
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
    const supabase = isSupabaseConfigured ? await getSupabase() : null;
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
    try {
      const { data, error } = await supabase.rpc('get_public_date_availability', { p_date: isoDate });
      if (error) {
        return { check_date: isoDate, is_error: true, error: error.message || 'Unable to verify slot availability.' };
      }
      if (Array.isArray(data) && data.length > 0) {
        return data[0];
      }
      return null;
    } catch {
      return { check_date: isoDate, is_error: true, error: 'Unable to verify slot availability right now.' };
    }
  }, [blockedDates, settings.daily_max_bookings]);

  return (
    <SiteConfigContext.Provider
      value={{
        settings,
        contentBlocks,
        faqs,
        blockedDates,
        loaded,
        refreshConfig,
        updateSettings,
        updateContentBlocks,
        saveFaq,
        deleteFaq,
        reorderFaqs,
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
