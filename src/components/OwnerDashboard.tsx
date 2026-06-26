/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { Turf, Booking, User, UserRole, Notification } from '../types';
import { AMENITIES, SPORTS } from '../data';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';

interface OwnerDashboardProps {
  ownerId: string;
  turfs: Turf[];
  bookings: Booking[];
  users?: User[];
  onAddTurf: (turf: Turf) => void;
  onUpdateTurf: (turf: Turf) => void;
  onDeleteTurf: (turfId: string) => void;
  onUpdateBookingStatus: (bookingId: string, status: 'upcoming' | 'completed' | 'cancelled' | 'entered') => void;
  onAddBooking?: (booking: Booking) => void;
}

export default function OwnerDashboard({
  ownerId,
  turfs,
  bookings,
  users = [],
  onAddTurf,
  onUpdateTurf,
  onDeleteTurf,
  onUpdateBookingStatus,
  onAddBooking
}: OwnerDashboardProps) {
  const [activeSubTab, setActiveSubTab] = useState<'analytics' | 'listings' | 'calendar' | 'bookings' | 'offline-booking' | 'qr-scanner'>('analytics');

  // Filter owner data
  const ownerTurfs = useMemo(() => turfs.filter(t => t.ownerId === ownerId), [turfs, ownerId]);
  const ownerTurfIds = useMemo(() => ownerTurfs.map(t => t.id), [ownerTurfs]);
  const ownerBookings = useMemo(() => bookings.filter(b => ownerTurfIds.includes(b.turfId)), [bookings, ownerTurfIds]);

  // Offline / Walk-In Booking Form States
  const [selectedTurfId, setSelectedTurfId] = useState('');
  const [isGuest, setIsGuest] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingSlot, setBookingSlot] = useState('09:00 AM');
  const [bookingDuration, setBookingDuration] = useState(1);
  const [customPrice, setCustomPrice] = useState<number | ''>('');
  const [ownerToast, setOwnerToast] = useState<string | null>(null);

  // Interactive Scheduling Calendar States
  const [calendarMonth, setCalendarMonth] = useState(new Date().getMonth());
  const [calendarYear, setCalendarYear] = useState(new Date().getFullYear());
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(new Date().toISOString().split('T')[0]);

  // Sync selectedTurfId on load with first available owner turf
  React.useEffect(() => {
    if (ownerTurfs.length > 0 && !selectedTurfId) {
      setSelectedTurfId(ownerTurfs[0].id);
    }
  }, [ownerTurfs, selectedTurfId]);

  // Sync selectedUserId on load
  React.useEffect(() => {
    if (users.length > 0 && !selectedUserId) {
      const firstCustomer = users.find(u => u.role === 'customer');
      if (firstCustomer) {
        setSelectedUserId(firstCustomer.id);
      } else {
        setSelectedUserId(users[0].id);
      }
    }
  }, [users, selectedUserId]);

  const selectedTurfObj = useMemo(() => {
    return ownerTurfs.find(t => t.id === selectedTurfId);
  }, [ownerTurfs, selectedTurfId]);

  const selectedUserObj = useMemo(() => {
    return users.find(u => u.id === selectedUserId);
  }, [users, selectedUserId]);

  const calculatedPrice = useMemo(() => {
    if (!selectedTurfObj) return 0;
    return selectedTurfObj.pricePerHour * bookingDuration;
  }, [selectedTurfObj, bookingDuration]);

  // Sync customPrice with calculatedPrice when calculatedPrice changes
  React.useEffect(() => {
    setCustomPrice(calculatedPrice);
  }, [calculatedPrice]);

  // Check if slot is already occupied for the selected turf on this date/time
  const isSlotConflict = useMemo(() => {
    if (!selectedTurfId) return false;
    return bookings.some(
      b =>
        b.turfId === selectedTurfId &&
        b.date === bookingDate &&
        b.timeSlot === bookingSlot &&
        b.status !== 'cancelled'
    );
  }, [bookings, selectedTurfId, bookingDate, bookingSlot]);

  const handleSubmitOfflineBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTurfId) {
      alert('Please select one of your turf pitches first.');
      return;
    }

    const selectedTurf = ownerTurfs.find(t => t.id === selectedTurfId);
    if (!selectedTurf) return;

    let finalUserName = '';
    let finalUserPhone = '';
    let finalUserId = '';

    if (isGuest) {
      if (!guestName.trim()) {
        alert('Please enter a customer name.');
        return;
      }
      finalUserName = guestName.trim();
      finalUserPhone = guestPhone.trim() || 'Offline Customer';
      finalUserId = 'guest';
    } else {
      const selectedUser = users.find(u => u.id === selectedUserId);
      if (!selectedUser) {
        alert('Please select a registered customer.');
        return;
      }
      finalUserName = selectedUser.name;
      finalUserPhone = selectedUser.phone || 'Offline Customer';
      finalUserId = selectedUser.id;
    }

    const price = typeof customPrice === 'number' ? customPrice : calculatedPrice;

    const newBooking: Booking = {
      id: `bk-owner-${Date.now()}`,
      turfId: selectedTurfId,
      turfName: selectedTurf.name,
      turfImage: selectedTurf.images[0] || 'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?q=80&w=600',
      userId: finalUserId,
      userName: finalUserName,
      userPhone: finalUserPhone,
      date: bookingDate,
      timeSlot: bookingSlot,
      durationHours: bookingDuration,
      totalPrice: price,
      discountApplied: 0,
      qrCodeValue: `OFFLINE-${Date.now()}`,
      status: 'upcoming',
      bookedAt: new Date().toISOString()
    };

    if (onAddBooking) {
      onAddBooking(newBooking);
    }
    
    setOwnerToast(`Offline booking for ${finalUserName} registered successfully!`);
    setGuestName('');
    setGuestPhone('');
    setIsGuest(true);
    setActiveSubTab('bookings');

    setTimeout(() => {
      setOwnerToast(null);
    }, 4000);
  };

  // QR Verification & Scanner states
  const [scannedCode, setScannedCode] = useState('');
  const [scannedBooking, setScannedBooking] = useState<Booking | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [scanSuccess, setScanSuccess] = useState<string | null>(null);
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [laserPulse, setLaserPulse] = useState(false);

  // Trigger laser scan line animation loop when scanner is active
  React.useEffect(() => {
    let interval: any;
    if (isScannerActive) {
      interval = setInterval(() => {
        setLaserPulse(prev => !prev);
      }, 1500);
    }
    return () => clearInterval(interval);
  }, [isScannerActive]);

  const handleVerifyCode = (code: string) => {
    if (!code.trim()) return;
    const trimmed = code.trim();
    // Search in bookings
    const found = bookings.find(b => b.id.toLowerCase() === trimmed.toLowerCase() || b.qrCodeValue === trimmed);
    if (found) {
      setScannedBooking(found);
      setScanError(null);
      setScanSuccess(null);
    } else {
      setScannedBooking(null);
      setScanError(`No registration found matching ID or QR code "${trimmed}".`);
      setScanSuccess(null);
    }
  };

  const handleApproveEntry = (bookingId: string) => {
    onUpdateBookingStatus(bookingId, 'entered');
    setScanSuccess(`Checked-In Successfully! Access granted to ${scannedBooking?.userName || 'Customer'}.`);
    if (scannedBooking) {
      setScannedBooking({ ...scannedBooking, status: 'entered' });
    }
    setOwnerToast(`Check-In Completed: Customer entered turf!`);
    setTimeout(() => {
      setOwnerToast(null);
    }, 4000);
  };

  // Form states for Add/Edit Turf
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingTurf, setEditingTurf] = useState<Turf | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formPrice, setFormPrice] = useState(1000);
  const [formDescription, setFormDescription] = useState('');
  const [formSize, setFormSize] = useState('7v7 Football');
  const [formIsIndoor, setFormIsIndoor] = useState(false);
  const [formSports, setFormSports] = useState<string[]>(['football']);
  const [formAmenities, setFormAmenities] = useState<string[]>(['parking', 'washroom']);
  const [formImage, setFormImage] = useState('https://lh3.googleusercontent.com/aida-public/AB6AXuCDAAukRSRRWJyrf92kOGwvbuylE-HWS8FRImXW3sXnh2Ah_6ZKOWuwGjLfDeWq6TBe3OyhhVB5FTB-7IZt86sUvdSztIGTmdX4mT9G5ZVxSsrM19ZYMHPk02omRqkG1KUjiwT0vbwXjXDO_ScwuWsR_a9LeMnY-dEWSO9yUyAN8ghBpciybBhaCzzSxPMgmzZFsGLu5ZqKhubd29LJeQ-ZDjgZCdaXHFqWcxOeZPEqJEWAmdJQ0E25zOIm81sn_5mti8L9yKWAdhU');

  // Open Form for Adding
  const handleOpenAdd = () => {
    setEditingTurf(null);
    setFormName('');
    setFormLocation('Jubilee Hills, Hyderabad');
    setFormPrice(1200);
    setFormDescription('State of the art synthetic pitch equipped with modern locker rooms, high boundary fencing, and ultra bright floodlights.');
    setFormSize('7v7 Football');
    setFormIsIndoor(false);
    setFormSports(['football']);
    setFormAmenities(['parking', 'washroom', 'floodlights']);
    setShowAddForm(true);
  };

  // Open Form for Editing
  const handleOpenEdit = (turf: Turf) => {
    setEditingTurf(turf);
    setFormName(turf.name);
    setFormLocation(turf.location);
    setFormPrice(turf.pricePerHour);
    setFormDescription(turf.description);
    setFormSize(turf.size || '7v7 Football');
    setFormIsIndoor(turf.isIndoor);
    setFormSports(turf.sports);
    setFormAmenities(turf.amenities);
    setFormImage(turf.images[0]);
    setShowAddForm(true);
  };

  const handleSaveTurf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) return;

    if (editingTurf) {
      // Update
      const updated: Turf = {
        ...editingTurf,
        name: formName,
        location: formLocation,
        pricePerHour: Number(formPrice),
        description: formDescription,
        size: formSize,
        isIndoor: formIsIndoor,
        sports: formSports,
        amenities: formAmenities,
        images: [formImage, ...editingTurf.images.slice(1)]
      };
      onUpdateTurf(updated);
    } else {
      // Create New
      const newTurf: Turf = {
        id: `turf-new-${Date.now()}`,
        name: formName,
        location: formLocation,
        city: 'Hyderabad',
        area: 'Jubilee Hills',
        rating: 4.8,
        reviewsCount: 1,
        pricePerHour: Number(formPrice),
        sports: formSports,
        amenities: formAmenities,
        images: [formImage],
        description: formDescription,
        rules: [
          'Wear clean athletic sports shoes only.',
          'Report strictly on time.',
          'Cancellation allowed 6 hours prior.'
        ],
        size: formSize,
        isIndoor: formIsIndoor,
        hasParking: formAmenities.includes('parking'),
        hasWashroom: formAmenities.includes('washroom'),
        hasCafeteria: formAmenities.includes('cafe'),
        hasDrinkingWater: true,
        hasFloodlights: formAmenities.includes('floodlights'),
        hasChangingRoom: formAmenities.includes('changing_room'),
        hasAC: formIsIndoor,
        isApproved: false, // Needs Admin approval first! Cool detail
        ownerId: ownerId
      };
      onAddTurf(newTurf);
    }

    setShowAddForm(false);
  };

  const toggleSport = (id: string) => {
    setFormSports(prev => {
      const next = prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id];
      if (next.length === 1) {
        if (next[0] === 'cricket') {
          setFormSize('Box Cricket Arena');
        } else if (next[0] === 'football') {
          setFormSize('7v7 Football');
        } else if (next[0] === 'tennis') {
          setFormSize('Tennis Court');
        } else if (next[0] === 'badminton') {
          setFormSize('Badminton Court');
        } else if (next[0] === 'basketball') {
          setFormSize('Basketball Court');
        } else if (next[0] === 'volleyball') {
          setFormSize('Volleyball Court');
        }
      }
      return next;
    });
  };

  const toggleAmenity = (id: string) => {
    setFormAmenities(prev =>
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  // Analytics helper calculations
  const stats = useMemo(() => {
    let revenue = 0;
    let completedCount = 0;
    let upcomingCount = 0;

    ownerBookings.forEach(bk => {
      if (bk.status !== 'cancelled') {
        revenue += bk.totalPrice;
        if (bk.status === 'completed') completedCount++;
        if (bk.status === 'upcoming') upcomingCount++;
      }
    });

    return {
      totalRevenue: revenue,
      completedCount,
      upcomingCount,
      totalBookings: ownerBookings.length
    };
  }, [ownerBookings]);

  // Dynamic performance chart data based on actual bookings, with last 7 days as baseline
  const chartData = useMemo(() => {
    const datesMap: { [key: string]: { date: string, revenue: number, bookings: number } } = {};
    
    // Create baseline for last 7 days
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const key = `${yyyy}-${mm}-${dd}`;
      datesMap[key] = { date: key, revenue: 0, bookings: 0 };
    }

    // Populate actual booking data
    ownerBookings.forEach(bk => {
      if (bk.status !== 'cancelled') {
        const key = bk.date;
        if (!datesMap[key]) {
          datesMap[key] = { date: key, revenue: 0, bookings: 0 };
        }
        datesMap[key].revenue += bk.totalPrice;
        datesMap[key].bookings += 1;
      }
    });

    // Convert to sorted array
    return Object.values(datesMap)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(item => {
        const [year, month, day] = item.date.split('-');
        let formattedLabel = item.date;
        if (year && month && day) {
          const d = new Date(Number(year), Number(month) - 1, Number(day));
          formattedLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        }
        return {
          ...item,
          displayDate: formattedLabel
        };
      });
  }, [ownerBookings]);

  return (
    <div className="space-y-lg pb-12">
      {/* Toast notification */}
      {ownerToast && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-5 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 z-50 animate-bounce">
          <span className="material-symbols-outlined text-primary text-[20px]">check_circle</span>
          <span className="text-xs font-semibold">{ownerToast}</span>
        </div>
      )}

      {/* Tab Selector subnav */}
      <div className="flex flex-wrap sm:flex-nowrap bg-white/40 border border-outline-variant/10 rounded-2xl p-1.5 gap-1 shadow-sm max-w-2xl mx-auto">
        <button
          onClick={() => setActiveSubTab('analytics')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'analytics' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveSubTab('listings')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'listings' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          My Turfs
        </button>
        <button
          onClick={() => setActiveSubTab('bookings')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'bookings' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Bookings
        </button>
        <button
          onClick={() => setActiveSubTab('calendar')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'calendar' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Schedule
        </button>
        <button
          onClick={() => setActiveSubTab('offline-booking')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'offline-booking' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Offline Booking
        </button>
        <button
          onClick={() => setActiveSubTab('qr-scanner')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeSubTab === 'qr-scanner' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Scan QR & Entry
        </button>
      </div>

      {/* OVERVIEW TAB */}
      {activeSubTab === 'analytics' && (
        <div className="space-y-lg">
          {/* Info cards bento grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Total Revenue</span>
              <p className="text-2xl font-bold text-primary mt-2">₹{stats.totalRevenue.toLocaleString()}</p>
              <span className="text-[10px] text-primary/70 font-semibold mt-1">▲ 12.5% this week</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Total Slots Booked</span>
              <p className="text-2xl font-bold text-on-surface mt-2">{stats.totalBookings}</p>
              <span className="text-[10px] text-on-surface-variant/50 mt-1">Across {ownerTurfs.length} pitches</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Upcoming Games</span>
              <p className="text-2xl font-bold text-primary mt-2">{stats.upcomingCount}</p>
              <span className="text-[10px] text-primary/60 font-medium mt-1">Confirmed slots</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Completed</span>
              <p className="text-2xl font-bold text-on-surface mt-2">{stats.completedCount}</p>
              <span className="text-[10px] text-on-surface-variant/50 mt-1">Successful hours</span>
            </div>
          </div>

          {/* Graphical Analytics box using Recharts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
            {/* Total Revenue Area Chart */}
            <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md flex flex-col">
              <div className="flex justify-between items-center pb-2">
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Total Revenue Performance</h3>
                  <p className="text-xs text-on-surface-variant">Daily earnings visualized chronologically</p>
                </div>
                <span className="text-xs font-bold text-primary bg-primary-container/30 border border-primary/10 px-2.5 py-1 rounded-full">
                  ₹{stats.totalRevenue.toLocaleString()} Total
                </span>
              </div>
              <div className="h-64 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#16a34a" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#16a34a" stopOpacity={0.0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="displayDate" 
                      tickLine={false} 
                      axisLine={false}
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
                    />
                    <YAxis 
                      tickLine={false} 
                      axisLine={false}
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
                      tickFormatter={(value) => `₹${value}`}
                    />
                    <Tooltip 
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white p-3 border border-outline-variant/20 rounded-2xl shadow-lg">
                              <p className="text-xs font-bold text-on-surface-variant">{label}</p>
                              <p className="text-sm font-extrabold text-primary mt-1">
                                ₹{payload[0].value.toLocaleString()}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="revenue" 
                      stroke="#16a34a" 
                      strokeWidth={2.5}
                      fillOpacity={1} 
                      fill="url(#colorRevenue)" 
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Total Bookings Bar Chart */}
            <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md flex flex-col">
              <div className="flex justify-between items-center pb-2">
                <div>
                  <h3 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Total Bookings Volume</h3>
                  <p className="text-xs text-on-surface-variant">Daily reservations tracked over time</p>
                </div>
                <span className="text-xs font-bold text-[#3b82f6] bg-[#3b82f6]/10 px-2.5 py-1 rounded-full">
                  {stats.totalBookings} Slots Total
                </span>
              </div>
              <div className="h-64 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="displayDate" 
                      tickLine={false} 
                      axisLine={false}
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
                    />
                    <YAxis 
                      tickLine={false} 
                      axisLine={false}
                      allowDecimals={false}
                      tick={{ fill: '#475569', fontSize: 11, fontWeight: 500 }}
                    />
                    <Tooltip 
                      content={({ active, payload, label }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-white p-3 border border-outline-variant/20 rounded-2xl shadow-lg">
                              <p className="text-xs font-bold text-on-surface-variant">{label}</p>
                              <p className="text-sm font-extrabold text-[#3b82f6] mt-1">
                                {payload[0].value} {payload[0].value === 1 ? 'Booking' : 'Bookings'}
                              </p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar 
                      dataKey="bookings" 
                      fill="#3b82f6" 
                      radius={[6, 6, 0, 0]}
                      maxBarSize={30}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Registered customers snapshot list */}
          <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Recent Customer Reservations</h3>
            {ownerBookings.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-4">No reservations yet.</p>
            ) : (
              <div className="space-y-4">
                {ownerBookings.slice(0, 3).map(bk => (
                  <div key={bk.id} className="flex justify-between items-center py-2 border-b border-outline-variant/10 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold text-sm">
                        {bk.userName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block">{bk.userName}</span>
                        <span className="text-xs text-on-surface-variant">Phone: {bk.userPhone}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-label-md text-label-md text-primary font-bold">₹{bk.totalPrice}</span>
                      <p className="text-[10px] text-on-surface-variant mt-0.5">{bk.date} • {bk.timeSlot}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* LISTINGS TAB */}
      {activeSubTab === 'listings' && (
        <div className="space-y-lg">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface">My Turf Listings</h3>
              <p className="text-body-md text-on-surface-variant">Manage and approve details of your sport arenas.</p>
            </div>
            <button
              onClick={handleOpenAdd}
              className="px-5 py-2.5 bg-primary hover:bg-primary-container text-white rounded-full font-label-lg text-label-lg flex items-center gap-1.5 shadow-sm active:scale-95 transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">add</span> Add Turf
            </button>
          </div>

          {/* Form Overlay Modal */}
          {showAddForm && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto border border-outline-variant/20">
                <div className="sticky top-0 bg-surface px-6 py-4 border-b border-outline-variant/15 flex justify-between items-center z-10">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">
                    {editingTurf ? 'Edit Turf Details' : 'Add New Turf Pitch'}
                  </h3>
                  <button onClick={() => setShowAddForm(false)} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>

                <form onSubmit={handleSaveTurf} className="p-6 space-y-md">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Turf Name</label>
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={e => setFormName(e.target.value)}
                      placeholder="e.g. Kickoff Arena Red"
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Price Per Hour (₹)</label>
                      <input
                        type="number"
                        required
                        value={formPrice}
                        onChange={e => setFormPrice(Number(e.target.value))}
                        placeholder="e.g. 1200"
                        className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Turf Pitch Size</label>
                      <select
                        value={formSize}
                        onChange={e => setFormSize(e.target.value)}
                        className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                      >
                        <option value="5v5 Football">5v5 Football</option>
                        <option value="7v7 Football">7v7 Football</option>
                        <option value="9v9 Football">9v9 Football</option>
                        <option value="11v11 Football">11v11 Football</option>
                        <option value="Box Cricket Arena">Box Cricket Arena</option>
                        <option value="Standard Cricket Pitch">Standard Cricket Pitch</option>
                        <option value="Practice Nets">Practice Nets</option>
                        <option value="Tennis Court">Tennis Court</option>
                        <option value="Badminton Court">Badminton Court</option>
                        <option value="Basketball Court">Basketball Court</option>
                        <option value="Volleyball Court">Volleyball Court</option>
                        <option value="Single's Net">Single's Net</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Full Location Address</label>
                    <input
                      type="text"
                      required
                      value={formLocation}
                      onChange={e => setFormLocation(e.target.value)}
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Turf Description</label>
                    <textarea
                      value={formDescription}
                      onChange={e => setFormDescription(e.target.value)}
                      rows={3}
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>

                  {/* Sport Picker */}
                  <div className="space-y-sm">
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Select Supported Sports</label>
                    <div className="flex flex-wrap gap-2">
                      {SPORTS.map(sport => (
                        <button
                          type="button"
                          key={sport.id}
                          onClick={() => toggleSport(sport.id)}
                          className={`px-3 py-1.5 rounded-full border text-xs font-medium flex items-center gap-1 ${
                            formSports.includes(sport.id)
                              ? 'bg-primary text-white border-primary'
                              : 'bg-white text-on-surface-variant border-outline-variant/30 hover:bg-surface-container'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">{sport.icon}</span>
                          {sport.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Amenities Picker */}
                  <div className="space-y-sm">
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Check Pitch Amenities</label>
                    <div className="grid grid-cols-3 gap-2">
                      {AMENITIES.map(am => (
                        <button
                          type="button"
                          key={am.id}
                          onClick={() => toggleAmenity(am.id)}
                          className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1 ${
                            formAmenities.includes(am.id)
                              ? 'bg-primary/5 text-primary border-primary font-bold'
                              : 'bg-white text-on-surface-variant border-outline-variant/30 hover:bg-surface-container'
                          }`}
                        >
                          <span className="material-symbols-outlined text-sm">{am.icon}</span>
                          {am.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Indoor AC */}
                  <label className="flex items-center gap-2 cursor-pointer py-1">
                    <input
                      type="checkbox"
                      checked={formIsIndoor}
                      onChange={e => setFormIsIndoor(e.target.checked)}
                      className="rounded text-primary focus:ring-primary h-5 w-5"
                    />
                    <span className="text-body-md text-on-surface-variant font-medium">Indoor Air-Conditioned Venue</span>
                  </label>

                  {/* Image input placeholder */}
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Featured Turf Photo URL</label>
                    <input
                      type="text"
                      value={formImage}
                      onChange={e => setFormImage(e.target.value)}
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary focus:ring-1 focus:ring-primary outline-none"
                    />
                  </div>

                  <div className="pt-4 flex gap-4 border-t border-outline-variant/10">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="flex-1 py-3 bg-surface-container hover:bg-surface-container-high rounded-xl font-label-lg text-label-lg"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-primary hover:bg-primary-container text-white rounded-xl font-label-lg text-label-lg font-bold"
                    >
                      Save Turf
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* List of current listings */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-lg">
            {ownerTurfs.map(turf => (
              <div
                key={turf.id}
                className="bg-white rounded-3xl overflow-hidden border border-outline-variant/10 shadow-sm flex flex-col justify-between"
              >
                <div className="h-44 w-full relative">
                  <img src={turf.images[0]} alt={turf.name} className="w-full h-full object-cover" />
                  <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-sm px-2.5 py-1 rounded-xl shadow-sm text-xs text-primary font-bold flex items-center gap-1">
                    {turf.isApproved ? (
                      <>
                        <span className="w-2 h-2 rounded-full bg-primary animate-pulse" /> Approved
                      </>
                    ) : (
                      <>
                        <span className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse" /> Pending Approval
                      </>
                    )}
                  </div>
                </div>
                <div className="p-5 space-y-4">
                  <div>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface">{turf.name}</h4>
                    <p className="text-body-md text-on-surface-variant mt-1">{turf.location}</p>
                    <div className="flex items-center gap-1 text-primary font-bold text-label-lg mt-2">
                      <span>₹{turf.pricePerHour}/hr</span> • <span className="capitalize">{turf.size || (turf.sports && turf.sports.includes('cricket') ? 'Box Cricket Arena' : '7v7 Football')}</span>
                    </div>
                  </div>

                  <div className="flex gap-3 pt-3 border-t border-outline-variant/10">
                    <button
                      onClick={() => handleOpenEdit(turf)}
                      className="flex-1 py-2 bg-primary/5 hover:bg-primary/10 text-primary border border-primary/10 rounded-xl font-label-lg text-label-lg text-center active:scale-95 transition-transform"
                    >
                      Edit Pitch
                    </button>
                    <button
                      onClick={() => {
                        if (confirm('Are you sure you want to delete this listing?')) {
                          onDeleteTurf(turf.id);
                        }
                      }}
                      className="py-2 px-3 hover:bg-red-50 text-red-500 border border-red-200 rounded-xl active:scale-95 transition-transform"
                      title="Delete pitch"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BOOKINGS TAB */}
      {activeSubTab === 'bookings' && (
        <div className="space-y-md">
          <div className="mb-4">
            <h3 className="font-headline-md text-headline-md text-on-surface">Manage Pitch Bookings</h3>
            <p className="text-body-md text-on-surface-variant">View customer schedules and cancel/complete reservations.</p>
          </div>

          {ownerBookings.length === 0 ? (
            <div className="bg-white/50 border border-dashed border-outline-variant/30 rounded-3xl p-8 text-center text-on-surface-variant">
              No bookings has been recorded yet.
            </div>
          ) : (
            <div className="space-y-4">
              {ownerBookings.map(bk => (
                <div key={bk.id} className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-md">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-headline-sm text-headline-sm text-on-surface truncate">{bk.turfName}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${
                        bk.status === 'upcoming'
                          ? 'bg-primary/10 text-primary'
                          : bk.status === 'completed'
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-red-50 text-red-500'
                      }`}>
                        {bk.status}
                      </span>
                    </div>
                    <p className="text-body-md text-on-surface-variant">
                      Customer: <strong className="text-on-surface">{bk.userName}</strong> • {bk.userPhone}
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Date: <span className="font-semibold">{bk.date}</span> • Time: <span className="font-semibold">{bk.timeSlot}</span> ({bk.durationHours}h)
                    </p>
                  </div>
                  <div className="text-left sm:text-right space-y-2 w-full sm:w-auto flex flex-col items-stretch sm:items-end">
                    <div>
                      <span className="text-xs text-on-surface-variant block">Payout Amount</span>
                      <span className="text-headline-sm text-headline-sm text-primary font-bold">₹{bk.totalPrice}</span>
                    </div>

                    {bk.status === 'upcoming' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => onUpdateBookingStatus(bk.id, 'cancelled')}
                          className="px-4 py-1.5 border border-red-200 text-red-500 rounded-full text-xs hover:bg-red-50 font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => onUpdateBookingStatus(bk.id, 'completed')}
                          className="px-4 py-1.5 bg-primary text-white hover:bg-primary-container rounded-full text-xs font-semibold"
                        >
                          Complete
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SCHEDULE CALENDAR TAB */}
      {activeSubTab === 'calendar' && (() => {
        const MONTH_NAMES = [
          'January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December'
        ];

        // Days of week starting with Monday
        const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

        // Morning, Afternoon, Evening/Night slots list
        const morningSlots = ['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM'];
        const afternoonSlots = ['01:00 PM', '02:00 PM', '03:30 PM', '05:00 PM'];
        const eveningSlots = ['06:30 PM', '08:00 PM', '09:30 PM'];

        // Get total days in month
        const daysInMonth: (null | { dayNum: number; dateStr: string })[] = [];
        const firstDayOfMonth = new Date(calendarYear, calendarMonth, 1);
        
        // Adjust standard JS getDay() [0=Sun, 1=Mon, ..., 6=Sat] to [0=Mon, ..., 6=Sun]
        let startDayIndex = firstDayOfMonth.getDay();
        startDayIndex = startDayIndex === 0 ? 6 : startDayIndex - 1;

        // Pad previous month days
        for (let i = 0; i < startDayIndex; i++) {
          daysInMonth.push(null);
        }

        const totalDaysCount = new Date(calendarYear, calendarMonth + 1, 0).getDate();
        for (let d = 1; d <= totalDaysCount; d++) {
          const dStr = `${calendarYear}-${String(calendarMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          daysInMonth.push({
            dayNum: d,
            dateStr: dStr
          });
        }

        // Navigate month helper
        const handlePrevMonth = () => {
          if (calendarMonth === 0) {
            setCalendarMonth(11);
            setCalendarYear(prev => prev - 1);
          } else {
            setCalendarMonth(prev => prev - 1);
          }
        };

        const handleNextMonth = () => {
          if (calendarMonth === 11) {
            setCalendarMonth(0);
            setCalendarYear(prev => prev + 1);
          } else {
            setCalendarMonth(prev => prev + 1);
          }
        };

        // Date display formatter
        const formattedDateTitle = (() => {
          try {
            const parsed = new Date(selectedCalendarDate);
            if (isNaN(parsed.getTime())) return selectedCalendarDate;
            return parsed.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
          } catch {
            return selectedCalendarDate;
          }
        })();

        // Get booking for specific slot
        const getBookingForSlot = (slot: string) => {
          return ownerBookings.find(
            b => b.turfId === selectedTurfId && b.date === selectedCalendarDate && b.timeSlot === slot && b.status !== 'cancelled'
          );
        };

        // Render dynamic slot rows
        const renderSlotRow = (slot: string, booking: Booking | undefined) => {
          if (booking) {
            return (
              <div
                key={slot}
                className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3.5 bg-rose-50/40 border border-rose-100 rounded-2xl hover:bg-rose-50/70 transition-colors gap-3"
              >
                <div className="flex items-center gap-3">
                  {/* Time Indicator */}
                  <div className="px-3 py-1.5 bg-rose-100 text-rose-800 rounded-xl font-bold font-mono text-xs shadow-sm">
                    {slot}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-100 uppercase tracking-widest">
                      Booked • {booking.status.toUpperCase()}
                    </span>
                    <h6 className="text-xs font-bold text-on-surface mt-1">
                      {booking.userName}
                    </h6>
                    <p className="text-[10px] text-on-surface-variant font-medium">
                      Mobile: {booking.userPhone || 'Walk-In'} • Price: ₹{booking.totalPrice} ({booking.durationHours}h)
                    </p>
                  </div>
                </div>

                {/* Status-specific action buttons for ease of use */}
                <div className="flex gap-2 self-end sm:self-auto">
                  {booking.status === 'upcoming' && (
                    <>
                      <button
                        onClick={() => onUpdateBookingStatus(booking.id, 'entered')}
                        className="px-3 py-1.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-[10px] rounded-lg tracking-wide uppercase transition-all"
                      >
                        Check-In
                      </button>
                      <button
                        onClick={() => onUpdateBookingStatus(booking.id, 'cancelled')}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] rounded-lg tracking-wide uppercase transition-all"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {booking.status === 'entered' && (
                    <button
                      onClick={() => onUpdateBookingStatus(booking.id, 'completed')}
                      className="px-3 py-1.5 bg-blue-800 hover:bg-blue-700 text-white font-bold text-[10px] rounded-lg tracking-wide uppercase transition-all"
                    >
                      Complete Session
                    </button>
                  )}
                  {booking.status === 'completed' && (
                    <span className="text-[10px] text-slate-400 font-bold px-2 py-1 bg-slate-100 rounded-lg">
                      SESSION ENDED
                    </span>
                  )}
                </div>
              </div>
            );
          } else {
            return (
              <div
                key={slot}
                className="flex justify-between items-center p-3.5 bg-slate-50 border border-outline-variant/10 rounded-2xl hover:bg-slate-100 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="px-3 py-1.5 bg-emerald-950 text-emerald-300 rounded-xl font-bold font-mono text-xs shadow-sm">
                    {slot}
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-emerald-800 bg-emerald-950/10 px-2 py-0.5 rounded-full uppercase tracking-widest">
                      Empty / Available
                    </span>
                    <p className="text-[10px] text-on-surface-variant mt-1">
                      No reservation booked. Ready for placement.
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setBookingDate(selectedCalendarDate);
                    setBookingSlot(slot);
                    setActiveSubTab('offline-booking');
                  }}
                  className="px-3.5 py-1.5 bg-emerald-950 hover:bg-emerald-900 text-emerald-300 font-bold text-[10px] rounded-lg tracking-wide uppercase flex items-center gap-1 transition-all active:scale-95 border border-emerald-900/40"
                >
                  <span className="material-symbols-outlined text-xs">add</span>
                  Book
                </button>
              </div>
            );
          }
        };

        return (
          <div className="space-y-6 animate-fade-in">
            {/* Header / Stats Summary */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-headline-md text-headline-md text-on-surface font-bold">Interactive Pitch Calendar</h3>
                <p className="text-body-md text-on-surface-variant">Select any day on the calendar to see booked vs empty day & night slots, check-in players, or register direct desk reservations.</p>
              </div>

              {/* Turf Pitch Filter */}
              <div className="w-full sm:w-72 space-y-1">
                <label className="block text-xs font-semibold text-on-surface-variant ml-1">Select Turf Pitch to View</label>
                <select
                  value={selectedTurfId}
                  onChange={e => {
                    setSelectedTurfId(e.target.value);
                  }}
                  className="w-full px-4 py-2.5 bg-white border border-outline-variant rounded-xl text-xs sm:text-sm font-semibold focus:border-emerald-800 outline-none"
                >
                  {ownerTurfs.map(t => (
                    <option key={t.id} value={t.id}>{t.name} ({t.size})</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Overview Badges */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-emerald-950 text-emerald-300 p-4 rounded-2xl border border-emerald-900/40 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[18px]">calendar_today</span>
                  <span className="text-xs font-semibold tracking-wider uppercase">Active Date</span>
                </div>
                <p className="text-lg font-bold mt-1">{selectedCalendarDate}</p>
              </div>

              <div className="bg-slate-50 border border-outline-variant/40 p-4 rounded-2xl shadow-sm">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px] text-emerald-700">check_circle</span>
                  <span className="text-xs font-semibold tracking-wider uppercase">PITCH SELECTED</span>
                </div>
                <p className="text-lg font-bold text-on-surface truncate mt-1">
                  {selectedTurfObj ? selectedTurfObj.name : 'None'}
                </p>
              </div>

              <div className="bg-slate-50 border border-outline-variant/40 p-4 rounded-2xl shadow-sm">
                <div className="flex items-center gap-2 text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px] text-amber-600">book</span>
                  <span className="text-xs font-semibold tracking-wider uppercase">Total Day Bookings</span>
                </div>
                <p className="text-lg font-bold text-on-surface mt-1">
                  {ownerBookings.filter(b => b.turfId === selectedTurfId && b.date === selectedCalendarDate && b.status !== 'cancelled').length} Slots Booked
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Interactive Month Calendar */}
              <div className="lg:col-span-5 bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-sm space-y-4 h-fit">
                {/* Month Navigator Header */}
                <div className="flex items-center justify-between pb-2 border-b border-outline-variant/10">
                  <button
                    onClick={handlePrevMonth}
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-container hover:bg-surface-container-high active:scale-95 transition-all text-on-surface"
                  >
                    <span className="material-symbols-outlined text-sm">chevron_left</span>
                  </button>
                  <h4 className="font-headline-xs text-headline-xs text-on-surface font-bold">
                    {MONTH_NAMES[calendarMonth]} {calendarYear}
                  </h4>
                  <button
                    onClick={handleNextMonth}
                    className="w-9 h-9 flex items-center justify-center rounded-xl bg-surface-container hover:bg-surface-container-high active:scale-95 transition-all text-on-surface"
                  >
                    <span className="material-symbols-outlined text-sm">chevron_right</span>
                  </button>
                </div>

                {/* Weekday Labels */}
                <div className="grid grid-cols-7 gap-1 text-center font-semibold text-[10px] text-on-surface-variant uppercase tracking-wider">
                  {WEEKDAYS.map(day => (
                    <div key={day} className="py-1">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days Grid */}
                <div className="grid grid-cols-7 gap-1.5">
                  {daysInMonth.map((day, idx) => {
                    if (day === null) {
                      return <div key={`empty-${idx}`} className="aspect-square bg-slate-50/40 rounded-xl" />;
                    }

                    const isSelected = selectedCalendarDate === day.dateStr;
                    
                    // Check if it is today
                    const todayStr = new Date().toISOString().split('T')[0];
                    const isToday = day.dateStr === todayStr;

                    // Calculate bookings for this day to show dynamic status dots
                    const dayBookings = ownerBookings.filter(
                      b => b.turfId === selectedTurfId && b.date === day.dateStr && b.status !== 'cancelled'
                    );

                    return (
                      <button
                        key={day.dateStr}
                        onClick={() => setSelectedCalendarDate(day.dateStr)}
                        className={`aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all active:scale-95 ${
                          isSelected
                            ? 'bg-emerald-800 text-white font-bold shadow-md shadow-emerald-950/25'
                            : isToday
                            ? 'border-2 border-emerald-600 bg-emerald-50/30 text-emerald-900 font-semibold'
                            : 'hover:bg-slate-100 bg-slate-50 text-on-surface'
                        }`}
                      >
                        <span className="text-xs sm:text-sm">{day.dayNum}</span>
                        {dayBookings.length > 0 && (
                          <div className="absolute bottom-1.5 flex gap-0.5 justify-center">
                            {dayBookings.slice(0, 3).map((_, bIdx) => (
                              <span
                                key={bIdx}
                                className={`w-1 h-1 rounded-full ${
                                  isSelected ? 'bg-white' : 'bg-emerald-700'
                                }`}
                              />
                            ))}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-outline-variant/10 space-y-1.5 text-[11px] text-on-surface-variant">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-800 shrink-0" />
                    <span>Selected Date</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-600 shrink-0 bg-white" />
                    <span>Current Day (Today)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-700 shrink-0" />
                    <span>Indicates slots are booked on this day</span>
                  </div>
                </div>
              </div>

              {/* Right Column: Day & Night Slot Allocations */}
              <div className="lg:col-span-7 space-y-4">
                {/* Chosen Day Header */}
                <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[10px] font-bold tracking-widest text-emerald-800 bg-emerald-950/10 px-3 py-1 rounded-full uppercase">
                      SLOT ALLOCATIONS
                    </span>
                    <h4 className="font-headline-sm text-headline-sm text-on-surface font-extrabold mt-1.5">
                      {formattedDateTitle}
                    </h4>
                  </div>
                  <button
                    onClick={() => {
                      setBookingDate(selectedCalendarDate);
                      setActiveSubTab('offline-booking');
                    }}
                    className="self-start sm:self-auto px-4 py-2 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-1.5 transition-all active:scale-95"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                    Direct Booking
                  </button>
                </div>

                {/* Slots Breakdown */}
                <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-6">
                  {/* MORNING SLOTS */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-outline-variant/10">
                      <span className="material-symbols-outlined text-amber-500 text-[18px]">light_mode</span>
                      <h5 className="font-label-lg text-label-lg text-on-surface font-bold uppercase tracking-wider">Morning Slots</h5>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {morningSlots.map(slot => {
                        const b = getBookingForSlot(slot);
                        return renderSlotRow(slot, b);
                      })}
                    </div>
                  </div>

                  {/* AFTERNOON SLOTS */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-outline-variant/10">
                      <span className="material-symbols-outlined text-orange-500 text-[18px]">sunny</span>
                      <h5 className="font-label-lg text-label-lg text-on-surface font-bold uppercase tracking-wider">Afternoon Slots</h5>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {afternoonSlots.map(slot => {
                        const b = getBookingForSlot(slot);
                        return renderSlotRow(slot, b);
                      })}
                    </div>
                  </div>

                  {/* EVENING & NIGHT SLOTS */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 pb-1.5 border-b border-outline-variant/10">
                      <span className="material-symbols-outlined text-indigo-500 text-[18px]">dark_mode</span>
                      <h5 className="font-label-lg text-label-lg text-on-surface font-bold uppercase tracking-wider">Evening & Night Slots</h5>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5">
                      {eveningSlots.map(slot => {
                        const b = getBookingForSlot(slot);
                        return renderSlotRow(slot, b);
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* OFFLINE BOOKING TAB */}
      {activeSubTab === 'offline-booking' && (
        <div className="space-y-lg animate-fade-in">
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">Register Offline Turf Booking</h3>
            <p className="text-body-md text-on-surface-variant">
              Manually schedule and record cash, phone, or direct walk-in reservations received at your arena desk.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            {/* Form Section */}
            <form onSubmit={handleSubmitOfflineBooking} className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-outline-variant/10 shadow-sm space-y-6">
              
              {/* Select Turf */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider ml-1">Select Your Arena Pitch</label>
                <select
                  required
                  value={selectedTurfId}
                  onChange={e => setSelectedTurfId(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                >
                  <option value="" disabled>-- Select Pitch --</option>
                  {ownerTurfs.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.size}) — ₹{t.pricePerHour}/hr
                    </option>
                  ))}
                </select>
                {ownerTurfs.length === 0 && (
                  <p className="text-xs text-red-500 mt-1 font-medium">You do not have any registered pitch listings. Go to "My Turfs" and register one first!</p>
                )}
              </div>

              {/* Customer Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Customer Player Name *</label>
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={e => setGuestName(e.target.value)}
                    placeholder="e.g. Amit Kumar"
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Customer Mobile number</label>
                  <input
                    type="tel"
                    value={guestPhone}
                    onChange={e => setGuestPhone(e.target.value)}
                    placeholder="e.g. +91 99999 88888"
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Date & Slot selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Date of Play</label>
                  <input
                    type="date"
                    required
                    value={bookingDate}
                    onChange={e => setBookingDate(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Timing Slot</label>
                  <select
                    required
                    value={bookingSlot}
                    onChange={e => setBookingSlot(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  >
                    {['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '01:00 PM', '02:00 PM', '03:30 PM', '05:00 PM', '06:30 PM', '08:00 PM', '09:30 PM'].map(slot => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Duration and Amount Overrides */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Duration (Hours)</label>
                  <select
                    required
                    value={bookingDuration}
                    onChange={e => setBookingDuration(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  >
                    <option value={1}>1.0 Hour</option>
                    <option value={1.5}>1.5 Hours</option>
                    <option value={2}>2.0 Hours</option>
                    <option value={3}>3.0 Hours</option>
                    <option value={4}>4.0 Hours</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <div className="flex justify-between items-center ml-1">
                    <label className="block text-xs font-semibold text-on-surface-variant">Total Cost (₹) *</label>
                    <span className="text-[10px] text-primary font-semibold">Standard: ₹{calculatedPrice}</span>
                  </div>
                  <input
                    type="number"
                    required
                    value={customPrice}
                    onChange={e => setCustomPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 1200"
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md font-bold text-primary focus:border-primary outline-none"
                  />
                </div>
              </div>

              {/* Conflict Warnings */}
              {isSlotConflict && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-2.5 text-red-700 animate-pulse">
                  <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">warning</span>
                  <div>
                    <span className="text-xs font-bold block">Double-Booking Conflict Warning!</span>
                    <span className="text-xs">There is already another active reservation secured for this pitch, date, and time slot. Please verify with the customer before proceeding.</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-sm shadow-lg hover:bg-primary-container active:scale-98 transition-all flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined">payments</span>
                Confirm Offline Reservation
              </button>
            </form>

            {/* Ticket Preview Card */}
            <div className="lg:col-span-5 space-y-md">
              <div className="bg-slate-950 text-white rounded-3xl p-6 relative overflow-hidden border border-slate-800 shadow-2xl flex flex-col justify-between min-h-[380px] font-sans">
                {/* Visual glow details */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl" />
                <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-blue-500/15 rounded-full blur-xl" />

                {/* Header */}
                <div className="border-b border-dashed border-slate-800 pb-4 relative z-10 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] bg-emerald-950 text-emerald-600 font-bold px-2.5 py-0.5 rounded-full tracking-widest uppercase">
                      OFFLINE TICKET
                    </span>
                    <h4 className="text-sm font-semibold text-slate-400 mt-1">Direct Arena Placement</h4>
                  </div>
                  <span className="material-symbols-outlined text-emerald-800">sports_soccer</span>
                </div>

                {/* Body Details */}
                <div className="py-6 space-y-4 relative z-10">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Turf Ground</span>
                    <span className="text-md font-bold text-white block">
                      {selectedTurfObj ? selectedTurfObj.name : 'No Turf Selected'}
                    </span>
                    <span className="text-xs text-slate-400 block">
                      {selectedTurfObj ? selectedTurfObj.location : 'Please choose an arena above'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Date & Time</span>
                      <span className="text-xs font-semibold text-slate-200 block">
                        {bookingDate || 'Select Date'}
                      </span>
                      <span className="text-xs text-primary font-bold block">
                        {bookingSlot} ({bookingDuration}h)
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Customer Details</span>
                      <span className="text-xs font-semibold text-slate-200 block">
                        {isGuest ? 'Walk-In Guest' : 'Registered Member'}
                      </span>
                      <span className="text-xs text-slate-400 block truncate">
                        {isGuest ? (guestName || 'Amit Kumar') : (selectedUserObj ? selectedUserObj.name : 'No User Selected')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ticket base */}
                <div className="border-t border-dashed border-slate-800 pt-4 relative z-10 flex justify-between items-end">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Cash/Hand Collected</span>
                    <span className="text-2xl font-extrabold text-primary">
                      ₹{customPrice !== '' ? customPrice.toLocaleString() : calculatedPrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-mono text-slate-600 block">STATUS</span>
                    <span className="text-[10px] font-mono text-emerald-800 font-bold tracking-wider">SECURED</span>
                  </div>
                </div>
              </div>

              {/* Operator Guidelines */}
              <div className="bg-emerald-900/10 border border-emerald-900/20 p-5 rounded-3xl space-y-2">
                <h5 className="font-headline-xs text-headline-xs text-emerald-900 flex items-center gap-1.5 font-bold">
                  <span className="material-symbols-outlined text-[18px]">gavel</span>
                  Arena Desk Guidelines
                </h5>
                <ul className="text-xs text-on-surface-variant leading-relaxed list-disc list-inside space-y-1">
                  <li>Manually verify payment is received (Cash, UPI or Card) before recording.</li>
                  <li>Offline entries will appear instantly on the scheduling calendar to block the time-slot.</li>
                  <li>No payment processing fees will be levied by the platform on direct desk reservations.</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR SCAN & ENTRY CHECK-IN TAB */}
      {activeSubTab === 'qr-scanner' && (
        <div className="space-y-lg animate-fade-in">
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">QR Entry Desk Scanner</h3>
            <p className="text-body-md text-on-surface-variant">
              Confirm player attendance instantly on arrival by scanning their digital voucher QR codes or entering booking IDs manually.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            
            {/* Live Scanner & Manual Verify Column */}
            <div className="lg:col-span-7 space-y-lg">
              
              {/* Scanner Interface */}
              <div className="bg-white p-6 sm:p-8 rounded-3xl border border-outline-variant/10 shadow-sm space-y-6">
                
                {/* Visual Camera Scanner Feed */}
                <div className="relative w-full aspect-video sm:aspect-[21/9] bg-slate-900 rounded-2xl overflow-hidden flex flex-col items-center justify-center text-white border border-slate-800">
                  {isScannerActive ? (
                    <>
                      {/* Scanning visual indicators */}
                      <div className="absolute top-4 left-4 flex items-center gap-2 bg-red-600/90 text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest animate-pulse z-10">
                        <span className="w-2.5 h-2.5 bg-white rounded-full animate-ping shrink-0" />
                        LIVE CAMERA SCANDESK
                      </div>

                      {/* Moving laser scanline */}
                      <div className={`absolute left-0 right-0 h-1 bg-red-500 shadow-[0_0_15px_#ef4444] z-10 transition-all duration-[1500ms] ease-in-out ${
                        laserPulse ? 'top-full' : 'top-0'
                      }`} />

                      {/* Camera brackets */}
                      <div className="absolute w-44 h-44 border-2 border-primary/40 rounded-3xl flex items-center justify-center">
                        <div className="absolute top-0 left-0 w-6 h-6 border-t-4 border-l-4 border-primary rounded-tl-lg" />
                        <div className="absolute top-0 right-0 w-6 h-6 border-t-4 border-r-4 border-primary rounded-tr-lg" />
                        <div className="absolute bottom-0 left-0 w-6 h-6 border-b-4 border-l-4 border-primary rounded-bl-lg" />
                        <div className="absolute bottom-0 right-0 w-6 h-6 border-b-4 border-r-4 border-primary rounded-br-lg" />
                        
                        {/* Simulated QR block inside lens */}
                        <span className="material-symbols-outlined text-primary/20 text-[110px] animate-pulse">qr_code_scanner</span>
                      </div>

                      {/* Overlay scanning instruction */}
                      <p className="absolute bottom-4 text-xs text-slate-400 font-semibold uppercase tracking-wider z-10 bg-slate-950/70 px-4 py-1.5 rounded-full backdrop-blur-sm">
                        Align digital ticket QR in focus frame
                      </p>
                    </>
                  ) : (
                    <div className="text-center p-6 space-y-4 max-w-sm">
                      <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mx-auto text-slate-500 border border-slate-700">
                        <span className="material-symbols-outlined text-[32px]">videocam_off</span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-300">Desk Camera Offline</h4>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                          Activate the counter camera scanner to allow players to check-in instantly by waving their smartphone QR voucher codes.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Control Action Buttons */}
                <div className="flex flex-wrap gap-3 items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      setIsScannerActive(!isScannerActive);
                      if (!isScannerActive) {
                        setScanError(null);
                        setScanSuccess(null);
                      }
                    }}
                    className={`py-3 px-5 rounded-2xl font-bold text-xs flex items-center gap-2 active:scale-95 transition-transform ${
                      isScannerActive 
                        ? 'bg-red-50 text-red-600 border border-red-200' 
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {isScannerActive ? 'videocam_off' : 'photo_camera'}
                    </span>
                    {isScannerActive ? 'Shut Down Scan-Desk Cam' : 'Boot Live Camera Scanner'}
                  </button>

                  <div className="text-xs text-on-surface-variant font-medium">
                    Operator status: <strong className="text-emerald-900 uppercase font-bold">READY</strong>
                  </div>
                </div>

                {/* Manual Code Verification Field */}
                <div className="border-t border-outline-variant/10 pt-6 space-y-3">
                  <h4 className="text-xs font-semibold text-on-surface-variant uppercase tracking-wider">Manual Reservation Verification</h4>
                  <div className="flex gap-2">
                    <div className="relative flex-grow">
                      <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[20px]">
                        tag
                      </span>
                      <input
                        type="text"
                        value={scannedCode}
                        onChange={e => setScannedCode(e.target.value)}
                        placeholder="Type Booking ID or QR code value (e.g. bk-owner-17...)"
                        className="w-full pl-11 pr-4 py-3.5 bg-surface-container-low border border-outline-variant rounded-xl text-body-md font-mono focus:border-primary outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleVerifyCode(scannedCode)}
                      disabled={!scannedCode.trim()}
                      className="px-6 bg-primary text-white font-bold text-xs rounded-xl hover:bg-primary-container shadow-md active:scale-95 disabled:opacity-40 disabled:scale-100 transition-all flex items-center gap-1.5"
                    >
                      <span className="material-symbols-outlined text-[16px]">verified</span>
                      Verify Vouchers
                    </button>
                  </div>
                </div>

                {/* Feedback Alerts */}
                {scanError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-start gap-3 text-red-700 animate-fade-in">
                    <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">error_outline</span>
                    <div>
                      <span className="text-xs font-bold block">Voucher Not Verified</span>
                      <span className="text-xs">{scanError}</span>
                    </div>
                  </div>
                )}

                {scanSuccess && (
                  <div className="p-4 bg-emerald-900/10 border border-emerald-900/20 rounded-2xl flex items-start gap-3 text-emerald-900 animate-fade-in">
                    <span className="material-symbols-outlined text-[20px] shrink-0 mt-0.5">verified_user</span>
                    <div>
                      <span className="text-xs font-bold block">Check-In Successful</span>
                      <span className="text-xs">{scanSuccess}</span>
                    </div>
                  </div>
                )}

              </div>

              {/* Simulation Helper section */}
              <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
                <div>
                  <h4 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-primary text-[20px]">quick_reference_all</span>
                    Quick Tap Scanning Simulation Panel
                  </h4>
                  <p className="text-xs text-on-surface-variant mt-1">
                    Click any upcoming booking voucher below to instantly simulate a live camera QR-code swipe. Perfect for instant desk verification testing!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                  {ownerBookings.filter(b => b.status === 'upcoming').length === 0 ? (
                    <div className="col-span-2 text-center py-8 text-xs text-on-surface-variant font-medium bg-surface-container/30 rounded-2xl border border-dashed border-outline-variant/20">
                      No upcoming bookings scheduled. Generate a customer booking or create an offline booking first!
                    </div>
                  ) : (
                    ownerBookings
                      .filter(b => b.status === 'upcoming')
                      .map(bk => (
                        <div
                          key={bk.id}
                          className="p-3 bg-surface-container-low border border-outline-variant/20 rounded-2xl flex items-center justify-between gap-3 text-left hover:border-primary/30 transition-all group"
                        >
                          <div className="min-w-0 flex-grow">
                            <span className="text-[9px] font-bold text-primary block truncate font-mono">{bk.id}</span>
                            <span className="text-xs font-bold text-on-surface block truncate">{bk.userName}</span>
                            <span className="text-[10px] text-on-surface-variant block truncate">
                              {bk.date} • {bk.timeSlot}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setScannedCode(bk.qrCodeValue);
                              setIsScannerActive(true);
                              handleVerifyCode(bk.qrCodeValue);
                              // Trigger a brief scan feedback pulse
                              setLaserPulse(true);
                              setTimeout(() => setLaserPulse(false), 250);
                            }}
                            className="p-2.5 bg-emerald-900/10 text-emerald-900 rounded-xl hover:bg-emerald-900/20 group-hover:scale-105 active:scale-95 transition-all shadow-sm shrink-0 flex items-center justify-center"
                            title="Simulate Camera Scanning"
                          >
                            <span className="material-symbols-outlined text-[18px]">center_focus_strong</span>
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>

            </div>

            {/* Verification Detail Card Column */}
            <div className="lg:col-span-5 space-y-md">
              
              {!scannedBooking ? (
                <div className="bg-slate-900 border border-slate-800 text-slate-400 rounded-3xl p-8 shadow-2xl flex flex-col items-center justify-center text-center min-h-[460px] relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
                  
                  <div className="w-16 h-16 bg-slate-800 border border-slate-700 text-slate-500 rounded-full flex items-center justify-center shadow-lg mb-4 animate-pulse">
                    <span className="material-symbols-outlined text-[32px]">qr_code_scanner</span>
                  </div>
                  <div>
                    <h4 className="text-md font-bold text-slate-300">Desk Scanner Ready</h4>
                    <p className="text-xs text-slate-500 mt-2 max-w-xs leading-relaxed">
                      Please position a customer's digital voucher in front of the camera, or input their registration ID manually to retrieve secured details.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-950 text-white rounded-[32px] p-6 relative overflow-hidden border border-slate-800 shadow-2xl flex flex-col justify-between min-h-[460px] font-sans">
                  
                  {/* Glowing aesthetics */}
                  <div className="absolute top-0 right-0 w-40 h-40 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-40 h-40 bg-emerald-900/5 rounded-full blur-3xl pointer-events-none" />

                  {/* Header / Brand */}
                  <div className="border-b border-dashed border-slate-800 pb-4 relative z-10 flex justify-between items-start">
                    <div>
                      <span className="text-[10px] bg-slate-900 text-slate-400 font-bold px-2.5 py-0.5 rounded-full tracking-widest uppercase border border-slate-800">
                        VOUCHER VERIFIED
                      </span>
                      <h4 className="text-xs font-semibold text-primary mt-1.5 font-mono truncate max-w-[200px]">
                        ID: {scannedBooking.id}
                      </h4>
                    </div>
                    <span className="material-symbols-outlined text-primary text-[24px]">sports_soccer</span>
                  </div>

                  {/* Booking Details Breakdown */}
                  <div className="py-5 space-y-4 relative z-10">
                    
                    {/* Turf Ground Details */}
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Target Pitch</span>
                      <span className="text-md font-bold text-white block">
                        {scannedBooking.turfName}
                      </span>
                      <span className="text-xs text-slate-400 block">
                        Date: {scannedBooking.date} • {scannedBooking.timeSlot} ({scannedBooking.durationHours}h)
                      </span>
                    </div>

                    {/* Customer Info */}
                    <div>
                      <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Customer / player</span>
                      <span className="text-xs font-bold text-slate-200 block">
                        {scannedBooking.userName}
                      </span>
                      <span className="text-xs text-slate-400 block">
                        Phone: {scannedBooking.userPhone}
                      </span>
                    </div>

                    {/* Real QR representation */}
                    <div className="bg-white p-3 rounded-2xl border border-slate-800 max-w-[140px] mx-auto shadow-inner flex flex-col items-center">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(scannedBooking.qrCodeValue)}`}
                        alt="Scanned QR Voucher"
                        className="w-24 h-24 object-contain rounded-md"
                      />
                      <span className="text-[8px] text-slate-500 font-mono mt-1 break-all truncate max-w-[120px]">
                        {scannedBooking.qrCodeValue}
                      </span>
                    </div>

                  </div>

                  {/* Status & Operator Actions */}
                  <div className="border-t border-dashed border-slate-800 pt-4 relative z-10 space-y-3">
                    
                    {/* Security validation state bar */}
                    <div className="flex justify-between items-center bg-slate-900/60 px-4 py-2.5 rounded-xl border border-slate-800/40">
                      <div>
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Paid Amount</span>
                        <span className="text-md font-bold text-primary">₹{scannedBooking.totalPrice}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Voucher Status</span>
                        <span className={`text-xs font-bold ${
                          scannedBooking.status === 'upcoming'
                            ? 'text-yellow-400 animate-pulse'
                            : scannedBooking.status === 'entered'
                            ? 'text-emerald-700 font-extrabold'
                            : scannedBooking.status === 'completed'
                            ? 'text-slate-400'
                            : 'text-red-500'
                        }`}>
                          {scannedBooking.status === 'upcoming' && '⏳ READY TO ENTER'}
                          {scannedBooking.status === 'entered' && '✅ INSIDE ARENA'}
                          {scannedBooking.status === 'completed' && '⚠️ EXPIRED SESSION'}
                          {scannedBooking.status === 'cancelled' && '❌ CANCELLED'}
                        </span>
                      </div>
                    </div>

                    {/* Operator Check-In Action Button */}
                    {scannedBooking.status === 'upcoming' ? (
                      <button
                        type="button"
                        onClick={() => handleApproveEntry(scannedBooking.id)}
                        className="w-full py-3.5 bg-emerald-800 hover:bg-emerald-700 text-white font-bold text-xs rounded-2xl shadow-lg hover:shadow-emerald-950/20 active:scale-98 transition-all flex items-center justify-center gap-2 border border-emerald-800"
                      >
                        <span className="material-symbols-outlined text-[18px]">login</span>
                        Grant Pitch Entry (Confirm Arrival)
                      </button>
                    ) : scannedBooking.status === 'entered' ? (
                      <div className="p-3 bg-emerald-950 border border-emerald-900/40 rounded-2xl text-center text-xs text-emerald-300 font-bold flex items-center justify-center gap-1.5 animate-fade-in">
                        <span className="material-symbols-outlined text-[18px]">check_circle</span>
                        Voucher Checked-In. Customer inside turf.
                      </div>
                    ) : scannedBooking.status === 'cancelled' ? (
                      <div className="p-3 bg-red-950/40 border border-red-900/30 rounded-2xl text-center text-xs text-red-400 font-bold flex items-center justify-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">cancel</span>
                        Entry Blocked. Booking was Cancelled.
                      </div>
                    ) : (
                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-2xl text-center text-xs text-slate-400 font-bold flex items-center justify-center gap-1.5">
                        <span className="material-symbols-outlined text-[18px]">hourglass_empty</span>
                        Past Session. Voucher has expired.
                      </div>
                    )}

                  </div>

                </div>
              )}

            </div>

          </div>
        </div>
      )}
    </div>
  );
}
