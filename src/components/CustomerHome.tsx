/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Turf, Sport } from '../types';
import { SPORTS } from '../data';

interface CustomerHomeProps {
  onSearchFocus: (selectedSportId?: string) => void;
  onSelectTurf: (turfId: string) => void;
  onOpenBooking: (turfId: string) => void;
  nearbyTurfs: Turf[];
  popularTurfs: Turf[];
  userName: string;
  onLogout: () => void;
}

export default function CustomerHome({
  onSearchFocus,
  onSelectTurf,
  onOpenBooking,
  nearbyTurfs,
  popularTurfs,
  userName,
  onLogout
}: CustomerHomeProps) {
  const [activeSlide, setActiveSlide] = useState(0);
  const [currentArea, setCurrentArea] = useState('Downtown Sports Complex');
  const [showLocationMenu, setShowLocationMenu] = useState(false);

  const areas = [
    'Downtown Sports Complex',
    'Jubilee Hills, Hyderabad',
    'HSR Layout, Bangalore',
    'Indiranagar, Bangalore',
    'Olympic Park, London'
  ];

  // Auto-slide carousel
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide(prev => (prev === 0 ? 1 : 0));
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="space-y-lg pb-12">
      {/* Top Header AppBar (Inline simulation as requested, but scrollable) */}
      <div className="flex justify-between items-center py-4 bg-white/40 backdrop-blur-md rounded-2xl px-4 border border-outline-variant/10">
        <div className="flex flex-col">
          <span className="font-label-md text-label-md text-on-surface-variant">Hello, {userName}!</span>
          <div className="relative">
            <div
              onClick={() => setShowLocationMenu(!showLocationMenu)}
              className="flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-primary text-[18px]">location_on</span>
              <span className="font-headline-sm text-headline-sm text-on-surface">{currentArea}</span>
              <span className="material-symbols-outlined text-on-surface-variant text-[16px]">expand_more</span>
            </div>

            {showLocationMenu && (
              <div className="absolute left-0 mt-2 w-64 bg-white border border-outline-variant rounded-2xl shadow-xl z-50 overflow-hidden">
                {areas.map(area => (
                  <button
                    key={area}
                    onClick={() => {
                      setCurrentArea(area);
                      setShowLocationMenu(false);
                    }}
                    className={`w-full text-left px-4 py-3 text-body-md transition-colors hover:bg-surface-container ${
                      currentArea === area ? 'bg-primary/5 text-primary font-semibold' : 'text-on-surface'
                    }`}
                  >
                    {area}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Search Focus Trigger Field */}
      <div className="relative">
        <div
          onClick={() => onSearchFocus()}
          className="flex items-center bg-white border border-outline-variant rounded-2xl px-4 py-3.5 shadow-sm hover:border-primary cursor-pointer transition-all"
        >
          <span className="material-symbols-outlined text-on-surface-variant mr-3">search</span>
          <span className="font-body-md text-body-md text-on-surface-variant/60 flex-grow">
            Search for turfs, sports or areas...
          </span>
          <span className="material-symbols-outlined text-primary ml-2">tune</span>
        </div>
      </div>

      {/* Active User Session & Logout section */}
      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-primary-container text-primary font-bold rounded-2xl flex items-center justify-center text-lg">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Logged In As</p>
            <h4 className="font-bold text-slate-800 text-sm">{userName}</h4>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex items-center gap-1.5 px-4 py-2 border border-red-100 bg-red-50/30 hover:bg-red-50 text-red-500 rounded-full text-xs font-semibold transition-all active:scale-95"
        >
          <span className="material-symbols-outlined text-[16px]">logout</span>
          <span>Logout</span>
        </button>
      </div>

      {/* Choose Your Sport Categories */}
      <div className="space-y-sm">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Choose Your Sport</h3>
        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2">
          {SPORTS.map(sport => (
            <button
              key={sport.id}
              onClick={() => onSearchFocus(sport.id)}
              className="flex flex-col items-center gap-2 group min-w-[72px] cursor-pointer"
            >
              <div className="w-16 h-16 rounded-2xl bg-surface-container hover:bg-primary/10 hover:text-primary flex items-center justify-center group-active:scale-95 transition-all text-on-surface-variant">
                <span className="material-symbols-outlined text-[32px]">{sport.icon}</span>
              </div>
              <span className="font-label-md text-label-md text-on-surface-variant font-medium">
                {sport.name}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Nearby Turfs */}
      <div className="space-y-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Nearby Turfs</h3>
          <button onClick={() => onSearchFocus()} className="text-primary font-label-lg text-label-lg">
            See All
          </button>
        </div>
        {nearbyTurfs.length === 0 ? (
          <div className="w-full bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-8 text-center flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-[36px] text-slate-300 mb-2">sports_soccer</span>
            <p className="text-slate-600 text-xs font-semibold">No nearby active pitch listings found</p>
            <p className="text-slate-400 text-[10px] mt-1 max-w-xs leading-normal">
              Go to Settings or switch to Turf Owner view to list a professional arena!
            </p>
          </div>
        ) : (
          <div className="flex gap-gutter overflow-x-auto hide-scrollbar pb-4 -mx-container-margin px-container-margin">
            {nearbyTurfs.map(turf => (
              <div
                key={turf.id}
                onClick={() => onSelectTurf(turf.id)}
                className="min-w-[280px] bg-white border border-outline-variant/10 rounded-3xl overflow-hidden shadow-sm hover:shadow-md flex-shrink-0 group cursor-pointer active:scale-[0.98] transition-all"
              >
                <div className="h-40 w-full relative overflow-hidden">
                  <img
                    src={turf.images[0]}
                    alt={turf.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-md px-2.5 py-1 rounded-xl flex items-center gap-1 shadow-sm">
                    <span className="material-symbols-outlined text-[14px] text-yellow-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                      star
                    </span>
                    <span className="font-label-md text-label-md text-on-surface">{turf.rating}</span>
                  </div>
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex justify-between items-start">
                    <h4 className="font-headline-sm text-headline-sm text-on-surface truncate pr-2 max-w-[170px]">{turf.name}</h4>
                    <span className="font-label-lg text-label-lg text-primary font-bold">₹{turf.pricePerHour}/hr</span>
                  </div>
                  <div className="flex items-center text-on-surface-variant gap-1">
                    <span className="material-symbols-outlined text-[16px]">near_me</span>
                    <span className="font-body-md text-body-md truncate">{turf.location}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Popular Turfs */}
      <div className="space-y-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Popular Turfs</h3>
          <button onClick={() => onSearchFocus()} className="text-primary font-label-lg text-label-lg">
            View More
          </button>
        </div>
        {popularTurfs.length === 0 ? (
          <div className="w-full bg-slate-50 border border-dashed border-slate-200 rounded-3xl p-8 text-center flex flex-col items-center justify-center">
            <span className="material-symbols-outlined text-[36px] text-slate-300 mb-2">storefront</span>
            <p className="text-slate-600 text-xs font-semibold">No active turf listings registered yet</p>
            <p className="text-slate-400 text-[10px] mt-1 max-w-xs leading-normal">
              Register as a Turf Owner or manage listing approvals in the Admin Dashboard!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {popularTurfs.map(turf => (
              <div
                key={turf.id}
                className="flex gap-4 p-3 bg-white border border-outline-variant/10 rounded-3xl shadow-[0_2px_8px_rgba(0,0,0,0.02)] hover:shadow-md active:scale-[0.99] transition-all cursor-pointer"
                onClick={() => onSelectTurf(turf.id)}
              >
                <div className="w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0">
                  <img src={turf.images[0]} alt={turf.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-grow flex flex-col justify-between py-1 min-w-0">
                  <div>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface truncate">{turf.name}</h4>
                    <p className="font-body-md text-body-md text-on-surface-variant truncate">{turf.location}</p>
                  </div>
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5">
                      <span className="font-label-lg text-label-lg text-primary font-bold">₹{turf.pricePerHour}/hr</span>
                      <span className="text-on-surface-variant/30">•</span>
                      <div className="flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px] text-yellow-500" style={{ fontVariationSettings: "'FILL' 1" }}>
                          star
                        </span>
                        <span className="font-label-md text-label-md text-on-surface">{turf.rating}</span>
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenBooking(turf.id);
                      }}
                      className="bg-primary hover:bg-primary-container text-white font-label-md text-label-md px-4 py-1.5 rounded-full shadow-sm active:scale-95 transition-transform"
                    >
                      Book
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
