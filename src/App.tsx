/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  User,
  UserRole,
  Turf,
  Booking,
  Review,
  Coupon,
  Notification
} from './types';
import {
  SPORTS,
  AMENITIES,
  INITIAL_TURFS,
  DEFAULT_COUPONS,
  DEFAULT_REVIEWS,
  INITIAL_BOOKINGS,
  INITIAL_NOTIFICATIONS
} from './data';

import { db, cleanDoc } from './firebase';
import { collection, doc, setDoc, getDocs, deleteDoc, updateDoc } from 'firebase/firestore';

// Import Modular Components
import CustomerHome from './components/CustomerHome';
import SearchDiscover from './components/SearchDiscover';
import TurfDetails from './components/TurfDetails';
import CalendarBooking from './components/CalendarBooking';
import ConfirmationScreen from './components/ConfirmationScreen';
import OwnerDashboard from './components/OwnerDashboard';
import AdminDashboard from './components/AdminDashboard';
import ProfileSettings from './components/ProfileSettings';
import ChatSupport from './components/ChatSupport';

export default function App() {
  // Screen Router state: 'splash' | 'onboarding' | 'login' | 'main' | 'details' | 'booking' | 'confirmation'
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'onboarding' | 'login' | 'main' | 'details' | 'booking' | 'confirmation'>('splash');
  
  // Onboarding slider step index (0, 1, 2)
  const [onboardingStep, setOnboardingStep] = useState(0);

  // Bottom Navigation tab: 'home' | 'search' | 'bookings' | 'wishlist' | 'profile'
  const [activeTab, setActiveTab] = useState<'home' | 'search' | 'bookings' | 'wishlist' | 'profile'>('home');

  // Login Phone State
  const [phoneCode, setPhoneCode] = useState('+1');
  const [phoneNum, setPhoneNum] = useState('');

  // Auth and registration state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [loginRole, setLoginRole] = useState<UserRole>(UserRole.CUSTOMER);
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState<UserRole>(UserRole.CUSTOMER);
  
  const [loginEmailOrPhone, setLoginEmailOrPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [registeredUsers, setRegisteredUsers] = useState<User[]>([
    {
      id: 'cust-1',
      name: 'Alex',
      email: 'alex.stadium@example.com',
      phone: '+1 000 000 0000',
      role: UserRole.CUSTOMER,
      joinedDate: 'Oct 2023'
    },
    {
      id: 'owner-1',
      name: 'Karthik S.',
      email: 'karthik@example.com',
      phone: '9876543210',
      role: UserRole.OWNER,
      joinedDate: 'Oct 2023',
      isApproved: true
    },
    {
      id: 'owner-2',
      name: 'Pranav J.',
      email: 'pranav@example.com',
      phone: '9123456780',
      role: UserRole.OWNER,
      joinedDate: 'Nov 2023',
      isApproved: false
    }
  ]);

  // Floating Chat Support toggle
  const [showSupportChat, setShowSupportChat] = useState(false);

  // Global State Database
  const [currentUser, setCurrentUser] = useState<User>({
    id: 'cust-1',
    name: 'Alex',
    email: 'alex.stadium@example.com',
    phone: '+1 000 000 0000',
    role: UserRole.CUSTOMER,
    joinedDate: 'Oct 2023'
  });

  const [turfs, setTurfs] = useState<Turf[]>(INITIAL_TURFS);
  const [bookings, setBookings] = useState<Booking[]>(INITIAL_BOOKINGS);
  const [coupons, setCoupons] = useState<Coupon[]>(DEFAULT_COUPONS);
  const [reviews, setReviews] = useState<Review[]>(DEFAULT_REVIEWS);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>(INITIAL_NOTIFICATIONS);
  const [dbError, setDbError] = useState<string | null>(null);

  // Selected state for details or active slot booking
  const [selectedTurfId, setSelectedTurfId] = useState<string | null>(null);
  const [latestBooking, setLatestBooking] = useState<Booking | null>(null);
  
  // Focused category ID when clicking categories on home screen
  const [focusedSportId, setFocusedSportId] = useState<string | undefined>(undefined);

  // Rescheduling booking modal states
  const [reschedulingBookingId, setReschedulingBookingId] = useState<string | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleSlot, setRescheduleSlot] = useState('06:30 PM');

  // Viewing QR ticket modal
  const [viewingTicketBooking, setViewingTicketBooking] = useState<Booking | null>(null);

  // Notification bell popover state
  const [showNotifications, setShowNotifications] = useState(false);

  // Firestore Data Loader & Synchronizer
  useEffect(() => {
    const loadFirestoreData = async () => {
      try {
        // 1. Fetch Users
        const usersSnap = await getDocs(collection(db, 'users'));
        let loadedUsers: User[] = [];
        if (usersSnap.empty) {
          // Seed default users to Firestore so they are persistently saved
          const defaultUsers: User[] = [
            {
              id: 'cust-1',
              name: 'Alex',
              email: 'alex.stadium@example.com',
              phone: '+1 000 000 0000',
              role: UserRole.CUSTOMER,
              joinedDate: 'Oct 2023'
            },
            {
              id: 'owner-1',
              name: 'Karthik S.',
              email: 'karthik@example.com',
              phone: '9876543210',
              role: UserRole.OWNER,
              joinedDate: 'Oct 2023',
              isApproved: true
            },
            {
              id: 'owner-2',
              name: 'Pranav J.',
              email: 'pranav@example.com',
              phone: '9123456780',
              role: UserRole.OWNER,
              joinedDate: 'Nov 2023',
              isApproved: false
            },
            {
              id: 'admin-1',
              name: 'Platform Administrator',
              email: 'admin',
              phone: '9999999999',
              role: UserRole.ADMIN,
              joinedDate: 'Jun 2026'
            }
          ];
          for (const u of defaultUsers) {
            await setDoc(doc(db, 'users', u.id), cleanDoc(u));
          }
          loadedUsers = defaultUsers;
        } else {
          usersSnap.forEach(d => {
            loadedUsers.push(d.data() as User);
          });
        }
        setRegisteredUsers(loadedUsers);

        // Update current user context if loaded from database
        const alexUser = loadedUsers.find(u => u.id === 'cust-1');
        if (alexUser) {
          setCurrentUser(alexUser);
        }

        // 2. Fetch Turfs
        const turfsSnap = await getDocs(collection(db, 'turfs'));
        const loadedTurfs: Turf[] = [];
        turfsSnap.forEach(d => {
          loadedTurfs.push(d.data() as Turf);
        });
        setTurfs(loadedTurfs);

        // 3. Fetch Bookings
        const bookingsSnap = await getDocs(collection(db, 'bookings'));
        const loadedBookings: Booking[] = [];
        bookingsSnap.forEach(d => {
          loadedBookings.push(d.data() as Booking);
        });
        setBookings(loadedBookings);

        // 4. Fetch Coupons
        const couponsSnap = await getDocs(collection(db, 'coupons'));
        const loadedCoupons: Coupon[] = [];
        couponsSnap.forEach(d => {
          loadedCoupons.push(d.data() as Coupon);
        });
        setCoupons(loadedCoupons);

        // 5. Fetch Reviews
        const reviewsSnap = await getDocs(collection(db, 'reviews'));
        const loadedReviews: Review[] = [];
        reviewsSnap.forEach(d => {
          loadedReviews.push(d.data() as Review);
        });
        setReviews(loadedReviews);

      } catch (error: any) {
        console.error('Error seeding/fetching Firestore database:', error);
        setDbError(error?.message || String(error));
      }
    };

    loadFirestoreData();
  }, []);

  // Auto-progress Splash Screen
  useEffect(() => {
    if (currentScreen === 'splash') {
      const timer = setTimeout(() => {
        setCurrentScreen('login');
      }, 2500);
      return () => clearTimeout(timer);
    }
  }, [currentScreen]);

  // Onboarding content definitions
  const onboardingSlides = [
    {
      title: "Find the Best Turfs",
      highlight: "Near You",
      description: "Discover professional-grade pitches, check real-time availability, and join matches in your neighborhood with just a few taps.",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuD0L7bRcjQPtNMF4yvVzW6nji5Zl_C_Qm1_W3HuQAu8LZflnSO4jzRrj4axkKhPvmgmrQDUCKPHoXPilzjS2fgv3tAtKkBMXoFMel1UtioAPFI0PjWv34Reaw60MReqXKoyjtxo7fTOLVsuNb12Kr4W4PN7uDjSmSNsAN0-3ZVkJpV_6YeJ8ojueaotVd0o_UsWO6eNCSxXHedQALHj1PatXV-nlqssgdzPW4u9Nzxyy3nsKcakjZLTzCoLGgICKCk3VBlECo972-M"
    },
    {
      title: "Choose Slots &",
      highlight: "Book Instantly",
      description: "Rent pitches for 1 hour, 1.5 hours or more. Easily apply promo codes, check maintenance inclusions, and secure slot confirmations.",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuCsTimn47jducTdUxzTuhRp822ioXST76QxBPvt3VWxWHABiM6n0kIyFRZdLJqi-7uI2MuniUNDg_EuVxw1OIj429WTQ90By2T4xRO7VZa16csKHfW8z-414JDJh8N_MtEaALDLRBW_Zstf6TomXP8kfW3zHVfTe_sZmEXgXZveutuRy22R6J16EwLUjQnmPa5tX3t58YSuUUDwNdYyDyAe_bF8tMu3WdfaQLX9P7EczLlQ9Jy-L_UxsiPfFD1Qp2k_PYSzCAsMLnQ"
    },
    {
      title: "Secure Verification with",
      highlight: "QR Tickets",
      description: "Each reservation generates an instant secure digital receipt QR Code. Walk right on to the pitch without any administrative hassle.",
      image: "https://lh3.googleusercontent.com/aida-public/AB6AXuAYJ3HLtkNPNVXvLdV4KjJFMKZTatqnryt5-ZSRC5ScohGnZSI2sVLxFq1ejzDtksOJ6vYHIfw0Hu_LFTIwbSgG7hsFxSJJncWozgfq6sHrnMcnwGHqX_k6P3IZ7-KClu4r_rNKm4B6hu_hjwCNeVD-2lFj1EGbLHSob0dOk3OJ9AsRst98doLTv77W7mmybbRV6fOSa1QC0Or0_a0ZbnIkIePLq9kinJNFLj_OrFgxLsHNw2vc7_4WizkRrTuhvE7CidwqUa7AFrg"
    }
  ];

  const handleOnboardingNext = () => {
    if (onboardingStep < 2) {
      setOnboardingStep(prev => prev + 1);
    } else {
      setCurrentScreen('login');
    }
  };

  const handleLoginSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    const query = loginEmailOrPhone.trim();
    const pwd = loginPassword;

    // Admin backdoor login check
    if (query.toLowerCase() === 'admin' && pwd === 'Admin@123') {
      const adminUser: User = {
        id: 'admin-1',
        name: 'Platform Administrator',
        email: 'admin',
        phone: '9999999999',
        role: UserRole.ADMIN,
        joinedDate: 'Jun 2026'
      };
      setCurrentUser(adminUser);
      setCurrentScreen('main');
      return;
    }

    if (!query) {
      // Auto-fallback based on selected loginRole
      const targetId = loginRole === UserRole.OWNER ? 'owner-1' : 'cust-1';
      const defaultUser = registeredUsers.find(u => u.id === targetId) || registeredUsers.find(u => u.role === loginRole) || registeredUsers[0];
      setCurrentUser(defaultUser);
      setCurrentScreen('main');
      return;
    }

    // Find if the user exists under any role first
    const foundUser = registeredUsers.find(
      u => u.email.toLowerCase() === query.toLowerCase() || u.phone === query
    );

    if (!foundUser) {
      setAuthError(`No account found for "${query}". Please register first.`);
      return;
    }

    // Check if the role matches
    if (foundUser.role !== loginRole) {
      const roleText = foundUser.role === UserRole.OWNER ? 'Turf Owner' : 'Customer';
      setAuthError(`This account is registered as a ${roleText}. Please select the correct tab above.`);
      return;
    }

    setCurrentUser(foundUser);
    setCurrentScreen('main');
  };

  const handleRegisterSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    if (!regName.trim() || !regPhone.trim() || !regEmail.trim() || !regPassword.trim()) {
      setAuthError('All fields are required.');
      return;
    }

    if (!regEmail.includes('@')) {
      setAuthError('Please enter a valid email address.');
      return;
    }

    const exists = registeredUsers.some(
      u => u.email.toLowerCase() === regEmail.trim().toLowerCase() || u.phone === regPhone.trim()
    );

    if (exists) {
      setAuthError('This email or phone number is already registered.');
      return;
    }

    const newUser: User = {
      id: regRole === UserRole.OWNER ? `owner-${Date.now()}` : `cust-${Date.now()}`,
      name: regName.trim(),
      email: regEmail.trim().toLowerCase(),
      phone: regPhone.trim(),
      role: regRole,
      joinedDate: new Date().toLocaleString('default', { month: 'short', year: 'numeric' })
    };

    // Save newly registered user profile to the actual cloud database
    setDoc(doc(db, 'users', newUser.id), cleanDoc(newUser))
      .then(() => {
        setRegisteredUsers(prev => [...prev, newUser]);
        setAuthSuccess('Registration successful! Please sign in with your credentials.');
        
        // Pre-populate login email/phone
        setLoginEmailOrPhone(newUser.email);
        
        // Clear registration state
        setRegName('');
        setRegPhone('');
        setRegEmail('');
        setRegPassword('');
        
        // Switch to login
        setAuthMode('login');
      })
      .catch(err => {
        console.error('Error saving user to Firestore:', err);
        setAuthError('Failed to save to database: ' + (err?.message || err?.code || String(err)));
      });
  };

  const handleRoleChange = (newRole: UserRole) => {
    setCurrentUser(prev => ({
      ...prev,
      role: newRole
    }));
  };

  const handleUpdateProfile = (name: string, email: string, phone: string) => {
    const updatedUser = { ...currentUser, name, email, phone };
    setCurrentUser(updatedUser);
    setRegisteredUsers(prev => prev.map(u => u.id === updatedUser.id ? updatedUser : u));
    setDoc(doc(db, 'users', updatedUser.id), cleanDoc(updatedUser))
      .catch(err => console.error('Error updating user in Firestore:', err));
  };

  // State update callbacks mapped to parent
  const handleToggleWishlist = (turfId: string) => {
    setWishlist(prev =>
      prev.includes(turfId) ? prev.filter(id => id !== turfId) : [...prev, turfId]
    );
  };

  const handleConfirmBooking = (booking: Booking) => {
    // Save to Firestore
    setDoc(doc(db, 'bookings', booking.id), cleanDoc(booking))
      .then(() => {
        setBookings(prev => [booking, ...prev]);
        setLatestBooking(booking);
        
        // Add Notification
        const newNotif: Notification = {
          id: `notif-${Date.now()}`,
          userId: currentUser.id,
          title: 'Booking Confirmed!',
          message: `Your slot at ${booking.turfName} on ${booking.date} is secured.`,
          date: new Date().toISOString().split('T')[0],
          isRead: false,
          type: 'booking'
        };
        setNotifications(prev => [newNotif, ...prev]);
        
        setCurrentScreen('confirmation');
      })
      .catch(err => {
        console.error('Error saving booking to Firestore:', err);
      });
  };

  // Action Cancel Reservation
  const handleCancelBooking = (bookingId: string) => {
    if (confirm('Are you sure you want to cancel this booking? You will receive a 100% refund in your TurfTime Wallet.')) {
      const targetBooking = bookings.find(b => b.id === bookingId);
      if (targetBooking) {
        const updatedBooking: Booking = { ...targetBooking, status: 'cancelled' };
        setDoc(doc(db, 'bookings', bookingId), cleanDoc(updatedBooking))
          .then(() => {
            setBookings(prev =>
              prev.map(b => (b.id === bookingId ? updatedBooking : b))
            );
            
            const newNotif: Notification = {
              id: `notif-${Date.now()}`,
              userId: currentUser.id,
              title: 'Booking Cancelled',
              message: 'Your slot refund has been credited successfully.',
              date: new Date().toISOString().split('T')[0],
              isRead: false,
              type: 'booking'
            };
            setNotifications(prev => [newNotif, ...prev]);
          })
          .catch(err => console.error('Error cancelling booking in Firestore:', err));
      }
    }
  };

  // Reschedule Trigger
  const handleOpenReschedule = (bookingId: string) => {
    const booking = bookings.find(b => b.id === bookingId);
    if (booking) {
      setReschedulingBookingId(bookingId);
      setRescheduleDate(booking.date);
      setRescheduleSlot(booking.timeSlot);
    }
  };

  const handleConfirmReschedule = () => {
    if (reschedulingBookingId) {
      const targetBooking = bookings.find(b => b.id === reschedulingBookingId);
      if (targetBooking) {
        const updatedBooking: Booking = { ...targetBooking, date: rescheduleDate, timeSlot: rescheduleSlot };
        setDoc(doc(db, 'bookings', reschedulingBookingId), cleanDoc(updatedBooking))
          .then(() => {
            setBookings(prev =>
              prev.map(b => (b.id === reschedulingBookingId ? updatedBooking : b))
            );
            setReschedulingBookingId(null);
            alert('Reschedule processed successfully!');
          })
          .catch(err => console.error('Error rescheduling booking in Firestore:', err));
      }
    }
  };

  // Turf list for different customer views
  const nearbyTurfs = useMemo(() => turfs.filter(t => t.isApproved && t.rating >= 4.7), [turfs]);
  const popularTurfs = useMemo(() => turfs.filter(t => t.isApproved), [turfs]);
  const wishlistTurfs = useMemo(() => turfs.filter(t => wishlist.includes(t.id)), [turfs, wishlist]);

  // Selected active turf object
  const activeTurf = useMemo(() => {
    if (selectedTurfId) {
      return turfs.find(t => t.id === selectedTurfId) || null;
    }
    return null;
  }, [turfs, selectedTurfId]);

  // Unread notification count
  const unreadCount = useMemo(() => notifications.filter(n => !n.isRead).length, [notifications]);

  return (
    <div className="relative min-h-screen bg-background text-on-surface flex flex-col font-sans select-none">
      
      {dbError && (
        <div className="bg-red-600 text-white text-xs px-4 py-2.5 text-center font-semibold relative z-50 flex items-center justify-center gap-2 shadow-sm">
          <span className="material-symbols-outlined text-[16px]">cloud_off</span>
          <span>Database Connection Notice: {dbError}</span>
          <button onClick={() => setDbError(null)} className="ml-2 hover:opacity-80 underline font-bold cursor-pointer">Dismiss</button>
        </div>
      )}
      
      {/* 1. SPLASH SCREEN */}
      {currentScreen === 'splash' && (
        <main className="relative flex flex-col items-center justify-center min-h-screen w-full px-container-margin bg-white">
          <div className="absolute inset-0 pointer-events-none opacity-[0.03]" style={{ backgroundImage: "radial-gradient(circle at 2px 2px, #16a34a 1px, transparent 0)", backgroundSize: '40px 40px' }}></div>
          <div className="flex flex-col items-center space-y-lg animate-pulse-soft">
            <div className="relative w-32 h-32 md:w-40 md:h-40 flex items-center justify-center text-primary">
              <svg className="w-full h-full text-primary drop-shadow-sm" fill="none" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                <path d="M50 10C50 10 20 40 20 70C20 86.5685 33.4315 100 50 100C66.5685 100 80 86.5685 80 70C80 40 50 10 50 10Z" fill="currentColor" fillOpacity="0.1"></path>
                <path d="M50 20L50 90" stroke="currentColor" strokeLinecap="round" strokeWidth="6"></path>
                <path d="M30 65L70 65" stroke="currentColor" strokeLinecap="round" strokeWidth="6"></path>
                <path d="M35 45C35 45 45 50 50 50C55 50 65 45 65 45" stroke="currentColor" strokeLinecap="round" strokeWidth="4"></path>
                <rect height="70" rx="8" stroke="currentColor" strokeWidth="4" width="70" x="15" y="15"></rect>
              </svg>
            </div>
            <div className="text-center space-y-xs">
              <h1 className="font-display text-display text-primary tracking-tight">TurfTime</h1>
              <p className="font-body-md text-body-md text-secondary tracking-widest uppercase">Premium Pitch Booking</p>
            </div>
          </div>
          <div className="fixed bottom-xl w-full max-w-[240px] px-container-margin flex flex-col items-center space-y-sm">
            <div className="w-full h-1 bg-surface-container rounded-full overflow-hidden relative">
              <div className="loader-progress bg-primary" />
            </div>
            <span className="font-label-md text-label-md text-on-surface-variant/60">Initializing Arena...</span>
          </div>
        </main>
      )}

      {/* 2. ONBOARDING SLIDER */}
      {currentScreen === 'onboarding' && (
        <main className="relative min-h-screen flex flex-col pt-16 bg-background">
          <header className="fixed top-0 left-0 right-0 z-50 h-16 flex items-center justify-between px-container-margin max-w-xl mx-auto">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-primary font-bold">sports_soccer</span>
              <span className="font-headline-sm text-headline-sm text-primary tracking-tight">TurfTime</span>
            </div>
            <button onClick={() => setCurrentScreen('login')} className="font-semibold text-on-surface-variant/80 hover:text-primary transition-colors duration-200">
              Skip
            </button>
          </header>

          <div className="flex-grow flex items-center justify-center px-container-margin py-8">
            <div className="relative w-full max-w-md aspect-[4/5] rounded-[32px] overflow-hidden shadow-2xl bg-surface-container border border-outline-variant/10">
              <img
                src={onboardingSlides[onboardingStep].image}
                alt="Onboarding feature"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 scale-100 hover:scale-105"
              />
              <div className="absolute top-8 right-8 z-10 backdrop-blur-md bg-white/40 p-4 rounded-xl border border-white/20 shadow-lg">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-sm" style={{ fontVariationSettings: "'FILL' 1" }}>location_on</span>
                  </div>
                  <div>
                    <p className="font-label-md text-label-md text-on-surface leading-none">Nearby</p>
                    <p className="text-[10px] text-on-surface-variant font-semibold">2.4km away</p>
                  </div>
                </div>
              </div>
              <div className="absolute bottom-12 left-8 z-10 backdrop-blur-md bg-white/60 p-4 rounded-2xl border border-white/30 shadow-lg max-w-[200px]">
                <div className="flex -space-x-2 mb-2">
                  <span className="w-8 h-8 rounded-full bg-primary text-white text-[10px] font-bold flex items-center justify-center border-2 border-white">TS</span>
                  <div className="w-8 h-8 rounded-full border-2 border-white bg-primary flex items-center justify-center text-[10px] font-bold text-white">+12</div>
                </div>
                <p className="font-label-md text-label-md text-on-background font-semibold leading-tight">Excellent pitches & active matches.</p>
              </div>
              <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/50 to-transparent" />
            </div>
          </div>

          <div className="max-w-md mx-auto w-full px-container-margin pb-12 space-y-lg">
            <div className="text-center space-y-sm">
              <h2 className="font-headline-lg text-headline-lg text-on-surface leading-tight font-bold">
                {onboardingSlides[onboardingStep].title}{' '}
                <span className="text-primary">{onboardingSlides[onboardingStep].highlight}</span>
              </h2>
              <p className="text-body-md text-on-surface-variant leading-relaxed px-4">
                {onboardingSlides[onboardingStep].description}
              </p>
            </div>

            <div className="flex justify-between items-center px-4">
              {/* Pagination Dots */}
              <div className="flex gap-2">
                {[0, 1, 2].map(step => (
                  <button
                    key={step}
                    onClick={() => setOnboardingStep(step)}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      step === onboardingStep ? 'w-6 bg-primary' : 'w-2 bg-outline-variant/50'
                    }`}
                  />
                ))}
              </div>

              {/* Action next btn */}
              <button
                onClick={handleOnboardingNext}
                className="bg-primary text-white font-label-lg text-label-lg py-3.5 px-6 rounded-xl shadow-lg shadow-primary/20 hover:bg-primary-container active:scale-95 transition-all duration-200 flex items-center justify-center gap-2"
              >
                {onboardingStep === 2 ? 'Get Started' : 'Next'}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </button>
            </div>
          </div>
        </main>
      )}

      {/* 3. LOGIN SCREEN */}
      {currentScreen === 'login' && (
        <main className="min-h-screen flex flex-col justify-center items-center p-container-margin md:p-12 overflow-x-hidden bg-slate-50">
          <div className="fixed top-8 left-1/2 -translate-x-1/2 z-50">
            <h1 className="font-headline-lg-mobile text-headline-lg-mobile text-primary font-bold tracking-tight">TurfTime</h1>
          </div>

          <div className="w-full max-w-md flex flex-col items-center gap-6 relative z-10 pt-12">
            <div className="w-full bg-white border border-slate-100 shadow-sm rounded-3xl p-6 text-center">
              <h2 className="font-headline-md text-xl font-bold text-slate-800">
                {authMode === 'login' ? 'Welcome Back!' : 'Create an Account'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {authMode === 'login'
                  ? 'Sign in to discover and book premium pitches instantly.'
                  : 'Join TurfTime to start booking or listing sports arenas.'}
              </p>
            </div>

            {/* Error & Success Messages */}
            {authError && (
              <div className="w-full bg-red-50 border border-red-200 text-red-600 text-xs px-4 py-3 rounded-2xl flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{authError}</span>
              </div>
            )}
            {authSuccess && (
              <div className="w-full bg-green-900/10 border border-green-900/20 text-green-900 text-xs px-4 py-3 rounded-2xl flex items-center gap-2 animate-pulse-soft">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                <span>{authSuccess}</span>
              </div>
            )}

            {authMode === 'login' ? (
              /* LOGIN FORM */
              <div className="w-full flex flex-col gap-4">
                {/* Role Toggle Tabs */}
                <div className="w-full grid grid-cols-2 p-1.5 bg-slate-100/80 rounded-2xl border border-slate-200/40">
                  <button
                    type="button"
                    onClick={() => {
                      setLoginRole(UserRole.CUSTOMER);
                      setAuthError('');
                      setLoginEmailOrPhone('alex.stadium@example.com');
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      loginRole === UserRole.CUSTOMER
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">sports_soccer</span>
                    <span>Customer Login</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setLoginRole(UserRole.OWNER);
                      setAuthError('');
                      setLoginEmailOrPhone('sarah@example.com');
                    }}
                    className={`py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
                      loginRole === UserRole.OWNER
                        ? 'bg-white text-primary shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">storefront</span>
                    <span>Turf Owner Login</span>
                  </button>
                </div>

                <form onSubmit={handleLoginSubmit} className="w-full flex flex-col gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-500 ml-1">
                      {loginRole === UserRole.OWNER ? 'Turf Owner Email or Phone' : 'Customer Email or Phone'}
                    </label>
                    <input
                      type="text"
                      value={loginEmailOrPhone}
                      onChange={e => setLoginEmailOrPhone(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300 font-sans"
                      placeholder={loginRole === UserRole.OWNER ? 'sarah@example.com' : 'alex@example.com'}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label className="text-xs font-semibold text-slate-500 ml-1">Password</label>
                    <input
                      type="password"
                      value={loginPassword}
                      onChange={e => setLoginPassword(e.target.value)}
                      className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300"
                      placeholder="••••••••"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full h-12 bg-primary text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-primary/95 active:scale-[0.98] transition-transform duration-150"
                  >
                    <span>Sign In as {loginRole === UserRole.OWNER ? 'Turf Owner' : 'Customer'}</span>
                    <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                  </button>

                  <div className="flex flex-col gap-2 mt-2 px-1 text-xs">
                    <div className="flex justify-between items-center w-full">
                      <span className="text-slate-400">Demo quick sign-in: click Sign In directly</span>
                      <button
                        type="button"
                        onClick={() => {
                          setAuthError('');
                          setAuthSuccess('');
                          setAuthMode('register');
                        }}
                        className="text-primary font-bold hover:underline cursor-pointer"
                      >
                        New user? Sign up
                      </button>
                    </div>
                    <div className="text-center text-slate-400 border-t border-slate-100 pt-2 text-[10px]">
                      Access Admin Panel with: <span className="font-mono text-primary font-semibold select-all">admin</span> & <span className="font-mono text-primary font-semibold select-all">Admin@123</span>
                    </div>
                  </div>
                </form>
              </div>
            ) : (
              /* REGISTRATION FORM */
              <form onSubmit={handleRegisterSubmit} className="w-full flex flex-col gap-4 bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 ml-1">Full Name</label>
                  <input
                    type="text"
                    value={regName}
                    onChange={e => setRegName(e.target.value)}
                    className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300"
                    placeholder="Alex Smith"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 ml-1">Phone Number</label>
                  <input
                    type="tel"
                    value={regPhone}
                    onChange={e => setRegPhone(e.target.value)}
                    className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300"
                    placeholder="+1 000 000 0000"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 ml-1">Email Address</label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={e => setRegEmail(e.target.value)}
                    className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300"
                    placeholder="alex@example.com"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 ml-1">Password</label>
                  <input
                    type="password"
                    value={regPassword}
                    onChange={e => setRegPassword(e.target.value)}
                    className="w-full h-12 px-4 bg-slate-50 border border-slate-100 rounded-xl text-sm focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-slate-300"
                    placeholder="Create a strong password"
                    required
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-slate-500 ml-1">Select Account Type</label>
                  <div className="grid grid-cols-2 gap-3 mt-1">
                    <button
                      type="button"
                      onClick={() => setRegRole(UserRole.CUSTOMER)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                        regRole === UserRole.CUSTOMER
                          ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary font-semibold'
                          : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px] mb-1">sports_soccer</span>
                      <span className="text-xs font-bold">Customer</span>
                      <span className="text-[10px] text-slate-400">Book pitches</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegRole(UserRole.OWNER)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all ${
                        regRole === UserRole.OWNER
                          ? 'border-primary bg-primary/5 text-primary ring-1 ring-primary font-semibold'
                          : 'border-slate-100 bg-slate-50 text-slate-500 hover:border-slate-200'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[20px] mb-1">storefront</span>
                      <span className="text-xs font-bold">Turf Owner</span>
                      <span className="text-[10px] text-slate-400">List & manage</span>
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-12 bg-primary text-white rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shadow-sm hover:bg-primary/95 active:scale-[0.98] transition-transform duration-150 mt-2"
                >
                  <span>Register Account</span>
                  <span className="material-symbols-outlined text-[18px]">how_to_reg</span>
                </button>

                <div className="flex justify-center items-center px-2 text-xs mt-2">
                  <span className="text-slate-400">Already have an account?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthSuccess('');
                      setAuthMode('login');
                    }}
                    className="text-primary font-bold hover:underline cursor-pointer ml-1"
                  >
                    Sign In
                  </button>
                </div>
              </form>
            )}
          </div>
        </main>
      )}

      {/* 4. MAIN NAVIGATION TAB CONTROLLER */}
      {currentScreen === 'main' && (
        <div className="flex-grow flex flex-col min-h-screen pb-32 max-w-7xl mx-auto w-full px-container-margin pt-20">
          
          {/* Notification Alert System Bell Drawer */}
          {showNotifications && (
            <div className="fixed inset-0 z-50 overflow-hidden flex justify-end bg-black/40" onClick={() => setShowNotifications(false)}>
              <div
                className="w-full max-w-md bg-white h-full shadow-2xl p-6 overflow-y-auto space-y-md animate-fade-in"
                onClick={e => e.stopPropagation()}
              >
                <div className="flex justify-between items-center border-b border-outline-variant/20 pb-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">Inbox Alerts</h3>
                  <button
                    onClick={() => {
                      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
                      setShowNotifications(false);
                    }}
                    className="text-xs text-primary font-bold hover:underline"
                  >
                    Clear All
                  </button>
                </div>
                <div className="space-y-4">
                  {notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`p-4 rounded-2xl border ${
                        notif.isRead ? 'bg-white border-outline-variant/20' : 'bg-primary/5 border-primary/20'
                      } space-y-1`}
                    >
                      <div className="flex justify-between items-start">
                        <span className="font-label-lg text-label-lg text-on-surface font-semibold">{notif.title}</span>
                        <span className="text-[10px] text-on-surface-variant/50">{notif.date}</span>
                      </div>
                      <p className="text-body-md text-on-surface-variant leading-relaxed">{notif.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Nav Header Appbar (Mounted in tab scope dynamically if needed, or constant for admin/owners) */}
          {currentUser.role !== UserRole.CUSTOMER && (
            <header className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-outline-variant/10 shadow-sm h-16 flex justify-between items-center px-container-margin max-w-7xl mx-auto">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-primary font-bold">sports_soccer</span>
                <span className="font-headline-sm text-headline-sm text-primary tracking-tight">TurfTime Manager</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">
                  {currentUser.role} View
                </span>
                <button
                  onClick={() => setShowSupportChat(true)}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container"
                >
                  <span className="material-symbols-outlined text-primary">support_agent</span>
                </button>
                <button
                  onClick={() => setCurrentScreen('login')}
                  className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-red-50 text-red-500"
                  title="Logout"
                >
                  <span className="material-symbols-outlined">logout</span>
                </button>
              </div>
            </header>
          )}

          {/* CUSTOMER Tab Routing */}
          {currentUser.role === UserRole.CUSTOMER && (
            <>
              {activeTab === 'home' && (
                <CustomerHome
                  userName={currentUser.name}
                  nearbyTurfs={nearbyTurfs}
                  popularTurfs={popularTurfs}
                  onLogout={() => setCurrentScreen('login')}
                  onSelectTurf={id => {
                    setSelectedTurfId(id);
                    setCurrentScreen('details');
                  }}
                  onOpenBooking={id => {
                    setSelectedTurfId(id);
                    setCurrentScreen('booking');
                  }}
                  onSearchFocus={sportId => {
                    setFocusedSportId(sportId);
                    setActiveTab('search');
                  }}
                />
              )}

              {activeTab === 'search' && (
                <SearchDiscover
                  initialSportId={focusedSportId}
                  turfs={turfs}
                  onSelectTurf={id => {
                    setSelectedTurfId(id);
                    setCurrentScreen('details');
                  }}
                  onOpenBooking={id => {
                    setSelectedTurfId(id);
                    setCurrentScreen('booking');
                  }}
                />
              )}

              {activeTab === 'bookings' && (
                <div className="space-y-lg">
                  <div className="mb-4">
                    <h2 className="font-headline-md text-headline-md text-on-surface">Your Booking History</h2>
                    <p className="text-body-md text-on-surface-variant">Check upcoming slot schedules, QR vouchers, and completed sessions.</p>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="bg-white/50 border border-dashed border-outline-variant/30 rounded-3xl p-12 text-center text-on-surface-variant">
                      No bookings recorded yet. Go find your first pitch slot!
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {bookings.map(bk => (
                        <div key={bk.id} className="p-4 rounded-3xl bg-white border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] hover:shadow-sm space-y-4">
                          <div className="flex gap-4">
                            <img src={bk.turfImage} alt={bk.turfName} className="w-20 h-20 rounded-2xl object-cover" />
                            <div className="min-w-0 flex-grow">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="font-headline-sm text-headline-sm text-on-surface truncate">{bk.turfName}</h3>
                                <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full capitalize ${
                                  bk.status === 'upcoming'
                                    ? 'bg-primary/10 text-primary'
                                    : bk.status === 'entered'
                                    ? 'bg-emerald-900/10 text-emerald-900 border border-emerald-900/20'
                                    : bk.status === 'completed'
                                    ? 'bg-secondary-container text-on-secondary-container'
                                    : 'bg-red-50 text-red-500'
                                }`}>
                                  {bk.status === 'entered' ? 'Entered Turf' : bk.status}
                                </span>
                              </div>
                              <p className="text-xs text-on-surface-variant mt-1">
                                ID: <span className="font-mono text-on-surface">{bk.id}</span>
                              </p>
                              <p className="text-body-md text-on-surface-variant font-medium mt-0.5">
                                {bk.date} • {bk.timeSlot} ({bk.durationHours}h)
                              </p>
                            </div>
                          </div>

                          <div className="pt-3 border-t border-outline-variant/10 flex justify-between items-center text-xs">
                            <span className="font-semibold text-primary">Paid Amount: ₹{bk.totalPrice}</span>
                            
                            {bk.status === 'upcoming' ? (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => setViewingTicketBooking(bk)}
                                  className="px-3.5 py-1.5 bg-emerald-900/10 text-emerald-900 rounded-full font-semibold hover:bg-emerald-900/20 flex items-center gap-1 border border-emerald-900/30"
                                >
                                  <span className="material-symbols-outlined text-[16px]">qr_code_2</span>
                                  Show Ticket
                                </button>
                                <button
                                  onClick={() => handleCancelBooking(bk.id)}
                                  className="px-3.5 py-1.5 border border-red-200 text-red-500 rounded-full font-semibold hover:bg-red-50"
                                >
                                  Cancel
                                </button>
                                <button
                                  onClick={() => handleOpenReschedule(bk.id)}
                                  className="px-3.5 py-1.5 bg-primary text-white rounded-full font-semibold hover:bg-primary-container"
                                >
                                  Reschedule
                                </button>
                              </div>
                            ) : bk.status === 'entered' ? (
                              <span className="text-emerald-900 font-semibold flex items-center gap-1 bg-emerald-900/10 px-3 py-1 rounded-full border border-emerald-900/30">
                                <span className="material-symbols-outlined text-[16px]">verified</span> Entry Confirmed
                              </span>
                            ) : bk.status === 'cancelled' ? (
                              <span className="text-red-500 font-semibold">Cancelled & Refunded</span>
                            ) : (
                              <button
                                onClick={() => {
                                  alert('Review submitted successfully!');
                                }}
                                className="px-4 py-1.5 border border-outline-variant text-on-surface-variant rounded-full font-semibold"
                              >
                                Review Pitch
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Rescheduling Modal dialog popup */}
                  {reschedulingBookingId && (
                    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
                      <div className="bg-white rounded-3xl p-6 max-w-sm w-full border border-outline-variant/20 shadow-2xl space-y-md">
                        <div className="flex justify-between items-center border-b border-outline-variant/10 pb-3">
                          <h4 className="font-headline-sm text-headline-sm text-on-surface">Reschedule Slot</h4>
                          <button onClick={() => setReschedulingBookingId(null)} className="material-symbols-outlined text-[20px]">
                            close
                          </button>
                        </div>
                        <div className="space-y-4">
                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1">Select New Date</label>
                            <input
                              type="date"
                              value={rescheduleDate}
                              onChange={e => setRescheduleDate(e.target.value)}
                              className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-on-surface-variant mb-1">Select New Timing Slot</label>
                            <select
                              value={rescheduleSlot}
                              onChange={e => setRescheduleSlot(e.target.value)}
                              className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md"
                            >
                              <option value="08:00 AM">08:00 AM</option>
                              <option value="09:00 AM">09:00 AM</option>
                              <option value="01:00 PM">01:00 PM</option>
                              <option value="03:30 PM">03:30 PM</option>
                              <option value="06:30 PM">06:30 PM</option>
                              <option value="08:00 PM">08:00 PM</option>
                              <option value="09:30 PM">09:30 PM</option>
                            </select>
                          </div>
                        </div>
                        <div className="pt-2 flex gap-3">
                          <button
                            onClick={() => setReschedulingBookingId(null)}
                            className="flex-1 py-3 bg-surface-container rounded-xl text-xs font-semibold"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={handleConfirmReschedule}
                            className="flex-1 py-3 bg-primary text-white rounded-xl text-xs font-bold"
                          >
                            Confirm Update
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'wishlist' && (
                <div className="space-y-lg">
                  <div className="mb-4">
                    <h2 className="font-headline-md text-headline-md text-on-surface">Your Favourites Pitch List</h2>
                    <p className="text-body-md text-on-surface-variant">Access bookmarks and quick-book your regular turf arenas.</p>
                  </div>

                  {wishlistTurfs.length === 0 ? (
                    <div className="bg-white/50 border border-dashed border-outline-variant/30 rounded-3xl p-12 text-center text-on-surface-variant">
                      No bookmarks yet. Tapping the heart icon on any turf stores them here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
                      {wishlistTurfs.map(turf => (
                        <div
                          key={turf.id}
                          className="bg-white rounded-3xl overflow-hidden border border-outline-variant/10 shadow-sm flex flex-col justify-between"
                        >
                          <div className="h-44 w-full relative">
                            <img src={turf.images[0]} alt={turf.name} className="w-full h-full object-cover" />
                            <button
                              onClick={() => handleToggleWishlist(turf.id)}
                              className="absolute top-3 right-3 w-9 h-9 bg-white/95 rounded-full flex items-center justify-center text-red-500 shadow-sm"
                            >
                              <span className="material-symbols-outlined text-[18px] material-symbols-filled">favorite</span>
                            </button>
                          </div>
                          <div className="p-5 flex-grow flex flex-col justify-between space-y-4">
                            <div>
                              <h3 className="font-headline-sm text-headline-sm text-on-surface">{turf.name}</h3>
                              <p className="text-body-md text-on-surface-variant mt-1">{turf.location}</p>
                            </div>
                            <div className="flex justify-between items-center pt-3 border-t border-outline-variant/10">
                              <span className="font-bold text-primary">₹{turf.pricePerHour}/hr</span>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    setSelectedTurfId(turf.id);
                                    setCurrentScreen('details');
                                  }}
                                  className="px-4 py-2 border border-outline-variant text-xs font-semibold rounded-full hover:bg-surface-container"
                                >
                                  Details
                                </button>
                                <button
                                  onClick={() => {
                                    setSelectedTurfId(turf.id);
                                    setCurrentScreen('booking');
                                  }}
                                  className="px-4 py-2 bg-primary text-white rounded-full text-xs font-semibold"
                                >
                                  Book Now
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'profile' && (
                <ProfileSettings
                  user={currentUser}
                  onRoleChange={handleRoleChange}
                  onUpdateProfile={handleUpdateProfile}
                  onOpenSupport={() => setShowSupportChat(true)}
                />
              )}
            </>
          )}

          {/* TURF OWNER TAB VIEWPORT */}
          {currentUser.role === UserRole.OWNER && (
            <div className="mt-4">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="font-headline-md text-headline-md text-on-surface">Owner Dashboard Panel</h2>
                  <p className="text-body-md text-on-surface-variant">Update, monitor, and scale sports field operations.</p>
                </div>
              </div>

              <OwnerDashboard
                ownerId={currentUser.id}
                turfs={turfs}
                bookings={bookings}
                users={registeredUsers}
                onAddBooking={newBooking => {
                  setDoc(doc(db, 'bookings', newBooking.id), cleanDoc(newBooking))
                    .then(() => {
                      setBookings(prev => [newBooking, ...prev]);
                      
                      // Notify the customer if registered
                      if (newBooking.userId && newBooking.userId !== 'guest') {
                        const newNotif = {
                          id: `notif-${Date.now()}`,
                          userId: newBooking.userId,
                          title: 'Offline Booking Registered',
                          message: `An offline booking has been registered for you at ${newBooking.turfName} on ${newBooking.date} at ${newBooking.timeSlot}.`,
                          date: new Date().toISOString().split('T')[0],
                          isRead: false,
                          type: 'booking' as const
                        };
                        setDoc(doc(db, 'notifications', newNotif.id), cleanDoc(newNotif))
                          .then(() => {
                            setNotifications(prev => [newNotif, ...prev]);
                          })
                          .catch(err => console.error('Error saving notification in Firestore:', err));
                      }
                    })
                    .catch(err => console.error('Error saving offline booking in Firestore:', err));
                }}
                onAddTurf={newTurf => {
                  setDoc(doc(db, 'turfs', newTurf.id), cleanDoc(newTurf))
                    .then(() => {
                      setTurfs(prev => [...prev, newTurf]);
                      
                      // Alert Admin
                      const newNotif: Notification = {
                        id: `notif-${Date.now()}`,
                        userId: 'admin-1',
                        title: 'New Turf Submitted',
                        message: `Owner ${currentUser.name} has submitted '${newTurf.name}' for listing approval.`,
                        date: new Date().toISOString().split('T')[0],
                        isRead: false,
                        type: 'approval'
                      };
                      setNotifications(prev => [newNotif, ...prev]);
                      alert('Your turf pitch listing has been created and submitted to platform admins for approval! Check listings below.');
                    })
                    .catch(err => {
                      console.error('Error saving turf to Firestore:', err);
                      alert('Failed to save turf listing to database.');
                    });
                }}
                onUpdateTurf={updated => {
                  setDoc(doc(db, 'turfs', updated.id), cleanDoc(updated))
                    .then(() => {
                      setTurfs(prev => prev.map(t => (t.id === updated.id ? updated : t)));
                      alert('Listing updated successfully!');
                    })
                    .catch(err => console.error('Error updating turf in Firestore:', err));
                }}
                onDeleteTurf={turfId => {
                  deleteDoc(doc(db, 'turfs', turfId))
                    .then(() => {
                      setTurfs(prev => prev.filter(t => t.id !== turfId));
                      alert('Listing deleted successfully.');
                    })
                    .catch(err => console.error('Error deleting turf from Firestore:', err));
                }}
                onUpdateBookingStatus={(bookingId, status) => {
                  const targetBooking = bookings.find(b => b.id === bookingId);
                  if (targetBooking) {
                    const updatedBooking = { ...targetBooking, status };
                    setDoc(doc(db, 'bookings', bookingId), cleanDoc(updatedBooking))
                      .then(() => {
                        setBookings(prev =>
                          prev.map(b => (b.id === bookingId ? updatedBooking : b))
                        );
                        alert(`Booking ${bookingId} marked as ${status}!`);
                      })
                      .catch(err => console.error('Error updating booking status in Firestore:', err));
                  }
                }}
              />
            </div>
          )}

          {/* PLATFORM ADMIN VIEWPORT */}
          {currentUser.role === UserRole.ADMIN && (
            <div className="mt-4">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="font-headline-md text-headline-md text-on-surface">Admin Oversight Center</h2>
                  <p className="text-body-md text-on-surface-variant">Approve newly listed pitches, users and coupon campaigns.</p>
                </div>
                <button
                  onClick={() => handleRoleChange(UserRole.CUSTOMER)}
                  className="px-4 py-2 bg-primary-container/10 border border-primary/20 text-primary text-xs font-semibold rounded-full flex items-center gap-1 active:scale-95 transition-transform"
                >
                  <span className="material-symbols-outlined text-[16px]">sports_soccer</span> Switch to Player
                </button>
              </div>

              <AdminDashboard
                users={registeredUsers}
                turfs={turfs}
                bookings={bookings}
                coupons={coupons}
                onAddBooking={newBooking => {
                  setDoc(doc(db, 'bookings', newBooking.id), cleanDoc(newBooking))
                    .then(() => {
                      setBookings(prev => [newBooking, ...prev]);
                      
                      // Notify the customer if registered
                      if (newBooking.userId && newBooking.userId !== 'guest') {
                        const newNotif = {
                          id: `notif-${Date.now()}`,
                          userId: newBooking.userId,
                          title: 'Office Booking Registered',
                          message: `An offline booking has been secured for you at ${newBooking.turfName} on ${newBooking.date} at ${newBooking.timeSlot}.`,
                          date: new Date().toISOString().split('T')[0],
                          isRead: false,
                          type: 'booking' as const
                        };
                        setDoc(doc(db, 'notifications', newNotif.id), cleanDoc(newNotif))
                          .then(() => {
                            setNotifications(prev => [newNotif, ...prev]);
                          })
                          .catch(err => console.error('Error saving notification in Firestore:', err));
                      }
                    })
                    .catch(err => console.error('Error saving direct booking in Firestore:', err));
                }}
                onApproveTurf={turfId => {
                  const targetTurf = turfs.find(t => t.id === turfId);
                  if (targetTurf) {
                    const approvedTurf = { ...targetTurf, isApproved: true };
                    setDoc(doc(db, 'turfs', turfId), cleanDoc(approvedTurf))
                      .then(() => {
                        setTurfs(prev =>
                          prev.map(t => (t.id === turfId ? approvedTurf : t))
                        );
                        alert('Listing approved successfully! It is now searchable for all platform customers.');
                      })
                      .catch(err => console.error('Error approving turf in Firestore:', err));
                  }
                }}
                onApproveOwner={ownerId => {
                  const targetUser = registeredUsers.find(u => u.id === ownerId);
                  if (targetUser) {
                    const approvedOwner = { ...targetUser, isApproved: true };
                    setDoc(doc(db, 'users', ownerId), cleanDoc(approvedOwner))
                      .then(() => {
                        setRegisteredUsers(prev =>
                          prev.map(u => (u.id === ownerId ? approvedOwner : u))
                        );
                        alert('Owner register approved successfully!');
                      })
                      .catch(err => console.error('Error approving owner in Firestore:', err));
                  }
                }}
                onAddCoupon={newCoupon => {
                  setDoc(doc(db, 'coupons', newCoupon.code), cleanDoc(newCoupon))
                    .then(() => {
                      setCoupons(prev => [newCoupon, ...prev]);
                      alert(`New campaign coupon ${newCoupon.code} launched successfully!`);
                    })
                    .catch(err => console.error('Error saving coupon to Firestore:', err));
                }}
                onDeleteCoupon={code => {
                  deleteDoc(doc(db, 'coupons', code))
                    .then(() => {
                      setCoupons(prev => prev.filter(c => c.code !== code));
                      alert(`Coupon code ${code} deleted.`);
                    })
                    .catch(err => console.error('Error deleting coupon from Firestore:', err));
                }}
                onUpdateUserRole={(userId, active) => {
                  const targetUser = registeredUsers.find(u => u.id === userId);
                  if (targetUser) {
                    const updatedUser = { ...targetUser, isApproved: active };
                    setDoc(doc(db, 'users', userId), cleanDoc(updatedUser))
                      .then(() => {
                        setRegisteredUsers(prev =>
                          prev.map(u => (u.id === userId ? updatedUser : u))
                        );
                        alert('User details verified.');
                      })
                      .catch(err => console.error('Error updating user status in Firestore:', err));
                  }
                }}
                onDeleteUser={userId => {
                  deleteDoc(doc(db, 'users', userId))
                    .then(() => {
                      setRegisteredUsers(prev => prev.filter(u => u.id !== userId));
                      alert('User deleted successfully.');
                    })
                    .catch(err => console.error('Error deleting user from Firestore:', err));
                }}
              />
            </div>
          )}

          {/* FLOATING FAB CHAT TRIGGER AND BOTTOM TAB MENU FOR CUSTOMERS */}
          {currentUser.role === UserRole.CUSTOMER && (
            <>
              {/* Notifications / Live Chat Assistant floating panel */}
              <button
                onClick={() => setShowSupportChat(true)}
                className="fixed right-6 bottom-24 w-14 h-14 bg-primary text-white rounded-full shadow-lg flex items-center justify-center active:scale-90 transition-transform z-40"
              >
                <span className="material-symbols-outlined text-[28px] material-symbols-filled">support_agent</span>
              </button>

              {/* Bottom Sticky Navigation Panel */}
              <nav className="fixed bottom-0 left-0 w-full z-50 flex justify-around items-center pt-2 pb-6 px-4 bg-white shadow-[0_-4px_12px_rgba(0,0,0,0.05)] rounded-t-3xl max-w-7xl mx-auto border-t border-outline-variant/10 h-20">
                {/* Home */}
                <button
                  onClick={() => {
                    setFocusedSportId(undefined);
                    setActiveTab('home');
                  }}
                  className={`flex flex-col items-center justify-center transition-all p-2 rounded-full px-4 py-1 active:scale-90 ${
                    activeTab === 'home' ? 'text-primary bg-primary/10 font-bold' : 'text-on-secondary-fixed-variant'
                  }`}
                >
                  <span className="material-symbols-outlined">home</span>
                  <span className="font-label-md text-label-md">Home</span>
                </button>

                {/* Search */}
                <button
                  onClick={() => {
                    setFocusedSportId(undefined);
                    setActiveTab('search');
                  }}
                  className={`flex flex-col items-center justify-center transition-all p-2 rounded-full px-4 py-1 active:scale-90 ${
                    activeTab === 'search' ? 'text-primary bg-primary/10 font-bold' : 'text-on-secondary-fixed-variant'
                  }`}
                >
                  <span className="material-symbols-outlined">search</span>
                  <span className="font-label-md text-label-md">Search</span>
                </button>

                {/* Bookings */}
                <button
                  onClick={() => setActiveTab('bookings')}
                  className={`flex flex-col items-center justify-center transition-all p-2 rounded-full px-4 py-1 active:scale-90 ${
                    activeTab === 'bookings' ? 'text-primary bg-primary/10 font-bold' : 'text-on-secondary-fixed-variant'
                  }`}
                >
                  <span className="material-symbols-outlined">event_available</span>
                  <span className="font-label-md text-label-md">Bookings</span>
                </button>

                {/* Wishlist */}
                <button
                  onClick={() => setActiveTab('wishlist')}
                  className={`flex flex-col items-center justify-center transition-all p-2 rounded-full px-4 py-1 active:scale-90 ${
                    activeTab === 'wishlist' ? 'text-primary bg-primary/10 font-bold' : 'text-on-secondary-fixed-variant'
                  }`}
                >
                  <span className="material-symbols-outlined">favorite</span>
                  <span className="font-label-md text-label-md">Wishlist</span>
                </button>

                {/* Profile */}
                <button
                  onClick={() => setActiveTab('profile')}
                  className={`flex flex-col items-center justify-center transition-all p-2 rounded-full px-4 py-1 active:scale-90 ${
                    activeTab === 'profile' ? 'text-primary bg-primary/10 font-bold' : 'text-on-secondary-fixed-variant'
                  }`}
                >
                  <span className="material-symbols-outlined">person</span>
                  <span className="font-label-md text-label-md">Profile</span>
                </button>
              </nav>
            </>
          )}
        </div>
      )}

      {/* 5. TURF DETAILS OVERVIEW */}
      {currentScreen === 'details' && activeTurf && (
        <div className="max-w-7xl mx-auto w-full px-container-margin py-6">
          <TurfDetails
            turf={activeTurf}
            reviews={reviews}
            wishlist={wishlist}
            onToggleWishlist={handleToggleWishlist}
            onGoBack={() => setCurrentScreen('main')}
            onOpenBooking={id => {
              setSelectedTurfId(id);
              setCurrentScreen('booking');
            }}
          />
        </div>
      )}

      {/* 6. TIME-SLOT CALENDAR BOOKING */}
      {currentScreen === 'booking' && activeTurf && (
        <div className="max-w-3xl mx-auto w-full px-container-margin py-6">
          <CalendarBooking
            turf={activeTurf}
            coupons={coupons}
            userId={currentUser.id}
            userName={currentUser.name}
            userPhone={currentUser.phone}
            onConfirmBooking={handleConfirmBooking}
            onGoBack={() => setCurrentScreen('details')}
          />
        </div>
      )}

      {/* 7. BOOKING CONFIRMATION QR RECEIPT */}
      {currentScreen === 'confirmation' && latestBooking && (
        <div className="max-w-md mx-auto w-full px-container-margin py-12">
          <ConfirmationScreen
            booking={latestBooking}
            onGoToBookings={() => {
              setActiveTab('bookings');
              setCurrentScreen('main');
            }}
            onClose={() => setCurrentScreen('main')}
          />
        </div>
      )}

      {/* CUSTOMER QR TICKET VIEWER MODAL */}
      {viewingTicketBooking && (
        <div className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-slate-950 text-white rounded-[32px] p-6 max-w-sm w-full border border-slate-800 shadow-2xl relative overflow-hidden font-sans space-y-5">
            {/* Ambient gradients */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-32 h-32 bg-emerald-900/10 rounded-full blur-2xl pointer-events-none" />

            {/* Header / Dismiss */}
            <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-800 relative z-10">
              <div>
                <span className="text-[10px] bg-emerald-950 text-emerald-600 font-bold px-2.5 py-0.5 rounded-full tracking-widest uppercase">
                  PITCH VOUCHER
                </span>
                <h4 className="text-sm font-semibold text-slate-400 mt-1">Present at counter</h4>
              </div>
              <button 
                onClick={() => setViewingTicketBooking(null)}
                className="w-8 h-8 rounded-full bg-slate-900 border border-slate-800 flex items-center justify-center hover:bg-slate-800 active:scale-90 transition-all text-slate-400 hover:text-white"
              >
                <span className="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>

            {/* Arena Summary */}
            <div className="space-y-sm relative z-10">
              <h3 className="font-headline-sm text-headline-sm font-bold truncate text-white">{viewingTicketBooking.turfName}</h3>
              <p className="text-xs text-slate-400 flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-primary">schedule</span>
                {viewingTicketBooking.date} • {viewingTicketBooking.timeSlot} ({viewingTicketBooking.durationHours}h)
              </p>
            </div>

            {/* REAL QR Code Image */}
            <div className="relative z-10 flex flex-col items-center justify-center bg-white p-5 rounded-3xl border border-slate-800 max-w-[210px] mx-auto shadow-inner">
              <img 
                src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(viewingTicketBooking.qrCodeValue)}`}
                alt="Ticket QR Code" 
                className="w-40 h-40 object-contain rounded-md"
              />
              <span className="text-[9px] text-slate-500 font-mono tracking-wider mt-2.5 break-all select-all">
                {viewingTicketBooking.qrCodeValue}
              </span>
            </div>

            {/* Metadata breakdown */}
            <div className="grid grid-cols-2 gap-4 text-xs relative z-10 bg-slate-900/60 p-3.5 rounded-2xl border border-slate-800/40">
              <div>
                <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Booking ID</span>
                <span className="font-mono text-slate-300 block truncate">{viewingTicketBooking.id}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block uppercase tracking-wider">Status</span>
                <span className={`font-bold block ${
                  viewingTicketBooking.status === 'entered' ? 'text-emerald-600' : 'text-primary'
                }`}>
                  {viewingTicketBooking.status === 'entered' ? '✅ Entered Pitch' : '⏳ Ready to Scan'}
                </span>
              </div>
            </div>

            {/* Instructions */}
            <p className="text-[11px] text-slate-400 text-center leading-relaxed px-2 relative z-10">
              Let the field manager scan this voucher on arrival to record your entrance and unlock your court.
            </p>
          </div>
        </div>
      )}

      {/* FLOATING SMART SUPPORT CHAT OVERLAY */}
      {showSupportChat && (
        <div className="fixed inset-0 z-[120] bg-black/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-4">
          <div className="w-full max-w-md">
            <ChatSupport onClose={() => setShowSupportChat(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
