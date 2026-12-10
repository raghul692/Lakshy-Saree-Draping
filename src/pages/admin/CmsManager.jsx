import React, { useEffect, useState } from 'react';
import AdminLayout from '../../components/layout/AdminLayout';
import ModalDialog from '../../components/common/ModalDialog';
import CmsSiteContentTab from '../../components/admin/CmsSiteContentTab';
import { getSupabase, isSupabaseConfigured } from '../../lib/supabaseClient';
import { useToast } from '../../context/ToastContext';
import { compressImageFile } from '../../lib/imageCompress';
import { logAdminAction } from '../../lib/auditLogger';

const CATEGORIES = ['Bridal Draping', 'Saree Pre-Pleating', 'Wedding Draping', 'Traditional Saree Styling'];

function extractStoragePath(row) {
  if (row?.storage_path) return row.storage_path;
  const marker = '/gallery-media/';
  const idx = String(row?.image_url || '').indexOf(marker);
  if (idx >= 0) {
    return decodeURIComponent(row.image_url.slice(idx + marker.length).split('?')[0]);
  }
  return '';
}

export default function CmsManager() {
  const { showToast } = useToast();
  const [tab, setTab] = useState('gallery');
  const [galleryRows, setGalleryRows] = useState([]);
  const [offerRows, setOfferRows] = useState([]);
  const [busy, setBusy] = useState(false);

  // Add gallery form
  const [gTitle, setGTitle] = useState('');
  const [gCategory, setGCategory] = useState(CATEGORIES[0]);
  const [gFabric, setGFabric] = useState('Kanjeevaram Silk');
  const [gCaption, setGCaption] = useState('');
  const [gFeatured, setGFeatured] = useState(false);
  const [gPriceInr, setGPriceInr] = useState('');
  const [gFitSpecs, setGFitSpecs] = useState('');
  const [gFile, setGFile] = useState(null);
  const [gPreviewUrl, setGPreviewUrl] = useState('');
  const [dragGalleryIdx, setDragGalleryIdx] = useState(null);

  // Edit gallery modal
  const [editGallery, setEditGallery] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null); // { kind: 'gallery' | 'offer', row }

  // Add offer form
  const [oTitle, setOTitle] = useState('');
  const [oBadge, setOBadge] = useState('Muhurtham Special');
  const [oDesc, setODesc] = useState('');
  const [oDiscount, setODiscount] = useState('');
  const [oValid, setOValid] = useState('');
  const [oStartsAt, setOStartsAt] = useState('');
  const [oEndsAt, setOEndsAt] = useState('');

  // Edit offer modal
  const [editOffer, setEditOffer] = useState(null);

  const loadData = async () => {
    const supabase = await getSupabase();
    if (!isSupabaseConfigured || !supabase) return;
    const [gRes, oRes] = await Promise.all([
      supabase
        .from('gallery_items')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('seasonal_offers').select('*').order('created_at', { ascending: false }),
    ]);
    if (!gRes.error && gRes.data) setGalleryRows(gRes.data);
    if (!oRes.error && oRes.data) setOfferRows(oRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleFilePick = (file) => {
    if (gPreviewUrl && gPreviewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(gPreviewUrl);
    }
    if (!file) {
      setGFile(null);
      setGPreviewUrl('');
      return;
    }
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (WebP, JPG, or PNG).', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Source image must be under 10 MB.', 'error');
      return;
    }
    setGFile(file);
    setGPreviewUrl(URL.createObjectURL(file));
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!gTitle.trim() || !gFile) {
      showToast('Please enter a title and choose an image file.', 'error');
      return;
    }
    setBusy(true);
    try {
      const supabase = await getSupabase();
      if (!supabase) throw new Error('Supabase unavailable');
      const optimized = await compressImageFile(gFile, { maxWidth: 1600, quality: 0.85 });
      const ext = optimized.name.split('.').pop() || 'webp';
      const path = `cms-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('gallery-media')
        .upload(path, optimized, { upsert: true, contentType: optimized.type || 'image/webp' });
      if (upErr) throw upErr;

      const { data: pub } = supabase.storage.from('gallery-media').getPublicUrl(path);
      const nextSort = galleryRows.length > 0 ? Math.max(...galleryRows.map((r) => Number(r.sort_order || 0))) + 1 : 1;
      const parsedPrice = Number(gPriceInr) > 0 ? Math.round(Number(gPriceInr)) : null;
      const parsedSpecs = String(gFitSpecs || '')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const { data: inserted, error: insErr } = await supabase
        .from('gallery_items')
        .insert([
          {
            title: gTitle.trim(),
            category: gCategory,
            fabric: gFabric.trim() || 'Pure Silk',
            caption: gCaption.trim(),
            image_url: pub.publicUrl,
            storage_path: path,
            is_featured: gFeatured,
            price_inr: parsedPrice,
            fit_specs: parsedSpecs,
            is_published: true,
            sort_order: nextSort,
          },
        ])
        .select()
        .single();
      if (insErr) {
        await supabase.storage.from('gallery-media').remove([path]).catch(() => {});
        throw insErr;
      }

      await logAdminAction({
        action: 'GALLERY_CREATED',
        targetType: 'gallery_items',
        targetId: inserted.id,
        summary: `Uploaded gallery photo "${inserted.title}" (${path})`,
        afterData: inserted,
      });

      setGTitle('');
      setGCaption('');
      setGFeatured(false);
      setGPriceInr('');
      setGFitSpecs('');
      setGFile(null);
      setGPreviewUrl('');
      showToast('Compressed image uploaded & published to live gallery!', 'success');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveGalleryEdit = async (e) => {
    e.preventDefault();
    if (!editGallery) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const { id, title, category, fabric, caption, is_featured, price_inr, fitSpecsText } = editGallery;
    const parsedPrice = Number(price_inr) > 0 ? Math.round(Number(price_inr)) : null;
    const parsedSpecs =
      fitSpecsText !== undefined
        ? String(fitSpecsText)
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean)
        : Array.isArray(editGallery.fit_specs)
          ? editGallery.fit_specs
          : [];
    const { error } = await supabase
      .from('gallery_items')
      .update({
        title: title.trim(),
        category,
        fabric: fabric.trim(),
        caption: caption.trim(),
        is_featured: Boolean(is_featured),
        price_inr: parsedPrice,
        fit_specs: parsedSpecs,
      })
      .eq('id', id);
    if (error) {
      showToast(error.message || 'Could not update photo details', 'error');
      return;
    }
    await logAdminAction({
      action: 'GALLERY_UPDATED',
      targetType: 'gallery_items',
      targetId: id,
      summary: `Edited gallery item "${title}"`,
    });
    setEditGallery(null);
    showToast('Gallery details updated.', 'success');
    loadData();
  };

  const reorderGalleryRows = async (fromIdx, toIdx) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || toIdx >= galleryRows.length) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const next = [...galleryRows];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setGalleryRows(next);
    const results = await Promise.all(
      next.map((row, i) => supabase.from('gallery_items').update({ sort_order: i + 1 }).eq('id', row.id))
    );
    const err = results.find((r) => r.error)?.error;
    if (err) showToast(err.message || 'Could not save order', 'error');
    else {
      await logAdminAction({
        action: 'GALLERY_REORDERED',
        targetType: 'gallery_items',
        targetId: 'batch',
        summary: `Reordered ${next.length} gallery looks`,
      });
      loadData();
    }
  };

  const moveGalleryItem = async (idx, dir) => {
    await reorderGalleryRows(idx, idx + dir);
  };

  const toggleGalleryPublish = async (row) => {
    const supabase = await getSupabase();
    if (!supabase) return;
    const { error } = await supabase
      .from('gallery_items')
      .update({ is_published: !row.is_published })
      .eq('id', row.id);
    if (!error) loadData();
  };

  const handleAddOffer = async (e) => {
    e.preventDefault();
    if (!oTitle.trim() || !oDesc.trim()) {
      showToast('Please enter offer title and description.', 'error');
      return;
    }
    setBusy(true);
    try {
      const supabase = await getSupabase();
      if (!supabase) throw new Error('Supabase unavailable');
      const { data: inserted, error } = await supabase
        .from('seasonal_offers')
        .insert([
          {
            title: oTitle.trim(),
            badge: oBadge.trim() || 'Seasonal Offer',
            description: oDesc.trim(),
            discount_note: oDiscount.trim(),
            valid_until: oValid.trim(),
            starts_at: oStartsAt || null,
            ends_at: oEndsAt || null,
            is_active: true,
          },
        ])
        .select()
        .single();
      if (error) throw error;
      await logAdminAction({
        action: 'OFFER_CREATED',
        targetType: 'seasonal_offers',
        targetId: inserted.id,
        summary: `Published seasonal offer "${inserted.title}"`,
        afterData: inserted,
      });
      setOTitle('');
      setODesc('');
      setODiscount('');
      setOValid('');
      setOStartsAt('');
      setOEndsAt('');
      showToast('Seasonal offer published live.', 'success');
      await loadData();
    } catch (err) {
      showToast(err.message || 'Failed to save offer', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveOfferEdit = async (e) => {
    e.preventDefault();
    if (!editOffer) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const { id, title, badge, description, discount_note, valid_until, starts_at, ends_at } = editOffer;
    const { error } = await supabase
      .from('seasonal_offers')
      .update({
        title: title.trim(),
        badge: badge.trim(),
        description: description.trim(),
        discount_note: discount_note.trim(),
        valid_until: valid_until.trim(),
        starts_at: starts_at || null,
        ends_at: ends_at || null,
      })
      .eq('id', id);
    if (error) {
      showToast(error.message || 'Failed to update offer', 'error');
      return;
    }
    await logAdminAction({
      action: 'OFFER_UPDATED',
      targetType: 'seasonal_offers',
      targetId: id,
      summary: `Updated seasonal offer "${title}"`,
    });
    setEditOffer(null);
    showToast('Offer updated.', 'success');
    loadData();
  };

  const toggleOfferActive = async (row) => {
    const supabase = await getSupabase();
    await supabase?.from('seasonal_offers').update({ is_active: !row.is_active }).eq('id', row.id);
    loadData();
  };

  const confirmDeleteAction = async () => {
    if (!deleteTarget) return;
    const supabase = await getSupabase();
    if (!supabase) return;
    const { kind, row } = deleteTarget;
    if (kind === 'gallery') {
      const storagePath = extractStoragePath(row);
      if (storagePath) {
        const { error: stErr } = await supabase.storage.from('gallery-media').remove([storagePath]);
        if (stErr) {
          showToast(`Storage warning (${stErr.message}); removing DB record.`, 'warning');
        }
      }
      const { error: dbErr } = await supabase.from('gallery_items').delete().eq('id', row.id);
      if (dbErr) {
        showToast(dbErr.message || 'Failed to delete gallery item', 'error');
        return;
      }
      await logAdminAction({
        action: 'GALLERY_DELETED',
        targetType: 'gallery_items',
        targetId: row.id,
        summary: `Deleted gallery item "${row.title}" and storage object "${storagePath}"`,
        beforeData: row,
      });
      showToast('Gallery photo & Storage file deleted cleanly.', 'success');
    } else if (kind === 'offer') {
      const { error } = await supabase.from('seasonal_offers').delete().eq('id', row.id);
      if (error) {
        showToast(error.message || 'Failed to delete offer', 'error');
        return;
      }
      await logAdminAction({
        action: 'OFFER_DELETED',
        targetType: 'seasonal_offers',
        targetId: row.id,
        summary: `Deleted seasonal offer "${row.title}"`,
        beforeData: row,
      });
      showToast('Offer deleted.', 'success');
    }
    setDeleteTarget(null);
    loadData();
  };

  return (
    <AdminLayout title="Gallery & Offers CMS">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-display-md-mobile md:text-display-md text-on-surface">
              Boutique CMS &amp; Media Storage
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted">
              Auto-compressed WebP uploads, keyboard and arrow-button ordering, featured flags, atomic storage cleanup, and scheduled Muhurtham offers.
            </p>
          </div>
          <div className="inline-flex flex-wrap rounded border border-outline-strong bg-surface p-1" role="tablist" aria-label="CMS sections">
            {[
              ['gallery', `Gallery (${galleryRows.length})`],
              ['offers', `Offers (${offerRows.length})`],
              ['content', 'Site Content & FAQs'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className={`min-h-[44px] px-4 rounded font-label text-label-md ${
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
            <form onSubmit={handleAddPhoto} className="lg:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4 h-fit">
              <h2 className="font-headline text-headline-md text-on-surface">Upload New Gallery Photo</h2>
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
              <div className="grid grid-cols-2 gap-3">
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
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Caption</span>
                <textarea
                  rows={2}
                  value={gCaption}
                  onChange={(e) => setGCaption(e.target.value)}
                  className="p-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Custom Price INR (Optional)</span>
                  <input
                    type="number"
                    min={0}
                    value={gPriceInr}
                    onChange={(e) => setGPriceInr(e.target.value)}
                    placeholder="e.g., 450 or 1000"
                    className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono tabular-nums"
                  />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Fit Specs (1 per line)</span>
                  <textarea
                    rows={2}
                    value={gFitSpecs}
                    onChange={(e) => setGFitSpecs(e.target.value)}
                    placeholder="Precision 6-pleat pallu"
                    className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm"
                  />
                </label>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={gFeatured} onChange={(e) => setGFeatured(e.target.checked)} className="rounded text-primary" />
                <span className="font-label text-label-sm text-on-surface">Mark as Featured Portfolio Piece</span>
              </label>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const dropped = e.dataTransfer?.files?.[0];
                  if (dropped) handleFilePick(dropped);
                }}
                className="flex flex-col gap-2"
              >
                <span className="font-label text-label-sm">Image File (Drag &amp; Drop or Browse · Auto-WebP) *</span>
                <label className="cursor-pointer rounded-lg border-2 border-dashed border-antique-gold/60 bg-silk-warm/40 hover:bg-silk-warm/70 p-4 text-center flex flex-col items-center gap-1.5 transition-colors">
                  <span className="material-symbols-outlined text-primary text-headline-md" aria-hidden="true">cloud_download</span>
                  <span className="font-label text-label-sm text-primary">
                    {gFile ? `${gFile.name} (${Math.round(gFile.size / 1024)} KB)` : 'Drop saree photo here or click to browse'}
                  </span>
                  <span className="font-body text-[11px] text-on-surface-muted">
                    JPG, PNG, or WebP up to 10 MB — compressed automatically before upload
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFilePick(e.target.files?.[0] || null)}
                    className="sr-only"
                  />
                </label>
              </div>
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
                {busy ? 'Compressing & Uploading...' : 'Publish Photo'}
              </button>
            </form>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {galleryRows.length === 0 ? (
                <div className="bg-surface border border-outline rounded-lg p-6 text-center text-on-surface-muted font-body text-body-sm">
                  No custom CMS photos uploaded yet. Static curated portfolio remains live on `/gallery`.
                </div>
              ) : (
                galleryRows.map((row, idx) => (
                  <div
                    key={row.id}
                    draggable
                    onDragStart={() => setDragGalleryIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragGalleryIdx !== null) reorderGalleryRows(dragGalleryIdx, idx);
                      setDragGalleryIdx(null);
                    }}
                    className={`bg-surface border rounded-lg p-4 flex flex-wrap sm:flex-nowrap items-center gap-3 transition-colors ${
                      dragGalleryIdx === idx ? 'border-primary bg-silk-warm/40' : 'border-outline'
                    }`}
                  >
                    <div className="flex sm:flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        onKeyDown={(e) => {
                          if (e.key === 'ArrowUp' && idx > 0) {
                            e.preventDefault();
                            reorderGalleryRows(idx, idx - 1);
                          } else if (e.key === 'ArrowDown' && idx < galleryRows.length - 1) {
                            e.preventDefault();
                            reorderGalleryRows(idx, idx + 1);
                          }
                        }}
                        aria-label={`Drag handle for ${row.title}: press Arrow Up or Down to reorder`}
                        title="Drag to reorder or press Arrow Up / Arrow Down"
                        className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center cursor-grab text-on-surface-muted hover:text-primary"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">drag_indicator</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveGalleryItem(idx, -1)}
                        aria-label={`Move ${row.title} up`}
                        className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_upward</span>
                      </button>
                      <button
                        type="button"
                        disabled={idx === galleryRows.length - 1}
                        onClick={() => moveGalleryItem(idx, 1)}
                        aria-label={`Move ${row.title} down`}
                        className="min-w-[44px] min-h-[44px] rounded border border-outline-strong flex items-center justify-center disabled:opacity-30"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_downward</span>
                      </button>
                    </div>
                    <img src={row.image_url} alt={row.title} className="w-16 h-16 rounded object-cover shrink-0 border border-outline" />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-title text-title-md text-on-surface truncate">{row.title}</p>
                        {row.is_featured && (
                          <span className="px-2 py-0.5 rounded-full bg-gold-container text-on-gold-container font-label text-[10px]">
                            Featured
                          </span>
                        )}
                        {Number(row.price_inr) > 0 && (
                          <span className="px-2 py-0.5 rounded bg-silk-warm text-primary font-mono text-[11px] tabular-nums">
                            ₹{Number(row.price_inr).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <p className="font-body text-body-sm text-on-surface-muted truncate">
                        {row.category} · {row.fabric}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setEditGallery({
                            ...row,
                            fitSpecsText: Array.isArray(row.fit_specs) ? row.fit_specs.join('\n') : '',
                          })
                        }
                        className="min-h-[44px] px-3.5 rounded border border-outline-strong text-label-sm font-label text-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleGalleryPublish(row)}
                        className="min-h-[44px] px-3.5 rounded border border-outline text-label-sm font-label"
                      >
                        {row.is_published ? 'Published' : 'Hidden'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'gallery', row })}
                        className="min-h-[44px] px-3.5 rounded border border-error/40 text-error text-label-sm font-label"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : tab === 'offers' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleAddOffer} className="lg:col-span-5 bg-surface border border-outline rounded-lg p-5 flex flex-col gap-4 h-fit">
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
                  <span className="font-label text-label-sm">Valid Text</span>
                  <input
                    type="text"
                    value={oValid}
                    onChange={(e) => setOValid(e.target.value)}
                    placeholder="Till Dec 31"
                    className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">Start Date</span>
                  <input type="date" value={oStartsAt} onChange={(e) => setOStartsAt(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm">End Date</span>
                  <input type="date" value={oEndsAt} onChange={(e) => setOEndsAt(e.target.value)} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
                </label>
              </div>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Discount Highlight</span>
                <input
                  type="text"
                  value={oDiscount}
                  onChange={(e) => setODiscount(e.target.value)}
                  placeholder="e.g., Flat ₹500 Off on 8+ Sarees"
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Description *</span>
                <textarea
                  rows={3}
                  value={oDesc}
                  onChange={(e) => setODesc(e.target.value)}
                  className="p-3 rounded border border-outline-strong bg-surface"
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-secondary disabled:opacity-60"
              >
                {busy ? 'Publishing...' : 'Publish Offer'}
              </button>
            </form>

            <div className="lg:col-span-7 flex flex-col gap-3">
              {offerRows.length === 0 ? (
                <div className="bg-surface border border-outline rounded-lg p-6 text-center text-on-surface-muted font-body text-body-sm">
                  No seasonal offers published yet. `/offers` shows the direct enquiry card when empty.
                </div>
              ) : (
                offerRows.map((row) => (
                  <div key={row.id} className="bg-surface border border-outline rounded-lg p-4 flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <span className="px-2 py-0.5 rounded bg-gold-container text-on-gold-container font-label text-[11px]">
                        {row.badge}
                      </span>
                      <p className="font-headline text-headline-sm text-on-surface mt-1">{row.title}</p>
                      {row.discount_note && <p className="font-label text-label-sm text-primary">{row.discount_note}</p>}
                      <p className="font-body text-body-sm text-on-surface-muted mt-1">{row.description}</p>
                      {(row.starts_at || row.ends_at) && (
                        <p className="font-mono text-[12px] text-on-surface-muted mt-1 tabular-nums">
                          Window: {row.starts_at || 'Now'} → {row.ends_at || 'Ongoing'}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEditOffer({ ...row })}
                        className="min-h-[44px] px-3.5 rounded border border-outline-strong text-label-sm font-label text-primary"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleOfferActive(row)}
                        className="min-h-[44px] px-3.5 rounded border border-outline text-label-sm font-label"
                      >
                        {row.is_active ? 'Active' : 'Paused'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'offer', row })}
                        className="min-h-[44px] px-3.5 rounded border border-error/40 text-error text-label-sm font-label"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <CmsSiteContentTab />
        )}
      </div>

      {/* Edit Gallery Modal */}
      <ModalDialog open={Boolean(editGallery)} onClose={() => setEditGallery(null)} titleId="edit-gallery-title">
        <h2 id="edit-gallery-title" className="font-headline text-headline-md text-on-surface">Edit Gallery Photo</h2>
        {editGallery && (
          <form onSubmit={handleSaveGalleryEdit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Title *</span>
              <input type="text" required value={editGallery.title} onChange={(e) => setEditGallery({ ...editGallery, title: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Category</span>
                <select value={editGallery.category} onChange={(e) => setEditGallery({ ...editGallery, category: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface">
                  {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Fabric</span>
                <input type="text" value={editGallery.fabric} onChange={(e) => setEditGallery({ ...editGallery, fabric: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Caption</span>
              <textarea rows={2} value={editGallery.caption || ''} onChange={(e) => setEditGallery({ ...editGallery, caption: e.target.value })} className="p-3 rounded border border-outline-strong bg-surface" />
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Custom Starting Price (INR)</span>
                <input
                  type="number"
                  min={0}
                  value={editGallery.price_inr ?? ''}
                  onChange={(e) => setEditGallery({ ...editGallery, price_inr: e.target.value })}
                  placeholder="Auto by category if empty"
                  className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono tabular-nums"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Custom Fit Specs (1 per line)</span>
                <textarea
                  rows={2}
                  value={editGallery.fitSpecsText ?? ''}
                  onChange={(e) => setEditGallery({ ...editGallery, fitSpecsText: e.target.value })}
                  className="p-2.5 rounded border border-outline-strong bg-surface text-body-sm"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={Boolean(editGallery.is_featured)} onChange={(e) => setEditGallery({ ...editGallery, is_featured: e.target.checked })} className="rounded text-primary" />
              <span className="font-label text-label-sm">Featured Portfolio Item</span>
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditGallery(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
              <button type="submit" className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">Save Changes</button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Edit Offer Modal */}
      <ModalDialog open={Boolean(editOffer)} onClose={() => setEditOffer(null)} titleId="edit-offer-title">
        <h2 id="edit-offer-title" className="font-headline text-headline-md text-on-surface">Edit Seasonal Offer</h2>
        {editOffer && (
          <form onSubmit={handleSaveOfferEdit} className="flex flex-col gap-3.5">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Title *</span>
              <input type="text" required value={editOffer.title} onChange={(e) => setEditOffer({ ...editOffer, title: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Badge</span>
                <input type="text" value={editOffer.badge} onChange={(e) => setEditOffer({ ...editOffer, badge: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Valid Text</span>
                <input type="text" value={editOffer.valid_until || ''} onChange={(e) => setEditOffer({ ...editOffer, valid_until: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">Start Date</span>
                <input type="date" value={editOffer.starts_at || ''} onChange={(e) => setEditOffer({ ...editOffer, starts_at: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm">End Date</span>
                <input type="date" value={editOffer.ends_at || ''} onChange={(e) => setEditOffer({ ...editOffer, ends_at: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface font-mono" />
              </label>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Discount Note</span>
              <input type="text" value={editOffer.discount_note || ''} onChange={(e) => setEditOffer({ ...editOffer, discount_note: e.target.value })} className="min-h-[44px] px-3 rounded border border-outline-strong bg-surface" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm">Description *</span>
              <textarea rows={3} required value={editOffer.description} onChange={(e) => setEditOffer({ ...editOffer, description: e.target.value })} className="p-3 rounded border border-outline-strong bg-surface" />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEditOffer(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
              <button type="submit" className="min-h-[44px] px-5 rounded bg-primary text-on-primary font-label text-label-md">Save Changes</button>
            </div>
          </form>
        )}
      </ModalDialog>

      {/* Atomic Delete Confirmation Modal */}
      <ModalDialog open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} titleId="cms-delete-title" maxWidthClass="max-w-md">
        <h2 id="cms-delete-title" className="font-headline text-headline-md text-on-surface">
          {deleteTarget?.kind === 'gallery' ? 'Delete Gallery Photo & Storage File?' : 'Delete Seasonal Offer?'}
        </h2>
        <p className="font-body text-body-md text-on-surface-muted">
          {deleteTarget?.kind === 'gallery'
            ? `This permanently deletes "${deleteTarget?.row?.title}" from Supabase DB and removes its image file from gallery-media Storage.`
            : `This permanently deletes "${deleteTarget?.row?.title}" from live offers.`}
        </p>
        <div className="flex justify-end gap-3 pt-2">
          <button type="button" onClick={() => setDeleteTarget(null)} className="min-h-[44px] px-4 rounded border border-outline-strong font-label text-label-md">Cancel</button>
          <button type="button" onClick={confirmDeleteAction} className="min-h-[44px] px-4 rounded bg-error text-on-error font-label text-label-md">Confirm Delete</button>
        </div>
      </ModalDialog>
    </AdminLayout>
  );
}
