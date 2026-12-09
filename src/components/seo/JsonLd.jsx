import React, { useEffect } from 'react';
import { useReviews } from '../../context/ReviewsContext';

export default function JsonLd() {
  const { stats } = useReviews();

  useEffect(() => {
    const schema = {
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Lakshy Saree Draping',
      description:
        'Bespoke saree pre-pleating, bridal saree draping, and wedding event styling by Mrs. Poonguzhali.',
      url: 'https://lakshysareedraping.vercel.app',
      image: 'https://lakshysareedraping.vercel.app/assets/logo/lakshy-og-banner.jpg',
      telephone: '+91-8946092718',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'No. 38, 7th Street, West Anna Nagar, Narayanapuram',
        addressLocality: 'Pallikaranai, Chennai',
        addressRegion: 'Tamil Nadu',
        postalCode: '600100',
        addressCountry: 'IN',
      },
      areaServed: ['Pallikaranai', 'Chennai', 'Chengalpattu', 'Kancheepuram'],
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
          opens: '07:00',
          closes: '21:00',
        },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Saree Pre-Pleating & Bridal Draping Services',
        itemListElement: [
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Saree Pre-Pleating & Travel Box-Folding' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Signature Bridal Saree Draping' } },
          { '@type': 'Offer', itemOffered: { '@type': 'Service', name: 'Wedding & Family Group Draping' } },
        ],
      },
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: String(stats?.avg || '4.8'),
        reviewCount: String(Math.max(1, Number(stats?.total || 4))),
        bestRating: '5',
        worstRating: '1',
      },
    };

    let script = document.getElementById('lakshy-json-ld');
    if (!script) {
      script = document.createElement('script');
      script.id = 'lakshy-json-ld';
      script.type = 'application/ld+json';
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(schema);

    return () => {
      const existing = document.getElementById('lakshy-json-ld');
      if (existing) existing.remove();
    };
  }, [stats]);

  return null;
}
