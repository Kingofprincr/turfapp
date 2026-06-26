/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Turf, Coupon, Booking } from '../types';
import { DEFAULT_COUPONS } from '../data';

interface CalendarBookingProps {
  turf: Turf;
  coupons: Coupon[];
  onConfirmBooking: (booking: Booking) => void;
  onGoBack: () => void;
  userId: string;
  userName: string;
  userPhone: string;
}

export default function CalendarBooking({
  turf,
  coupons,
  onConfirmBooking,
  onGoBack,
  userId,
  userName,
  userPhone
}: CalendarBookingProps) {
  // Calendar dates generation (Starts today)
  const dateList = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const current = new Date(today);
      current.setDate(today.getDate() + i);
      list.push({
        dayName: current.toLocaleDateString('en-US', { weekday: 'short' }),
        dayNum: current.getDate(),
        fullDate: current.toISOString().split('T')[0]
      });
    }
    return list;
  }, []);

  const [selectedDate, setSelectedDate] = useState(dateList[0].fullDate);
  const [duration, setDuration] = useState<number>(1); // Hours: 1, 1.5, 2
  const [selectedSlot, setSelectedSlot] = useState<string>('09:00 AM');
  const [promoInput, setPromoInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponError, setCouponError] = useState('');

  // Payment popup state
  const [showPaymentSheet, setShowPaymentSheet] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'wallet'>('upi');
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Time slot configuration
  const morningSlots = ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM'];
  const afternoonSlots = ['01:00 PM', '02:00 PM', '03:30 PM', '05:00 PM'];
  const eveningSlots = ['06:30 PM', '08:00 PM', '09:30 PM'];

  // Booked slots (Simulated list - 11:00 AM is blocked)
  const bookedSlots = ['11:00 AM'];

  // Calculations
  const calculations = useMemo(() => {
    const slotPrice = turf.pricePerHour * duration;
    const maintenanceFee = 50; // Flat fee (in INR)
    const subtotal = slotPrice + maintenanceFee;

    let discount = 0;
    if (appliedCoupon) {
      discount = Math.round((subtotal * appliedCoupon.discountPercent) / 100);
    }

    const finalAmount = Math.max(subtotal - discount, 0);

    return {
      slotPrice,
      maintenanceFee,
      discount,
      finalAmount
    };
  }, [turf, duration, appliedCoupon]);

  const handleApplyCoupon = () => {
    setCouponError('');
    const code = promoInput.toUpperCase().trim();
    const coupon = coupons.find(c => c.code === code);

    if (coupon) {
      setAppliedCoupon(coupon);
      setPromoInput('');
    } else {
      setCouponError('Invalid coupon code. Try TURF50 or TURF30!');
    }
  };

  const handlePaymentSubmit = () => {
    setPaymentLoading(true);

    setTimeout(() => {
      setPaymentLoading(false);
      setShowPaymentSheet(false);

      // Create booking object
      const newBooking: Booking = {
        id: `bk-${Date.now()}`,
        turfId: turf.id,
        turfName: turf.name,
        turfImage: turf.images[0],
        userId: userId,
        userName: userName,
        userPhone: userPhone,
        date: selectedDate,
        timeSlot: selectedSlot,
        durationHours: duration,
        totalPrice: calculations.finalAmount,
        discountApplied: calculations.discount,
        couponCodeUsed: appliedCoupon?.code,
        qrCodeValue: `TURFTIME_BK_${Date.now()}_CONFIRMED`,
        status: 'upcoming',
        bookedAt: new Date().toISOString().split('T')[0]
      };

      onConfirmBooking(newBooking);
    }, 1500);
  };

  return (
    <div className="space-y-lg pb-32">
      {/* Top AppBar */}
      <div className="flex justify-between items-center py-4 bg-white/70 backdrop-blur-md rounded-2xl px-4 border border-outline-variant/10">
        <button
          onClick={onGoBack}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-surface-container hover:bg-surface-container-high transition-colors active:scale-95"
        >
          <span className="material-symbols-outlined text-on-surface">arrow_back</span>
        </button>
        <h2 className="font-headline-sm text-headline-sm text-primary font-bold">Book Your Slot</h2>
        <div className="w-10"></div> {/* Balanced spacer */}
      </div>

      {/* Venue Header Summary */}
      <div className="bg-white rounded-3xl p-6 border border-outline-variant/10 shadow-sm">
        <h1 className="font-headline-lg text-headline-lg text-on-surface leading-tight">{turf.name}</h1>
        <div className="flex items-center gap-2 text-on-surface-variant mt-2">
          <span className="material-symbols-outlined text-[18px]">location_on</span>
          <span className="font-label-lg text-label-lg">{turf.location}</span>
        </div>
      </div>

      {/* Date Selector (Horizontal Week List) */}
      <div className="space-y-sm">
        <div className="flex justify-between items-center">
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Select Date</h3>
          <span className="text-primary font-label-lg text-label-lg flex items-center gap-1 bg-primary/5 px-3 py-1 rounded-full">
            <span className="material-symbols-outlined text-[18px]">calendar_month</span>
            Calendar View
          </span>
        </div>
        <div className="flex gap-3 overflow-x-auto hide-scrollbar pb-2 -mx-container-margin px-container-margin">
          {dateList.map(item => (
            <button
              key={item.fullDate}
              onClick={() => setSelectedDate(item.fullDate)}
              className={`flex-shrink-0 w-16 h-20 flex flex-col items-center justify-center rounded-2xl border transition-all cursor-pointer ${
                selectedDate === item.fullDate
                  ? 'bg-primary text-white border-primary shadow-md shadow-primary/10'
                  : 'bg-white text-on-surface-variant border-outline-variant/30 hover:bg-surface-container'
              }`}
            >
              <span className="text-xs font-semibold uppercase opacity-85">{item.dayName}</span>
              <span className="text-xl font-bold mt-1">{item.dayNum}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Select Duration */}
      <div className="space-y-sm">
        <h3 className="font-headline-sm text-headline-sm text-on-surface">Select Duration</h3>
        <div className="grid grid-cols-3 gap-3">
          {[
            { label: '1 Hour', value: 1 },
            { label: '1.5 Hours', value: 1.5 },
            { label: '2 Hours', value: 2 }
          ].map(opt => (
            <button
              key={opt.value}
              onClick={() => setDuration(opt.value)}
              className={`py-3 rounded-full border text-center font-label-lg text-label-lg transition-all active:scale-[0.98] ${
                duration === opt.value
                  ? 'bg-primary/5 text-primary border-primary font-bold'
                  : 'bg-white text-on-surface-variant border-outline-variant/30 hover:bg-surface-container'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Time Slots partitioned grids */}
      <div className="space-y-lg">
        {/* Morning */}
        <div className="space-y-sm">
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="material-symbols-outlined text-[20px]">light_mode</span>
            <h4 className="font-label-lg text-label-lg font-semibold">Morning Slots</h4>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {morningSlots.map(slot => {
              const isBooked = bookedSlots.includes(slot);
              const isSelected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  disabled={isBooked}
                  onClick={() => setSelectedSlot(slot)}
                  className={`py-3.5 px-4 rounded-2xl border flex items-center justify-between text-body-md font-medium transition-all ${
                    isBooked
                      ? 'bg-surface-container-low text-on-surface-variant/40 border-outline-variant/20 line-through cursor-not-allowed'
                      : isSelected
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-on-surface-variant border-outline-variant/30 hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  <span>{slot}</span>
                  {isSelected && <span className="material-symbols-outlined text-[18px] material-symbols-filled">check_circle</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Afternoon */}
        <div className="space-y-sm">
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="material-symbols-outlined text-[20px]">sunny</span>
            <h4 className="font-label-lg text-label-lg font-semibold">Afternoon Slots</h4>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {afternoonSlots.map(slot => {
              const isBooked = bookedSlots.includes(slot);
              const isSelected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  disabled={isBooked}
                  onClick={() => setSelectedSlot(slot)}
                  className={`py-3.5 px-4 rounded-2xl border flex items-center justify-between text-body-md font-medium transition-all ${
                    isBooked
                      ? 'bg-surface-container-low text-on-surface-variant/40 border-outline-variant/20 line-through cursor-not-allowed'
                      : isSelected
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-on-surface-variant border-outline-variant/30 hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  <span>{slot}</span>
                  {isSelected && <span className="material-symbols-outlined text-[18px] material-symbols-filled">check_circle</span>}
                </button>
              );
            })}
          </div>
        </div>

        {/* Evening */}
        <div className="space-y-sm">
          <div className="flex items-center gap-1.5 text-on-surface">
            <span className="material-symbols-outlined text-[20px]">nights_stay</span>
            <h4 className="font-label-lg text-label-lg font-semibold">Evening Slots</h4>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {eveningSlots.map(slot => {
              const isBooked = bookedSlots.includes(slot);
              const isSelected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  disabled={isBooked}
                  onClick={() => setSelectedSlot(slot)}
                  className={`py-3.5 px-4 rounded-2xl border flex items-center justify-between text-body-md font-medium transition-all ${
                    isBooked
                      ? 'bg-surface-container-low text-on-surface-variant/40 border-outline-variant/20 line-through cursor-not-allowed'
                      : isSelected
                      ? 'bg-primary text-white border-primary shadow-sm'
                      : 'bg-white text-on-surface-variant border-outline-variant/30 hover:border-primary hover:bg-primary/5'
                  }`}
                >
                  <span>{slot}</span>
                  {isSelected && <span className="material-symbols-outlined text-[18px] material-symbols-filled">check_circle</span>}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Pricing Summary & Promotion Coupon Apply Code */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-lg">
        {/* Promo card */}
        <div className="md:col-span-1 bg-surface-container-low p-6 rounded-3xl border border-outline-variant/20 flex flex-col justify-between">
          <div className="mb-4">
            <h3 className="font-headline-sm text-headline-sm text-on-surface flex items-center gap-1">
              <span className="material-symbols-outlined text-primary">local_offer</span>
              Promo Code
            </h3>
            <p className="text-body-md text-on-surface-variant mt-1">Enter code to save on your pitch.</p>
          </div>
          <div className="space-y-2">
            <div className="relative">
              <input
                type="text"
                value={promoInput}
                onChange={e => {
                  setPromoInput(e.target.value);
                  setCouponError('');
                }}
                className="w-full pl-4 pr-24 py-3 bg-white border border-outline rounded-xl font-label-lg uppercase placeholder:normal-case focus:ring-1 focus:ring-primary outline-none"
                placeholder="e.g. TURF50"
              />
              <button
                onClick={handleApplyCoupon}
                className="absolute right-2 top-2 bottom-2 px-4 bg-primary text-white hover:brightness-115 rounded-lg font-label-lg text-label-lg active:scale-95 transition-transform"
              >
                Apply
              </button>
            </div>
            {couponError && <p className="text-xs text-error font-medium pl-1">{couponError}</p>}
            {appliedCoupon && (
              <div className="bg-primary/10 border border-primary/20 p-3 rounded-xl flex items-center justify-between text-xs text-primary font-semibold">
                <span className="flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]">check_circle</span>
                  Code {appliedCoupon.code} applied! ({appliedCoupon.discountPercent}% off)
                </span>
                <button onClick={() => setAppliedCoupon(null)} className="text-primary hover:underline font-bold">
                  Remove
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Pricing card */}
        <div className="md:col-span-2 bg-white p-6 rounded-3xl border border-outline-variant/20 shadow-sm space-y-4 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -mr-16 -mt-16 blur-3xl" />
          <h3 className="font-headline-sm text-headline-sm text-on-surface">Price Summary</h3>
          <div className="space-y-3">
            <div className="flex justify-between text-body-md text-on-surface-variant">
              <span>Slot Price ({duration * 60} mins)</span>
              <span className="font-label-lg text-label-lg text-on-surface">₹{calculations.slotPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-body-md text-on-surface-variant">
              <span>Venue Maintenance Fee</span>
              <span className="font-label-lg text-label-lg text-on-surface">₹{calculations.maintenanceFee.toFixed(2)}</span>
            </div>
            {calculations.discount > 0 && (
              <div className="flex justify-between text-body-md text-primary font-semibold">
                <span>Coupon Discount Applied</span>
                <span>- ₹{calculations.discount.toFixed(2)}</span>
              </div>
            )}
            <hr className="border-outline-variant/10" />
            <div className="flex justify-between items-center pt-2">
              <span className="font-headline-sm text-headline-sm text-on-surface">Total Amount</span>
              <span className="font-display text-display text-primary font-bold">₹{calculations.finalAmount.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Consent */}
      <p className="text-center text-xs text-on-surface-variant/80 px-4 leading-relaxed">
        By proceeding, you agree to our{' '}
        <a href="#" className="text-primary hover:underline font-semibold">
          Terms of Service
        </a>{' '}
        and{' '}
        <a href="#" className="text-primary hover:underline font-semibold">
          Cancellation Policy
        </a>
        .
      </p>

      {/* Sticky Bottom Actions */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-white/80 backdrop-blur-md z-50 md:flex md:justify-center">
        <button
          onClick={() => setShowPaymentSheet(true)}
          className="w-full max-w-md h-16 bg-primary text-white hover:bg-primary-container rounded-full font-headline-sm text-headline-sm flex items-center justify-center gap-3 shadow-[0_12px_24px_-8px_rgba(0,107,44,0.4)] hover:shadow-[0_16px_32px_-8px_rgba(0,107,44,0.5)] active:scale-95 transition-all duration-200"
        >
          Proceed to Payment
          <span className="material-symbols-outlined">arrow_forward</span>
        </button>
      </div>

      {/* Secure Payment Overlay Modal Drawer */}
      {showPaymentSheet && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden border border-outline-variant/20 animate-slide-in">
            {/* Header */}
            <div className="bg-primary text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-[24px]">lock</span>
                <h3 className="font-headline-sm text-headline-sm">Secure Checkout</h3>
              </div>
              <button
                onClick={() => setShowPaymentSheet(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-lg">
              {/* Checkout details */}
              <div className="bg-surface-container p-4 rounded-2xl flex justify-between items-center border border-outline-variant/10">
                <div>
                  <h4 className="font-label-lg text-label-lg text-on-surface">{turf.name}</h4>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {selectedDate} • {selectedSlot} ({duration}h)
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-on-surface-variant font-medium">To Pay</span>
                  <p className="text-headline-sm text-headline-sm text-primary font-bold">₹{calculations.finalAmount}</p>
                </div>
              </div>

              {/* Payment Methods */}
              <div className="space-y-sm">
                <h4 className="font-label-lg text-label-lg text-on-surface">Select Payment Method</h4>
                <div className="space-y-2">
                  <label className="flex items-center justify-between p-4 bg-white border border-outline-variant rounded-2xl cursor-pointer hover:border-primary transition-all">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-[28px]">qr_code_2</span>
                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block">UPI (GPay / PhonePe / Paytm)</span>
                        <span className="text-xs text-on-surface-variant">Instant pay with UPI apps</span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'upi'}
                      onChange={() => setPaymentMethod('upi')}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-white border border-outline-variant rounded-2xl cursor-pointer hover:border-primary transition-all">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-[28px]">credit_card</span>
                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block">Credit / Debit Card</span>
                        <span className="text-xs text-on-surface-variant">Supports all major banks</span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'card'}
                      onChange={() => setPaymentMethod('card')}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                  </label>

                  <label className="flex items-center justify-between p-4 bg-white border border-outline-variant rounded-2xl cursor-pointer hover:border-primary transition-all">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-primary text-[28px]">account_balance_wallet</span>
                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block">TurfTime Wallet</span>
                        <span className="text-xs text-on-surface-variant">Available Balance: ₹2,500.00</span>
                      </div>
                    </div>
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'wallet'}
                      onChange={() => setPaymentMethod('wallet')}
                      className="text-primary focus:ring-primary h-5 w-5"
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-6 bg-surface border-t border-outline-variant/10 flex flex-col gap-3">
              <button
                onClick={handlePaymentSubmit}
                disabled={paymentLoading}
                className="w-full h-14 bg-primary text-white rounded-full font-headline-sm text-headline-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:bg-primary-container active:scale-[0.98] transition-all disabled:opacity-75 disabled:cursor-not-allowed"
              >
                {paymentLoading ? (
                  <>
                    <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  <>
                    <span className="material-symbols-outlined">security</span>
                    <span>Pay ₹{calculations.finalAmount}</span>
                  </>
                )}
              </button>
              <span className="text-center text-[10px] text-on-surface-variant/60">
                🔒 Secured with 256-bit SSL encryption
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
