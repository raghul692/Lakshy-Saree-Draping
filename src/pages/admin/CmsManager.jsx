import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import { supabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';

const CATEGORIES = ['Bridal Draping', 'Saree Pre-Pleating', 'Wedding Draping', 'Traditional Saree Styling'];

export default function CmsManager() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('gallery');
  const [galleryRows, setGalleryRows] = useState([]);
  const [offerRows, setOfferRows] = useState([]);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [gPreviewUrl, setGPreviewUrl] = useState('');

  // Gallery form
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState(CATEGORIES[0]);
  const [gFabric, setGFabric] = useState('Kanjeevaram Silk');
  const [gCaption, setGCaption] = useState('');
  const [gFile, setGFile] = useState(null);

  const handleFilePick = (file) => {
    if (!file) {
      setGFile(null);
      setGPreviewUrl('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (WebP, JPG, or PNG).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Image must be under 5 MB.', 'error');
      return;
    }
    setGFile(file);
    setGPreviewUrl(URL.createObjectURL(file));
  };

  // Offer form
  const [oTitle, setOTitle] = useState('');
  const [oBadge, setOBadge] = useState('Muhurtham Special');
  const [oDesc, setODesc] = useState('');
  const [oDiscount, setODiscount] = useState('');
  const [oValid, setOValid] = useState('');

  const loadData = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    const [gRes, oRes] = await Promise.all([
      supabase.from('gallery_items').select('*').order('created_at', { ascending: false }),
      supabase.from('seasonal_offers').select('*').order('created_at', { ascending: false }),
    ]);
    if (!gRes.error && gRes.data) setGalleryRows(gRes.data);
    if (!oRes.error && oRes.data) setOfferRows(oRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!gTitle.trim() || !gFile) {
      showToast('Please enter a title and choose an image file', 'error');
      return;
    }
    setBusy(true);
    try {
      const ext = gFile.name.split('.').pop() || 'webp';
      const path = `cms-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from('gallery-media').upload(path, gFile, { upsert: true });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from('gallery-media').getPublicUrl(path);
      const { error: insErr } = await supabase.from('gallery_items').insert([
        {
          title: gTitle.trim(),
          category: gCategory,
          fabric: gFabric.trim() || 'Pure Silk',
          caption: gCaption.trim(),
          image_url: pub.publicUrl,
          is_published: true,
        },
      ]);
      if (insErr) throw insErr;

      setGTitle('');
      setGCaption('');
      setGFile(null);
      showToast('Gallery photo published to live site');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddOffer = async (e) => {
    e.preventDefault();
    if (!oTitle.trim() || !oDesc.trim()) {
      showToast('Please enter offer title and description', 'error');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from('seasonal_offers').insert([
        {
          title: oTitle.trim(),
          badge: oBadge.trim() || 'Seasonal Offer',
          description: oDesc.trim(),
          discount_note: oDiscount.trim(),
          valid_until: oValid.trim(),
          is_active: true,
        },
      ]);
      if (error) throw error;
      setOTitle('');
      setODesc('');
      setODiscount('');
      setOValid('');
      showToast('Seasonal offer published');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save offer', 'error');
    } finally {
      setBusy(false);
    }
  };

  const toggleGalleryPublish = async (row) => {
    await supabase.from('gallery_items').update({ is_published: !row.is_published }).eq('id', row.id);
    loadData();
  };

  const deleteGalleryRow = async (id) => {
    await supabase.from('gallery_items').delete().eq('id', id);
    showToast('Gallery item removed');
    loadData();
  };

  const toggleOfferActive = async (row) => {
    await supabase.from('seasonal_offers').update({ is_active: !row.is_active }).eq('id', row.id);
    loadData();
  };

  const deleteOfferRow = async (id) => {
    await supabase.from('seasonal_offers').delete().eq('id', id);
    showToast('Offer deleted');
    loadData();
  };

  return (
    <AdminLayout title="Gallery & Offers CMS">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              Boutique CMS Manager
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Publish new bridal photos and seasonal Muhurtham offers directly to the live website without code changes.
            </p>
          </div>
          <div className="inline-flex rounded border border-outline-strong bg-surface p-1">
            {[
              ['gallery', `Gallery (${galleryRows.length})`],
              ['offers', `Offers (${offerRows.length})`],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                className={`min-h-[40px] px-4 rounded font-label text-label-md ${
                  tab === k ? 'bg-primary text-on-primary' : 'text-on-surface-muted hover:text-primary'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {tab === 'gallery' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAddPhoto} className="lg:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Add New Gallery Photo</h2>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Title *</span>
                <input
                  type="text"
                  value={gTitle}
                  onChange={(e) => setGTitle(e.target.value)}
                  placeholder="e.g., Golden Temple Kanjeevaram"
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Category</span>
                <select
                  value={gCategory}
                  onChange={(e) => setGCategory(e.target.value)}
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Fabric</span>
                <input
                  type="text"
                  value={gFabric}
                  onChange={(e) => setGFabric(e.target.value)}
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Caption</span>
                <textarea
                  rows={2}
                  value={gCaption}
                  onChange={(e) => setGCaption(e.target.value)}
                  className="p-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Image File (WebP / JPG / PNG, max 5 MB) *</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                  className="text-body-sm"
                />
              </label>
              {gPreviewUrl && (
                <div className="rounded border border-antique-gold/40 overflow-hidden bg-surface-container">
                  <img src={gPreviewUrl} alt="Upload preview" className="w-full h-36 object-cover" />
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
              >
                {busy ? 'Uploading...' : 'Publish Photo'}
              </button>
            </form>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {galleryRows.length === 0 ? (
                <div className="bg-surface border border-outline rounded-lg p-6 text-center text-on-surface-muted font-body text-body-sm">
                  No custom CMS photos yet. The 50 curated portfolio photos remain active on `/gallery`.
                </div>
              ) : (
                galleryRows.map((row) => (
                  <div key={row.id} className="bg-surface border border-outline rounded-lg p-4 flex items-center gap-4">
                    <img src={row.image_url} alt={row.title} className="w-16 h-16 rounded object-cover shrink-0 border border-outline" />
                    <div className="flex-1 min-w-0">
                      <p className="font-title text-title-md text-on-surface truncate">{row.title}</p>
                      <p className="font-body text-body-sm text-on-surface-muted truncate">{row.category} · {row.fabric}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleGalleryPublish(row)}
                      className="px-3 py-1.5 rounded border border-outline text-label-sm font-label"
                    >
                      {row.is_published ? 'Published' : 'Hidden'}
                    </button>
                    {confirmDelete === `g-${row.id}` ? (
                      <>
                        <button
                          type="button"
                          onClick={() => { setConfirmDelete(null); deleteGalleryRow(row.id); }}
                          className="px-3 py-1.5 rounded bg-error text-on-error text-label-sm font-label"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(null)}
                          className="px-2.5 py-1.5 rounded border border-outline text-label-sm font-label"
                        >
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(`g-${row.id}`)}
                        className="px-3 py-1.5 rounded border border-error/40 text-error text-label-sm font-label"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAddOffer} className="lg:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4">
              <h2 className="font-headline text-headline-md text-on-surface">Publish Seasonal Offer</h2>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Offer Title *</span>
                <input
                  type="text"
                  value={oTitle}
                  onChange={(e) => setOTitle(e.target.value)}
                  placeholder="e.g., Muhurtham Trousseau Bundle"
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Badge</span>
                  <input
                    type="text"
                    value={oBadge}
                    onChange={(e) => setOBadge(e.target.value)}
                    className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Discount Highlight</span>
                  <input
                    type="text"
                    value={oDiscount}
                    onChange={(e) => setODiscount(e.target.value)}
                    placeholder="e.g., 15% Off 10+ Sarees"
                    className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Description *</span>
                <textarea
                  rows={3}
                  value={oDesc}
                  onChange={(e) => setODesc(e.target.value)}
                  className="p-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Valid Until</span>
                <input
                  type="text"
                  value={oValid}
                  onChange={(e) => setOValid(e.target.value)}
                  placeholder="e.g., Valid through Feb 2027"
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
              >
                {busy ? 'Saving...' : 'Publish Offer'}
              </button>
            </form>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {offerRows.length === 0 ? (
                <div className="bg-surface border border-outline rounded-lg p-6 text-center text-on-surface-muted font-body text-body-sm">
                  No active CMS offers yet. `/offers` shows the default enquiry notice.
                </div>
              ) : (
                offerRows.map((row) => (
                  <div key={row.id} className="bg-surface border border-outline rounded-lg p-4 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <span className="font-label text-label-sm text-antique-gold-text">{row.badge}</span>
                      <p className="font-title text-title-md text-on-surface">{row.title}</p>
                      <p className="font-body text-body-sm text-on-surface-muted">{row.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleOfferActive(row)}
                        className="px-3 py-1.5 rounded border border-outline text-label-sm font-label"
                      >
                        {row.is_active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteOfferRow(row.id)}
                        className="px-3 py-1.5 rounded border border-error/40 text-error text-label-sm font-label"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
