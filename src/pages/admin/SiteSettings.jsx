import React, { useState, useEffect, useCallback } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { useSiteConfig } from '../../context/SiteConfigContext';
import { useToast } from '../../context/ToastContext';
import { DEFAULT_WHATSAPP_TEMPLATES } from '../../lib/whatsappTemplates';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';

export default function SiteSettings() {
  const { settings, contentBlocks, updateSettings } = useSiteConfig();
  const { showToast } = useToast();
  const [form, setForm] = useState(settings);
  const [waTemplates, setWaTemplates] = useState(contentBlocks.whatsapp_templates || DEFAULT_WHATSAPP_TEMPLATES);
  const [teamArtists, setTeamArtists] = useState(() =>
    Array.isArray(contentBlocks.team_artists) && contentBlocks.team_artists.length
      ? contentBlocks.team_artists
      : [{ name: 'Mrs. Poonguzhali', role: 'Founder & Lead Bridal Drapist', active: true }]
  );
  const [newArtistName, setNewArtistName] = useState('');
  const [newArtistRole, setNewArtistRole] = useState('Saree Drapist');
  const [saving, setSaving] = useState(false);

  const loadCanonicalArtists = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const { data, error } = await supabase
      .from('team_artists')
      .select('id, name, role, specialties, default_travel_buffer_mins, is_active')
      .order('created_at', { ascending: true });
    if (!error && Array.isArray(data) && data.length > 0) {
      setTeamArtists(
        data.map((a) => ({
          id: a.id,
          name: a.name,
          role: a.role,
          specialties: a.specialties || '',
          default_travel_buffer_mins: a.default_travel_buffer_mins ?? 45,
          active: a.is_active !== false,
        }))
      );
    }
  }, []);

  useEffect(() => {
    loadCanonicalArtists();
  }, [loadCanonicalArtists]);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  useEffect(() => {
    setWaTemplates(contentBlocks.whatsapp_templates || DEFAULT_WHATSAPP_TEMPLATES);
    if (Array.isArray(contentBlocks.team_artists) && contentBlocks.team_artists.length) {
      setTeamArtists(contentBlocks.team_artists);
    }
  }, [contentBlocks.whatsapp_templates, contentBlocks.team_artists]);

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const patch = {
      pre_pleating_rate: Math.max(0, Number(form.pre_pleating_rate) || 0),
      bridal_draping_rate: Math.max(0, Number(form.bridal_draping_rate) || 0),
      additional_drape_rate: Math.max(0, Number(form.additional_drape_rate) || 0),
      heavy_zari_addon: Math.max(0, Number(form.heavy_zari_addon) || 0),
      madisar_addon: Math.max(0, Number(form.madisar_addon) || 0),
      express_pre_pleating_fee: Math.max(0, Number(form.express_pre_pleating_fee) || 0),
      express_draping_fee: Math.max(0, Number(form.express_draping_fee) || 0),
      discount_tier_5_pct: Math.max(0, Math.min(80, Number(form.discount_tier_5_pct) || 0)),
      discount_tier_10_pct: Math.max(0, Math.min(80, Number(form.discount_tier_10_pct) || 0)),
      daily_max_bookings: Math.max(1, Math.min(20, Number(form.daily_max_bookings) || 3)),
      studio_whatsapp: String(form.studio_whatsapp || '').replace(/\D/g, '') || '918946092718',
      studio_phone: String(form.studio_phone || '').trim(),
      contact_email: String(form.contact_email || '').trim(),
      studio_address: String(form.studio_address || '').trim(),
      working_hours: String(form.working_hours || '').trim(),
      maintenance_banner_enabled: Boolean(form.maintenance_banner_enabled),
      maintenance_banner_text: String(form.maintenance_banner_text || '').trim(),
      pause_new_bookings: Boolean(form.pause_new_bookings),
      content_blocks: {
        ...contentBlocks,
        whatsapp_templates: waTemplates,
        team_artists: teamArtists,
      },
    };
    const res = await updateSettings(patch);
    if (res.ok && isSupabaseConfigured) {
      const supabase = await getSupabase();
      if (supabase) {
        for (const a of teamArtists) {
          await supabase.from('team_artists').upsert(
            [
              {
                name: a.name.trim(),
                role: a.role || 'Saree Drapist',
                specialties: a.specialties || 'Bridal Draping, Kanjeevaram Pre-Pleating',
                default_travel_buffer_mins: Number(a.default_travel_buffer_mins) || 45,
                is_active: a.active !== false,
              },
            ],
            { onConflict: 'name' }
          );
        }
        await loadCanonicalArtists();
      }
    }
    setSaving(false);
    if (res.ok) showToast('Live site pricing, studio settings, and canonical artist roster published!', 'success');
    else showToast(res.error || 'Could not update settings.', 'error');
  };

  return (
    <AdminLayout title="Pricing & Site Config">
      <form onSubmit={handleSave} className="max-w-5xl flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">
              Dynamic Pricing, Services &amp; Studio Config
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Changes published here sync immediately to Price Estimator, Services, Contact, and Public Booking availability.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] px-6 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
          >
            {saving ? 'Publishing...' : 'Publish Live Changes'}
          </button>
        </div>

        {/* Pricing Rates */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
            Service Rates &amp; Surcharges (INR)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              ['pre_pleating_rate', 'Pre-Pleating Base Rate (per saree)'],
              ['bridal_draping_rate', 'Bridal Draping Base Rate'],
              ['additional_drape_rate', 'Additional Guest / Family Drape'],
              ['heavy_zari_addon', 'Heavy Zari Kanjeevaram Add-on'],
              ['madisar_addon', '9-Yard Madisar Fold Add-on'],
              ['express_pre_pleating_fee', '12h Express Pre-Pleating (+ / saree)'],
              ['express_draping_fee', '12h Express Bridal Fee'],
              ['discount_tier_5_pct', '5–9 Sarees Discount (%)'],
              ['discount_tier_10_pct', '10+ Sarees Discount (%)'],
            ].map(([key, label]) => (
              <label key={key} className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">{label}</span>
                <input
                  type="number"
                  min={0}
                  value={form[key] ?? 0}
                  onChange={(e) => setField(key, e.target.value)}
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono tabular-nums"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Studio Contact & Address */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
            Studio Contact &amp; Operational Hours
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">WhatsApp Number (with 91 country code)</span>
              <input
                type="text"
                value={form.studio_whatsapp || ''}
                onChange={(e) => setField('studio_whatsapp', e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Display Phone Number</span>
              <input
                type="text"
                value={form.studio_phone || ''}
                onChange={(e) => setField('studio_phone', e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Studio Contact Email</span>
              <input
                type="email"
                value={form.contact_email || ''}
                onChange={(e) => setField('contact_email', e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Working Hours</span>
              <input
                type="text"
                value={form.working_hours || ''}
                onChange={(e) => setField('working_hours', e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
              />
            </label>
            <label className="sm:col-span-2 flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface">Studio Address</span>
              <input
                type="text"
                value={form.studio_address || ''}
                onChange={(e) => setField('studio_address', e.target.value)}
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
              />
            </label>
          </div>
        </section>

        {/* Emergency Maintenance / Booking Pause */}
        <section className="bg-surface border border-warning/60 rounded-lg p-6 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface border-b border-outline pb-2.5">
            Site Notice Banner &amp; Booking Intake Control
          </h2>
          <div className="flex flex-col sm:flex-row gap-4">
            <label className="inline-flex items-center gap-2.5 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={Boolean(form.maintenance_banner_enabled)}
                onChange={(e) => setField('maintenance_banner_enabled', e.target.checked)}
                className="w-5 h-5 rounded text-primary"
              />
              <span className="font-label text-label-md text-on-surface">Show Site-Wide Notice Banner</span>
            </label>
            <label className="inline-flex items-center gap-2.5 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={Boolean(form.pause_new_bookings)}
                onChange={(e) => setField('pause_new_bookings', e.target.checked)}
                className="w-5 h-5 rounded text-error"
              />
              <span className="font-label text-label-md text-error">Pause New Online Booking Intake</span>
            </label>
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-on-surface">Banner Message</span>
            <input
              type="text"
              value={form.maintenance_banner_text || ''}
              onChange={(e) => setField('maintenance_banner_text', e.target.value)}
              placeholder="e.g., Studio bookings open for Jan–Mar 2027 Muhurtham dates — urgent requests via WhatsApp."
              className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
            />
          </label>
        </section>

        {/* WhatsApp Message Templates */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <div className="border-b border-outline pb-2.5">
            <h2 className="font-headline text-headline-md text-on-surface">
              WhatsApp Message Templates
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Customize outgoing client &amp; studio WhatsApp pre-fills. Supported placeholders:{' '}
              <code className="font-mono text-[12px] bg-silk-warm px-1.5 py-0.5 rounded">{'{name}'}</code>{' '}
              <code className="font-mono text-[12px] bg-silk-warm px-1.5 py-0.5 rounded">{'{ref}'}</code>{' '}
              <code className="font-mono text-[12px] bg-silk-warm px-1.5 py-0.5 rounded">{'{date}'}</code>{' '}
              <code className="font-mono text-[12px] bg-silk-warm px-1.5 py-0.5 rounded">{'{status}'}</code>{' '}
              <code className="font-mono text-[12px] bg-silk-warm px-1.5 py-0.5 rounded">{'{phone}'}</code>
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['booking_confirmation', 'Customer Booking Confirmation Summary', 3],
              ['admin_status_update', 'Admin Client Status Reply', 2],
              ['appointment_reminder', 'Tomorrow Appointment Reminder', 2],
              ['look_enquiry', 'Gallery Look Enquiry Message', 3],
            ].map(([key, label, rows]) => (
              <label key={key} className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-on-surface">{label}</span>
                <textarea
                  rows={rows}
                  value={waTemplates[key] || ''}
                  onChange={(e) => setWaTemplates((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="p-3 rounded border border-outline-strong bg-surface font-body text-body-sm"
                />
              </label>
            ))}
          </div>
        </section>

        {/* Team / Artist Roster */}
        <section className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
          <div className="border-b border-outline pb-2.5">
            <h2 className="font-headline text-headline-md text-on-surface">
              Team &amp; Draping Artists
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Manage drapers available for booking assignment and same-date schedule conflict detection.
            </p>
          </div>
          <div className="flex flex-col gap-2.5">
            {teamArtists.map((artist, idx) => (
              <div key={artist.name} className="flex flex-wrap items-center justify-between gap-3 rounded border border-outline bg-surface-container-low px-4 py-2.5">
                <div>
                  <p className="font-title text-title-md text-on-surface">{artist.name}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">{artist.role}</p>
                </div>
                <div className="flex items-center gap-3">
                  <label className="min-h-[44px] inline-flex items-center gap-1.5 text-label-sm font-label cursor-pointer">
                    <input
                      type="checkbox"
                      checked={artist.active !== false}
                      onChange={() =>
                        setTeamArtists((prev) =>
                          prev.map((a, i) => (i === idx ? { ...a, active: a.active === false } : a))
                        )
                      }
                      className="rounded text-primary"
                    />
                    <span>Active</span>
                  </label>
                  {teamArtists.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setTeamArtists((prev) => prev.filter((_, i) => i !== idx))}
                      className="min-h-[44px] px-2 text-label-sm font-label text-error hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 items-end">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-muted">Artist Name</span>
              <input
                type="text"
                value={newArtistName}
                onChange={(e) => setNewArtistName(e.target.value)}
                placeholder="e.g., Kavitha S."
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-body-sm"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-on-surface-muted">Role</span>
              <input
                type="text"
                value={newArtistRole}
                onChange={(e) => setNewArtistRole(e.target.value)}
                placeholder="e.g., Senior Saree Drapist"
                className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface text-body-sm"
              />
            </label>
            <button
              type="button"
              onClick={() => {
                const nm = newArtistName.trim();
                if (!nm || teamArtists.some((a) => a.name.toLowerCase() === nm.toLowerCase())) return;
                setTeamArtists((prev) => [...prev, { name: nm, role: newArtistRole.trim() || 'Saree Drapist', active: true }]);
                setNewArtistName('');
              }}
              className="min-h-[44px] px-4 rounded border border-antique-gold bg-silk-warm text-primary font-label text-label-md hover:bg-gold-container/50"
            >
              Add Artist
            </button>
          </div>
        </section>
      </form>
    </AdminLayout>
  );
}
