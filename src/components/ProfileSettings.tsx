/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, UserRole } from '../types';

interface ProfileSettingsProps {
  user: User;
  onRoleChange: (role: UserRole) => void;
  onUpdateProfile: (name: string, email: string, phone: string) => void;
  onOpenSupport: () => void;
}

export default function ProfileSettings({
  user,
  onRoleChange,
  onUpdateProfile,
  onOpenSupport
}: ProfileSettingsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [phone, setPhone] = useState(user.phone);

  const [notifBookings, setNotifBookings] = useState(true);
  const [notifCoupons, setNotifCoupons] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const handleSave = () => {
    onUpdateProfile(name, email, phone);
    setIsEditing(false);
  };

  return (
    <div className="space-y-lg max-w-2xl mx-auto pb-12">
      {/* Header Info Banner */}
      <div className="bg-surface-container p-6 rounded-3xl border border-outline-variant/20 flex flex-col sm:flex-row items-center gap-md">
        <div className="w-20 h-20 bg-primary-container text-white text-3xl font-bold rounded-full flex items-center justify-center shadow-md">
          {name.charAt(0).toUpperCase()}
        </div>
        <div className="text-center sm:text-left flex-grow space-y-1">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <h2 className="font-headline-md text-headline-md text-on-surface">{name}</h2>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/10 text-primary capitalize">
              Role: {user.role}
            </span>
          </div>
          <p className="text-body-md text-on-surface-variant">{email}</p>
          <p className="text-xs text-on-surface-variant/70">Joined {user.joinedDate}</p>
        </div>
      </div>



      {/* Profile Editing Card */}
      <div className="bg-white p-6 rounded-3xl border border-outline-variant/20 shadow-sm space-y-md">
        <div className="flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Personal Information</h3>
          {!isEditing ? (
            <button
              onClick={() => setIsEditing(true)}
              className="text-primary font-label-lg hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[18px]">edit</span> Edit
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setIsEditing(false)}
                className="text-on-surface-variant font-label-lg hover:underline"
              >
                Cancel
              </button>
              <button onClick={handleSave} className="text-primary font-label-lg hover:underline font-bold">
                Save
              </button>
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Full Name</label>
            <input
              type="text"
              value={name}
              disabled={!isEditing}
              onChange={e => setName(e.target.value)}
              className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all disabled:opacity-75 disabled:cursor-not-allowed"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Email Address</label>
              <input
                type="email"
                value={email}
                disabled={!isEditing}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Phone Number</label>
              <input
                type="tel"
                value={phone}
                disabled={!isEditing}
                onChange={e => setPhone(e.target.value)}
                className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all disabled:opacity-75 disabled:cursor-not-allowed"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Preferences & System Settings */}
      <div className="bg-white p-6 rounded-3xl border border-outline-variant/20 shadow-sm space-y-md">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">App Settings</h3>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-2 border-b border-outline-variant/10">
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Booking Notifications</p>
              <p className="text-xs text-on-surface-variant">Get notified for slot updates, receipts, and bookings.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifBookings}
                onChange={e => setNotifBookings(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-secondary-container rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/20 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-outline-variant/10">
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Promo Codes & Offers</p>
              <p className="text-xs text-on-surface-variant">Hear about price drops, weekend specials, and flash sales.</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={notifCoupons}
                onChange={e => setNotifCoupons(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-secondary-container rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/20 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>

          <div className="flex items-center justify-between py-2">
            <div>
              <p className="font-label-lg text-label-lg text-on-surface">Dark Mode</p>
              <p className="text-xs text-on-surface-variant">Toggle dark theme layout (demo only).</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={darkMode}
                onChange={e => setDarkMode(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-secondary-container rounded-full peer peer-focus:ring-2 peer-focus:ring-primary/20 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
            </label>
          </div>
        </div>
      </div>

      {/* Help & Support Anchor */}
      <div className="bg-white p-6 rounded-3xl border border-outline-variant/20 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-md">
        <div>
          <h4 className="font-label-lg text-label-lg text-on-surface">Need help with a booking?</h4>
          <p className="text-xs text-on-surface-variant">Get instant answers from our AI-powered TurfTime chat support.</p>
        </div>
        <button
          onClick={onOpenSupport}
          className="px-6 py-3 bg-primary text-white rounded-xl font-label-lg text-label-lg shadow-sm hover:bg-primary-container active:scale-95 transition-transform flex items-center gap-2"
        >
          <span className="material-symbols-outlined text-[20px]">support_agent</span>
          Chat Support
        </button>
      </div>
    </div>
  );
}
