/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { Booking } from '../types';

interface ConfirmationScreenProps {
  booking: Booking;
  onGoToBookings: () => void;
  onClose: () => void;
}

export default function ConfirmationScreen({
  booking,
  onGoToBookings,
  onClose
}: ConfirmationScreenProps) {
  return (
    <div className="max-w-md mx-auto bg-white rounded-3xl border border-outline-variant/15 p-6 shadow-xl space-y-lg text-center relative overflow-hidden animate-fade-in">
      {/* Visual background sparkles */}
      <div className="absolute top-0 left-0 w-24 h-24 bg-primary/5 rounded-full -ml-12 -mt-12 blur-2xl" />
      <div className="absolute bottom-0 right-0 w-24 h-24 bg-primary/5 rounded-full -mr-12 -mt-12 blur-2xl" />

      {/* Animated Success Checkmark */}
      <div className="flex justify-center pt-4">
        <div className="w-20 h-20 bg-primary/10 border border-primary/20 rounded-full flex items-center justify-center text-primary relative">
          <span className="material-symbols-outlined text-[48px] material-symbols-filled animate-bounce">
            check_circle
          </span>
        </div>
      </div>

      <div className="space-y-sm">
        <h2 className="font-headline-lg text-headline-lg text-primary font-bold">Booking Confirmed!</h2>
        <p className="text-body-md text-on-surface-variant px-4">
          Your pitch is successfully reserved. Show the QR code below at the reception desk to enter the field.
        </p>
      </div>

      {/* Pitch Summary Details */}
      <div className="bg-surface-container p-4 rounded-2xl text-left border border-outline-variant/10 space-y-2">
        <div className="flex items-center gap-3">
          <img src={booking.turfImage} alt={booking.turfName} className="w-12 h-12 rounded-xl object-cover" />
          <div className="min-w-0">
            <h4 className="font-label-lg text-label-lg text-on-surface truncate">{booking.turfName}</h4>
            <p className="text-xs text-on-surface-variant font-medium mt-0.5">
              Slot Time: {booking.date} • {booking.timeSlot}
            </p>
          </div>
        </div>
        <hr className="border-outline-variant/10 my-2" />
        <div className="flex justify-between text-xs text-on-surface-variant">
          <span>Booking ID: <strong className="font-mono">{booking.id}</strong></span>
          <span>Paid: <strong className="text-primary font-bold">₹{booking.totalPrice}</strong></span>
        </div>
      </div>

      {/* REAL Dynamic QR Code */}
      <div className="bg-white p-5 rounded-3xl border border-outline-variant/20 inline-block shadow-sm">
        <div className="bg-white p-3 rounded-2xl border border-outline-variant/10 max-w-[170px] mx-auto">
          <img 
            src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(booking.qrCodeValue)}`}
            alt="Real QR Ticket Voucher" 
            className="w-36 h-36 object-contain rounded-md"
          />
        </div>
        <p className="text-[10px] text-on-surface-variant font-semibold uppercase tracking-wider block mt-2 font-mono select-all">
          Ticket: {booking.qrCodeValue}
        </p>
      </div>

      {/* Bottom control buttons */}
      <div className="space-y-2 pt-2">
        <button
          onClick={onGoToBookings}
          className="w-full py-4 bg-primary text-white rounded-full font-headline-sm text-headline-sm hover:bg-primary-container shadow-md active:scale-95 transition-transform"
        >
          View Bookings History
        </button>
        <button
          onClick={onClose}
          className="w-full py-3 bg-surface hover:bg-surface-container rounded-full font-label-lg text-label-lg text-on-surface-variant transition-colors"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
