/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Turf, Review } from '../types';
import { AMENITIES } from '../data';

interface TurfDetailsProps {
  turf: Turf;
  reviews: Review[];
  wishlist: string[];
  onToggleWishlist: (turfId: string) => void;
  onGoBack: () => void;
  onOpenBooking: (turfId: string) => void;
}

export default function TurfDetails({
  turf,
  reviews,
  wishlist,
  onToggleWishlist,
  onGoBack,
  onOpenBooking
}: TurfDetailsProps) {
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [readMore, setReadMore] = useState(false);
  const isFavorite = wishlist.includes(turf.id);

  // Filter reviews for this turf
  const turfReviews = reviews.filter(r => r.turfId === turf.id);

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: turf.name,
        text: `Check out ${turf.name} on TurfTime!`,
        url: window.location.href
      }).catch(() => {});
    } else {
      alert(`Share link copied: ${turf.name} - ${turf.location}`);
    }
  };

  return (
    <div className="space-y-lg pb-32">
      {/* Top Navigation Overlay */}
      <div className="flex justify-between items-center py-4 bg-white/70 backdrop-blur-md rounded-2xl px-4 border border-outline-variant/10">
        <button
          onClick={onGoBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors active:scale-95"
        >
          <span className="material-symbols-outlined text-on-surface">arrow_back</span>
        </button>
        <div className="flex gap-sm">
          <button
            onClick={handleShare}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors active:scale-95"
          >
            <span className="material-symbols-outlined text-on-surface">share</span>
          </button>
          <button
            onClick={() => onToggleWishlist(turf.id)}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors active:scale-95"
          >
            <span
              className={`material-symbols-outlined text-[22px] transition-colors ${
                isFavorite ? 'text-red-500 material-symbols-filled' : 'text-on-surface'
              }`}
              style={{ fontVariationSettings: isFavorite ? "'FILL' 1" : "'FILL' 0" }}
            >
              favorite
            </span>
          </button>
        </div>
      </div>

      {/* Image Gallery Header Carousel */}
      <div className="relative w-full h-[280px] md:h-[360px] rounded-3xl overflow-hidden shadow-sm bg-surface-container">
        <div className="absolute inset-0 flex transition-transform duration-500" style={{ transform: `translateX(-${activeImageIndex * 100}%)` }}>
          {turf.images.map((img, i) => (
            <div key={i} className="min-w-full h-full flex-shrink-0">
              <img src={img} alt={`${turf.name} gallery ${i}`} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>

        {/* Swipe Indicators / Dots */}
        {turf.images.length > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 z-10 bg-black/20 px-3 py-1.5 rounded-full backdrop-blur-sm">
            {turf.images.map((_, i) => (
              <button
                key={i}
                onClick={() => setActiveImageIndex(i)}
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  i === activeImageIndex ? 'bg-white scale-125' : 'bg-white/40'
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* Main Info Card Layout */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-outline-variant/10 space-y-md">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="font-headline-lg text-headline-lg text-on-surface leading-tight">{turf.name}</h1>
            <div className="flex items-center gap-1 text-on-surface-variant mt-2">
              <span className="material-symbols-outlined text-[18px]">location_on</span>
              <span className="font-label-lg text-label-lg">{turf.location}</span>
            </div>
          </div>
          <div className="flex flex-col items-end">
            <div className="flex items-center gap-1 bg-primary/10 text-primary px-3 py-1.5 rounded-xl font-bold">
              <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                star
              </span>
              <span>{turf.rating}</span>
            </div>
            <span className="text-xs text-on-surface-variant/70 mt-1">{turfReviews.length} Reviews</span>
          </div>
        </div>

        {/* Badges / Tags */}
        <div className="flex flex-wrap gap-2 pt-2">
          <span className="bg-surface-container text-on-surface-variant px-3 py-1 rounded-full text-label-md font-semibold">
            FIFA Certified
          </span>
          <span className="bg-surface-container text-on-surface-variant px-3 py-1 rounded-full text-label-md font-semibold">
            {turf.size || (turf.sports && turf.sports.includes('cricket') ? 'Box Cricket Arena' : '7v7 Football')}
          </span>
          <span className="bg-surface-container text-on-surface-variant px-3 py-1 rounded-full text-label-md font-semibold">
            Open 24/7
          </span>
        </div>

        <hr className="border-outline-variant/10" />

        {/* About collapsible description */}
        <div className="space-y-sm">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">About this Arena</h2>
          <p className="text-body-md text-on-surface-variant leading-relaxed">
            {readMore ? turf.description : `${turf.description.slice(0, 150)}...`}
          </p>
          <button
            onClick={() => setReadMore(!readMore)}
            className="text-primary font-label-lg font-semibold hover:underline flex items-center gap-0.5"
          >
            {readMore ? 'Read less' : 'Read more'}
            <span className="material-symbols-outlined text-sm">
              {readMore ? 'expand_less' : 'expand_more'}
            </span>
          </button>
        </div>

        {/* Amenities grid */}
        <div className="space-y-sm pt-2">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Amenities</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-md">
            {AMENITIES.filter(amenity => turf.amenities.includes(amenity.id)).map(amenity => (
              <div
                key={amenity.id}
                className="flex items-center gap-3 p-3 rounded-2xl bg-surface-container-low border border-outline-variant/10 shadow-[0_2px_4px_rgba(0,0,0,0.01)]"
              >
                <span className="material-symbols-outlined text-primary text-[22px]">{amenity.icon}</span>
                <span className="text-label-lg text-on-surface-variant font-medium">{amenity.name}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Location map preview */}
        <div className="space-y-sm pt-2">
          <div className="flex justify-between items-center">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Location</h2>
            <button
              onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(turf.location)}`)}
              className="text-primary font-label-lg text-label-lg flex items-center gap-1 hover:underline"
            >
              Get Directions <span className="material-symbols-outlined text-sm">open_in_new</span>
            </button>
          </div>
          <div className="relative w-full h-44 rounded-2xl overflow-hidden border border-outline-variant/20 shadow-sm cursor-pointer" onClick={() => window.open(`https://maps.google.com/?q=${encodeURIComponent(turf.location)}`)}>
            {/* Display static mock Google Maps preview */}
            <img
              src="https://lh3.googleusercontent.com/aida-public/AB6AXuBEQFUIobdGpsRyhdZ3rGN26QC2RomNbJeliBb8LEWPKbUjThGNXNd0jjBPPYFnJuB9F8hCk4qtd8Y8A5l3cIfQ89ff-9JXEPW2faMkNWAPX4yl19l4tNiGdRTdCQ7GfvTD10wMGrxYKEHvgKorzM9iClzWsWDhcTau5EDrGlLxDp8lO6EQTWeyQFCsJX5v4R0c2SC_QE9FMIMGSA1c8wZHkZAOVilNRB0U6Eh_DDkskMDRyOA1P7eB8a3qaiJQskmkrRFPxDaVXs4"
              alt="Map view pin"
              className="w-full h-full object-cover filter brightness-[0.98]"
            />
            <div className="absolute inset-0 bg-black/10 flex items-center justify-center">
              <div className="bg-white/95 px-4 py-2.5 rounded-full shadow-lg border border-outline-variant/30 flex items-center gap-2">
                <span className="w-3 h-3 bg-primary rounded-full animate-ping"></span>
                <span className="font-label-lg text-label-lg text-on-surface">Interactive Map Pin</span>
              </div>
            </div>
          </div>
        </div>

        {/* Venue Rules section */}
        <div className="space-y-sm pt-2">
          <h2 className="font-headline-sm text-headline-sm text-on-surface">Venue Rules</h2>
          <ul className="space-y-3">
            {turf.rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-3 text-body-md text-on-surface-variant">
                <span className="material-symbols-outlined text-primary text-[20px] mt-0.5" style={{ fontVariationSettings: "'FILL' 1" }}>
                  check_circle
                </span>
                <span className="leading-relaxed">{rule}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Reviews Showcase */}
        {turfReviews.length > 0 && (
          <div className="space-y-md pt-2">
            <h2 className="font-headline-sm text-headline-sm text-on-surface">Reviews & Ratings</h2>
            <div className="space-y-4">
              {turfReviews.map(rev => (
                <div key={rev.id} className="p-4 rounded-2xl bg-surface-container-low border border-outline-variant/10 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-label-lg text-label-lg text-on-surface">{rev.userName}</span>
                    <div className="flex items-center gap-0.5 text-yellow-500">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <span key={i} className="material-symbols-outlined text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>star</span>
                      ))}
                    </div>
                  </div>
                  <p className="text-body-md text-on-surface-variant leading-relaxed">{rev.comment}</p>
                  <p className="text-[10px] text-on-surface-variant/50 text-right">{rev.date}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Sticky Bottom Booking bar */}
      <div className="fixed bottom-0 left-0 w-full bg-white border-t border-outline-variant/10 p-container-margin z-[60] shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
        <div className="max-w-xl mx-auto flex items-center justify-between gap-6">
          <div className="flex flex-col">
            <span className="text-xs text-on-surface-variant font-medium">Starts from</span>
            <div className="flex items-baseline gap-0.5">
              <span className="font-headline-lg text-headline-lg text-on-surface font-bold">₹{turf.pricePerHour}</span>
              <span className="text-body-md text-on-surface-variant font-medium">/ hr</span>
            </div>
          </div>
          <button
            onClick={() => onOpenBooking(turf.id)}
            className="flex-1 max-w-[240px] h-14 bg-primary text-white hover:bg-primary-container rounded-full font-headline-sm text-headline-sm shadow-lg shadow-primary/25 hover:shadow-primary/35 active:scale-95 transition-all duration-200"
          >
            Book Now
          </button>
        </div>
      </div>
    </div>
  );
}
