/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum UserRole {
  CUSTOMER = 'customer',
  OWNER = 'owner',
  ADMIN = 'admin'
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatarUrl?: string;
  joinedDate: string;
  isApproved?: boolean; // For Owner approvals
}

export interface Sport {
  id: string;
  name: string;
  icon: string; // Material symbol name
}

export interface Amenity {
  id: string;
  name: string;
  icon: string; // Material symbol name
}

export interface Turf {
  id: string;
  name: string;
  location: string;
  city: string;
  area: string;
  rating: number;
  reviewsCount: number;
  pricePerHour: number;
  sports: string[]; // Sport IDs
  amenities: string[]; // Amenity IDs
  images: string[];
  description: string;
  rules: string[];
  size?: string; // e.g. "7v7 Football", "5v5 Football", "Single's Court"
  isIndoor: boolean;
  hasParking: boolean;
  hasWashroom: boolean;
  hasCafeteria: boolean;
  hasDrinkingWater: boolean;
  hasFloodlights: boolean;
  hasChangingRoom: boolean;
  hasAC: boolean;
  isApproved: boolean; // Managed by Admin
  ownerId: string;
}

export interface Review {
  id: string;
  turfId: string;
  userName: string;
  userAvatar?: string;
  rating: number;
  comment: string;
  date: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  description: string;
  maxDiscount?: number;
  minBookingValue?: number;
}

export interface Booking {
  id: string;
  turfId: string;
  turfName: string;
  turfImage: string;
  userId: string;
  userName: string;
  userPhone: string;
  date: string; // YYYY-MM-DD
  timeSlot: string; // e.g. "09:00 AM"
  durationHours: number; // e.g. 1, 1.5, 2
  totalPrice: number;
  couponCodeUsed?: string;
  discountApplied: number;
  qrCodeValue: string;
  status: 'upcoming' | 'completed' | 'cancelled' | 'entered';
  bookedAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  message: string;
  date: string;
  isRead: boolean;
  type: 'booking' | 'coupon' | 'approval' | 'support';
}

export interface Payment {
  id: string;
  bookingId: string;
  amount: number;
  method: 'card' | 'upi' | 'wallet';
  status: 'success' | 'pending' | 'failed';
  transactionId: string;
  timestamp: string;
}

export interface SupportMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
