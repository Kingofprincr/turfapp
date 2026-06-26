/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Sport, Amenity, Turf, Coupon, Booking, Review, Notification } from './types';

export const SPORTS: Sport[] = [
  { id: 'football', name: 'Football', icon: 'sports_soccer' },
  { id: 'cricket', name: 'Cricket', icon: 'sports_cricket' },
  { id: 'tennis', name: 'Tennis', icon: 'sports_tennis' },
  { id: 'volleyball', name: 'Volleyball', icon: 'sports_volleyball' },
  { id: 'gym', name: 'Gym', icon: 'fitness_center' },
  { id: 'basketball', name: 'Basketball', icon: 'sports_basketball' },
  { id: 'badminton', name: 'Badminton', icon: 'badminton' }
];

export const AMENITIES: Amenity[] = [
  { id: 'parking', name: 'Parking', icon: 'local_parking' },
  { id: 'washroom', name: 'Washroom', icon: 'wc' },
  { id: 'cafe', name: 'Cafe', icon: 'coffee' },
  { id: 'showers', name: 'Showers', icon: 'shower' },
  { id: 'lounge', name: 'Lounge', icon: 'ac_unit' },
  { id: 'first_aid', name: 'First Aid', icon: 'first_page' },
  { id: 'floodlights', name: 'Floodlights', icon: 'light_mode' },
  { id: 'changing_room', name: 'Changing Room', icon: 'room' }
];

export const INITIAL_TURFS: Turf[] = [];

export const DEFAULT_COUPONS: Coupon[] = [];

export const DEFAULT_REVIEWS: Review[] = [];

export const INITIAL_BOOKINGS: Booking[] = [];

export const INITIAL_NOTIFICATIONS: Notification[] = [];
