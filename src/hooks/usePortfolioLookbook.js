import { useEffect, useState, useMemo, useCallback } from 'react';
import { GALLERY_ITEMS } from '../data/galleryItems';
import { supabase, isSupabaseConfigured } from '../lib/supabaseClient';
import { useSiteConfig } from '../context/SiteConfigContext';

export const LOOKBOOK_COLLECTIONS = [
  'All Looks',
  'Bridal Muhurtham',
  'Kanjeevaram Silk',
  'Pre-Pleating & Box Fold',
  'Reception & Tissue',
  'Madisar & Traditional',
];

export function matchesCollection(item, collection) {
  if (!collection || collection === 'All Looks') return true;
  const hay = `${item.category} ${item.fabric} ${item.title} ${item.caption}`.toLowerCase();
  switch (collection) {
    case 'Bridal Muhurtham':
      return item.category === 'Bridal Draping' || hay.includes('muhurtham') || hay.includes('bridal');
    case 'Kanjeevaram Silk':
      return hay.includes('kanjeevaram');
    case 'Pre-Pleating & Box Fold':
      return item.serviceMode === 'pre-pleating';
    case 'Reception & Tissue':
      return (
        hay.includes('organza') ||
        hay.includes('tissue') ||
        hay.includes('reception') ||
        hay.includes('floating') ||
        hay.includes('sangeet') ||
        hay.includes('banarasi') ||
        item.category === 'Wedding Draping'
      );
    case 'Madisar & Traditional':
      return item.category === 'Traditional Saree Styling' || hay.includes('madisar') || hay.includes('temple');
    default:
      return true;
  }
}

export function inferDrapeStyle(item) {
  const hay = `${item.title} ${item.fabric} ${item.caption} ${item.category}`.toLowerCase();
  if (hay.includes('madisar')) return 'Madisar';
  if (hay.includes('floating') || hay.includes('organza') || hay.includes('reception')) return 'Floating Pallu';
  if (item.category === 'Wedding Draping') return 'Classic Pleated';
  return 'Bridal Muhurtham';
}

export function computeLookMeta(item, settings) {
  const isPrePleat =
    item.category === 'Saree Pre-Pleating' || item.serviceRoute === '/services/pre-pleating';
  const serviceMode = isPrePleat ? 'pre-pleating' : 'draping';
  const fabricLower = String(item.fabric || '').toLowerCase();
  const titleLower = String(item.title || '').toLowerCase();

  const isMadisar = fabricLower.includes('madisar') || titleLower.includes('madisar');
  const isHeavyZari =
    fabricLower.includes('kanjeevaram') ||
    fabricLower.includes('zari') ||
    fabricLower.includes('banarasi');

  const addon = isMadisar
    ? Number(settings.madisar_addon ?? 500)
    : isHeavyZari
      ? Number(settings.heavy_zari_addon ?? 100)
      : 0;

  const base = isPrePleat
    ? Number(settings.pre_pleating_rate ?? 350)
    : Number(settings.bridal_draping_rate ?? 3500);

  const startingPrice = Math.max(0, base + addon);

  const fitSpecs = isPrePleat
    ? [
        'Calibrated 6-pleat waist & shoulder fall tailored to height',
        'Zari-safe warm steam finish with acid-free travel box fold',
        'Ready in 24–48 hrs (12h express priority option available)',
      ]
    : isMadisar
      ? [
          'Authentic 9-yard Iyer / Iyengar Madisar ceremonial pin placement',
          'Reinforced waist tuck built for comfortable floor seating',
          'Includes full on-site Muhurtham venue readiness check',
        ]
      : [
          'Precision bridal shoulder pleats sculpted around temple jewelry',
          'Invisible micro-pinning safe for delicate pure silk & organza',
          'On-site draping at home, studio, or wedding mandapam',
        ];

  return {
    serviceMode,
    serviceBadge: isPrePleat
      ? 'Pre-Pleating'
      : item.category === 'Wedding Draping'
        ? 'Event Draping'
        : 'Bridal Draping',
    startingPrice,
    priceUnit: isPrePleat ? 'per saree' : 'per bridal session',
    fitSpecs,
    drapeStyle: inferDrapeStyle(item),
  };
}

export function buildBookingDraftForLook(item) {
  const styleNote = `Requested Look #${item.displayNumber}: ${item.title} (${item.fabric} · Est. from ₹${item.startingPrice.toLocaleString('en-IN')})`;
  if (item.serviceMode === 'pre-pleating') {
    return {
      route: '/booking/pre-pleating/step-1',
      mode: 'pre-pleating',
      patch: {
        service: 'Saree Pre-Pleating',
        serviceMode: 'pre-pleating',
        qty: 1,
        foldStyle: 'Travel Box-Fold',
        fabrics: [{ fabric: item.fabric, handling: item.title }],
        notes: styleNote,
      },
    };
  }
  return {
    route: '/booking/draping/step-1',
    mode: 'draping',
    patch: {
      service: 'Bridal & Event Draping',
      serviceMode: 'draping',
      eventType: item.category === 'Wedding Draping' ? 'Family function' : 'Wedding',
      drapeStyle: item.drapeStyle || inferDrapeStyle(item),
      peopleCount: '1',
      notes: styleNote,
    },
  };
}

export default function usePortfolioLookbook() {
  const { settings } = useSiteConfig();
  const [cmsRows, setCmsRows] = useState([]);
  const [loadingCms, setLoadingCms] = useState(isSupabaseConfigured);

  const loadCms = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setLoadingCms(false);
      return;
    }
    try {
      const { data, error } = await supabase
        .from('gallery_items')
        .select('*')
        .eq('is_published', true)
        .order('is_featured', { ascending: false })
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        setCmsRows(data);
      }
    } finally {
      setLoadingCms(false);
    }
  }, []);

  useEffect(() => {
    loadCms();
  }, [loadCms]);

  const looks = useMemo(() => {
    const dynamic = cmsRows.map((r, i) => ({
      id: r.id,
      lookKey: `cms-${r.id}`,
      displayNumber: `CMS-${i + 1}`,
      category: r.category || 'Bridal Draping',
      title: r.title,
      fabric: r.fabric || 'Pure Silk',
      caption: r.caption || 'Custom curated showcase from Lakshy Saree Draping Studio.',
      image: r.image_url,
      serviceRoute: r.service_route || '/services/bridal-draping',
      isFeatured: Boolean(r.is_featured),
      isCms: true,
      alt: `${r.title} — ${r.fabric || 'Pure Silk'}`,
    }));

    const staticNormalized = GALLERY_ITEMS.map((g) => ({
      ...g,
      lookKey: `look-${g.id}`,
      displayNumber: String(g.id).padStart(2, '0'),
      isFeatured: g.id <= 6,
      isCms: false,
    }));

    return [...dynamic, ...staticNormalized].map((item, idx) => {
      const meta = computeLookMeta(item, settings);
      return {
        ...item,
        ...meta,
        viewerIndex: idx,
      };
    });
  }, [cmsRows, settings]);

  return {
    looks,
    loadingCms,
    reloadLookbook: loadCms,
  };
}
