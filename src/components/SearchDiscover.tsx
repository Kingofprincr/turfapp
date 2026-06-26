/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Turf } from '../types';
import { SPORTS, AMENITIES } from '../data';

interface SearchDiscoverProps {
  initialSportId?: string;
  turfs: Turf[];
  onSelectTurf: (turfId: string) => void;
  onOpenBooking: (turfId: string) => void;
}

export default function SearchDiscover({
  initialSportId,
  turfs,
  onSelectTurf,
  onOpenBooking
}: SearchDiscoverProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSport, setSelectedSport] = useState<string | null>(initialSportId || null);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // Filter parameters
  const [priceRange, setPriceRange] = useState<number>(1800);
  const [minRating, setMinRating] = useState<number>(0);
  const [indoorOnly, setIndoorOnly] = useState<boolean | null>(null); // null means both
  const [requireParking, setRequireParking] = useState(false);
  const [requireWashroom, setRequireWashroom] = useState(false);
  const [requireCafeteria, setRequireCafeteria] = useState(false);
  const [requireDrinkingWater, setRequireDrinkingWater] = useState(false);
  const [requireFloodlights, setRequireFloodlights] = useState(false);
  const [requireChangingRoom, setRequireChangingRoom] = useState(false);
  const [requireAC, setRequireAC] = useState(false);
  const [turfSize, setTurfSize] = useState<string | null>(null);

  // Reset filters
  const handleResetFilters = () => {
    setSelectedSport(null);
    setPriceRange(1800);
    setMinRating(0);
    setIndoorOnly(null);
    setRequireParking(false);
    setRequireWashroom(false);
    setRequireCafeteria(false);
    setRequireDrinkingWater(false);
    setRequireFloodlights(false);
    setRequireChangingRoom(false);
    setRequireAC(false);
    setTurfSize(null);
  };

  // Active filter count
  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedSport) count++;
    if (priceRange < 1800) count++;
    if (minRating > 0) count++;
    if (indoorOnly !== null) count++;
    if (requireParking) count++;
    if (requireWashroom) count++;
    if (requireCafeteria) count++;
    if (requireDrinkingWater) count++;
    if (requireFloodlights) count++;
    if (requireChangingRoom) count++;
    if (requireAC) count++;
    if (turfSize) count++;
    return count;
  }, [
    selectedSport,
    priceRange,
    minRating,
    indoorOnly,
    requireParking,
    requireWashroom,
    requireCafeteria,
    requireDrinkingWater,
    requireFloodlights,
    requireChangingRoom,
    requireAC,
    turfSize
  ]);

  // Filter & Search Logic
  const filteredTurfs = useMemo(() => {
    return turfs.filter(turf => {
      // Approve check
      if (!turf.isApproved) return false;

      // Text Match
      if (searchTerm) {
        const text = searchTerm.toLowerCase();
        const matchName = turf.name.toLowerCase().includes(text);
        const matchLoc = turf.location.toLowerCase().includes(text);
        const matchCity = turf.city.toLowerCase().includes(text);
        if (!matchName && !matchLoc && !matchCity) return false;
      }

      // Sport check
      if (selectedSport && !turf.sports.includes(selectedSport)) return false;

      // Price check
      if (turf.pricePerHour > priceRange) return false;

      // Rating check
      if (turf.rating < minRating) return false;

      // Indoor check
      if (indoorOnly !== null) {
        if (indoorOnly && !turf.isIndoor) return false;
        if (!indoorOnly && turf.isIndoor) return false;
      }

      // Amenities check
      if (requireParking && !turf.hasParking) return false;
      if (requireWashroom && !turf.hasWashroom) return false;
      if (requireCafeteria && !turf.hasCafeteria) return false;
      if (requireDrinkingWater && !turf.hasDrinkingWater) return false;
      if (requireFloodlights && !turf.hasFloodlights) return false;
      if (requireChangingRoom && !turf.hasChangingRoom) return false;
      if (requireAC && !turf.hasAC) return false;

      // Size check
      if (turfSize && turf.size && !turf.size.toLowerCase().includes(turfSize.toLowerCase())) return false;

      return true;
    });
  }, [
    turfs,
    searchTerm,
    selectedSport,
    priceRange,
    minRating,
    indoorOnly,
    requireParking,
    requireWashroom,
    requireCafeteria,
    requireDrinkingWater,
    requireFloodlights,
    requireChangingRoom,
    requireAC,
    turfSize
  ]);

  return (
    <div className="space-y-lg pb-24">
      {/* Search Input Bar with Filter Toggle */}
      <div className="relative flex items-center gap-sm">
        <div className="relative flex-1 group">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <span className="material-symbols-outlined text-outline">search</span>
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full h-14 pl-12 pr-12 rounded-2xl border-none bg-white shadow-sm focus:ring-2 focus:ring-primary text-body-lg font-body-lg placeholder:text-outline/60 transition-all"
            placeholder="Search turfs, clubs, or sports"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute inset-y-0 right-4 flex items-center text-outline hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          )}
        </div>
        <button
          onClick={() => setShowFilterDrawer(true)}
          className={`h-14 w-14 flex items-center justify-center rounded-2xl transition-all ${
            activeFiltersCount > 0
              ? 'bg-primary text-white shadow-md'
              : 'bg-white text-on-surface border border-outline-variant/30 hover:bg-surface-container shadow-sm'
          }`}
        >
          <span className="material-symbols-outlined">tune</span>
        </button>
      </div>

      {/* Quick Filters Pill bar */}
      <div className="-mx-container-margin px-container-margin overflow-x-auto hide-scrollbar flex items-center gap-sm whitespace-nowrap py-1">
        {/* Sport filter */}
        <div className="flex gap-2">
          {SPORTS.map(sport => (
            <button
              key={sport.id}
              onClick={() => setSelectedSport(selectedSport === sport.id ? null : sport.id)}
              className={`px-4 py-2 rounded-full font-label-lg text-label-lg flex items-center gap-1 border transition-all ${
                selectedSport === sport.id
                  ? 'bg-primary text-white border-primary shadow-sm'
                  : 'bg-white text-on-surface border-outline-variant/30 hover:bg-surface-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]">{sport.icon}</span>
              {sport.name}
            </button>
          ))}
        </div>
      </div>

      {/* Filter status summary */}
      <div className="flex justify-between items-end">
        <div>
          <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-on-surface">
            Found {filteredTurfs.length} Venues
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant">Available for booking today</p>
        </div>
        {activeFiltersCount > 0 && (
          <button onClick={handleResetFilters} className="text-primary font-label-lg text-label-lg flex items-center gap-1">
            Clear Filters
          </button>
        )}
      </div>

      {/* Grid of Turf Cards */}
      {filteredTurfs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 bg-white/50 rounded-3xl p-6 border border-dashed border-outline-variant/55">
          <span className="material-symbols-outlined text-outline-variant text-[64px]">sports_soccer</span>
          <div>
            <h4 className="font-headline-sm text-headline-sm text-on-surface">No Venues Found</h4>
            <p className="font-body-md text-body-md text-on-surface-variant max-w-xs mt-1">
              Try adjusting your filters or search query to find available arenas.
            </p>
          </div>
          <button
            onClick={handleResetFilters}
            className="px-5 py-2.5 bg-primary text-white font-label-lg text-label-lg rounded-full"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
          {filteredTurfs.map(turf => (
            <div
              key={turf.id}
              onClick={() => onSelectTurf(turf.id)}
              className="group bg-white rounded-3xl overflow-hidden border border-outline-variant/10 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
            >
              <div className="relative h-52 w-full overflow-hidden">
                <img
                  src={turf.images[0]}
                  alt={turf.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 flex gap-1.5">
                  <span className="bg-white/95 backdrop-blur-sm px-3 py-1 rounded-full text-primary font-label-md text-label-md flex items-center gap-1 shadow-sm">
                    <span className="material-symbols-outlined text-[14px]">
                      {(() => {
                        const firstSportId = turf.sports && turf.sports.length > 0 ? turf.sports[0] : 'football';
                        const foundSport = SPORTS.find(s => s.id === firstSportId);
                        return foundSport ? foundSport.icon : 'sports_soccer';
                      })()}
                    </span>
                    {turf.size || 'Multisport'}
                  </span>
                  {turf.isIndoor && (
                    <span className="bg-[#DCFCE7]/95 backdrop-blur-sm px-3 py-1 rounded-full text-primary font-label-md text-label-md shadow-sm">
                      Indoor
                    </span>
                  )}
                </div>
                <div className="absolute top-3 right-3 w-9 h-9 bg-white/80 backdrop-blur-sm rounded-full flex items-center justify-center text-yellow-500 shadow-sm">
                  <span className="material-symbols-outlined text-[18px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                    star
                  </span>
                </div>
              </div>
              <div className="p-4 flex-grow flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex justify-between items-start">
                    <h3 className="font-headline-sm text-headline-sm text-on-surface">{turf.name}</h3>
                    <div className="flex items-center gap-1 text-on-surface font-semibold bg-primary/5 px-2.5 py-0.5 rounded-lg">
                      <span className="material-symbols-outlined text-primary text-[16px]" style={{ fontVariationSettings: "'FILL' 1" }}>
                        star
                      </span>
                      <span className="font-label-lg text-label-lg">{turf.rating}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-on-surface-variant mt-2">
                    <span className="material-symbols-outlined text-[16px]">location_on</span>
                    <span className="font-body-md text-body-md truncate">{turf.location}</span>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-outline-variant/20">
                  <div className="flex flex-col">
                    <span className="font-label-md text-label-md text-on-surface-variant">Starts at</span>
                    <span className="font-headline-sm text-headline-sm text-primary font-bold">₹{turf.pricePerHour}/hr</span>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenBooking(turf.id);
                    }}
                    className="px-6 py-2.5 bg-primary text-white hover:bg-primary-container rounded-full font-label-lg text-label-lg active:scale-95 transition-transform"
                  >
                    Book Now
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Floating Sticky Filter Toggle on Mobile */}
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 md:hidden">
        <button
          onClick={() => setShowFilterDrawer(true)}
          className="flex items-center gap-2 bg-on-background text-background px-6 py-3 rounded-full shadow-xl font-label-lg text-label-lg active:scale-90 transition-transform"
        >
          <span className="material-symbols-outlined text-[20px]">filter_list</span>
          Filters
          {activeFiltersCount > 0 && (
            <span className="bg-primary text-on-primary w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold">
              {activeFiltersCount}
            </span>
          )}
        </button>
      </div>

      {/* Full Screen Filter Panel Drawer */}
      {showFilterDrawer && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex justify-end transition-opacity duration-300">
          <div className="w-full max-w-md bg-white h-full flex flex-col justify-between overflow-hidden shadow-2xl animate-slide-in">
            {/* Drawer Header */}
            <div className="px-6 py-4 bg-surface border-b border-outline-variant/20 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">filter_alt</span>
                <h3 className="font-headline-sm text-headline-sm text-on-surface">Filter Venues</h3>
              </div>
              <button
                onClick={() => setShowFilterDrawer(false)}
                className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-grow overflow-y-auto p-6 space-y-lg">
              {/* Price range filter */}
              <div className="space-y-sm">
                <div className="flex justify-between font-label-lg text-label-lg">
                  <span className="text-on-surface">Maximum Price</span>
                  <span className="text-primary font-bold">₹{priceRange}/hr</span>
                </div>
                <input
                  type="range"
                  min="400"
                  max="1800"
                  step="50"
                  value={priceRange}
                  onChange={e => setPriceRange(Number(e.target.value))}
                  className="w-full h-2 bg-surface-container rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="flex justify-between text-xs text-on-surface-variant/70">
                  <span>₹400/hr</span>
                  <span>₹1,800/hr</span>
                </div>
              </div>

              {/* Indoor/Outdoor filter */}
              <div className="space-y-sm">
                <h4 className="font-label-lg text-label-lg text-on-surface">Pitch Type</h4>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setIndoorOnly(null)}
                    className={`py-2 rounded-xl text-body-md font-medium border text-center transition-colors ${
                      indoorOnly === null
                        ? 'bg-primary/5 text-primary border-primary'
                        : 'bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    Any
                  </button>
                  <button
                    onClick={() => setIndoorOnly(true)}
                    className={`py-2 rounded-xl text-body-md font-medium border text-center transition-colors ${
                      indoorOnly === true
                        ? 'bg-primary/5 text-primary border-primary'
                        : 'bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    Indoor AC
                  </button>
                  <button
                    onClick={() => setIndoorOnly(false)}
                    className={`py-2 rounded-xl text-body-md font-medium border text-center transition-colors ${
                      indoorOnly === false
                        ? 'bg-primary/5 text-primary border-primary'
                        : 'bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    Outdoor
                  </button>
                </div>
              </div>

              {/* Rating Filter */}
              <div className="space-y-sm">
                <h4 className="font-label-lg text-label-lg text-on-surface">Minimum Rating</h4>
                <div className="flex gap-2">
                  {[0, 4.0, 4.5, 4.7, 4.8].map(rating => (
                    <button
                      key={rating}
                      onClick={() => setMinRating(rating)}
                      className={`flex-1 py-2 rounded-xl text-body-md font-medium border text-center transition-colors ${
                        minRating === rating
                          ? 'bg-primary/5 text-primary border-primary font-bold'
                          : 'bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                      }`}
                    >
                      {rating === 0 ? 'All' : `${rating}★`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Amenities checkboxes */}
              <div className="space-y-sm">
                <h4 className="font-label-lg text-label-lg text-on-surface">Required Amenities</h4>
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireParking}
                      onChange={e => setRequireParking(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Secure Parking</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireWashroom}
                      onChange={e => setRequireWashroom(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Washroom</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireCafeteria}
                      onChange={e => setRequireCafeteria(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Cafeteria</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireDrinkingWater}
                      onChange={e => setRequireDrinkingWater(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Drinking Water</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireFloodlights}
                      onChange={e => setRequireFloodlights(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Floodlights</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireChangingRoom}
                      onChange={e => setRequireChangingRoom(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Changing Room</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={requireAC}
                      onChange={e => setRequireAC(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant">Lounge / AC</span>
                  </label>
                </div>
              </div>

              {/* Turf Size Pitch selection */}
              <div className="space-y-sm">
                <h4 className="font-label-lg text-label-lg text-on-surface">Turf Size</h4>
                <div className="grid grid-cols-2 gap-2">
                  {['5v5', '7v7', '9v9', 'Net'].map(size => (
                    <button
                      key={size}
                      onClick={() => setTurfSize(turfSize === size ? null : size)}
                      className={`py-2 rounded-xl text-body-md font-medium border text-center transition-colors ${
                        turfSize === size
                          ? 'bg-primary/5 text-primary border-primary'
                          : 'bg-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Drawer Footer Actions */}
            <div className="p-6 bg-surface border-t border-outline-variant/20 flex gap-4">
              <button
                onClick={handleResetFilters}
                className="flex-1 py-3.5 border border-outline-variant rounded-xl text-on-surface-variant font-label-lg text-label-lg hover:bg-surface-container-low transition-colors"
              >
                Reset
              </button>
              <button
                onClick={() => setShowFilterDrawer(false)}
                className="flex-1 py-3.5 bg-primary text-white rounded-xl font-label-lg text-label-lg hover:bg-primary-container shadow-md transition-colors"
              >
                Apply Filters ({activeFiltersCount})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
