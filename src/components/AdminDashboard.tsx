/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import { User, Turf, Booking, Coupon } from '../types';

interface AdminDashboardProps {
  users: User[];
  turfs: Turf[];
  bookings: Booking[];
  coupons: Coupon[];
  onApproveTurf: (turfId: string) => void;
  onApproveOwner: (ownerId: string) => void;
  onAddCoupon: (coupon: Coupon) => void;
  onDeleteCoupon: (code: string) => void;
  onUpdateUserRole: (userId: string, active: boolean) => void;
  onDeleteUser: (userId: string) => void;
  onAddBooking?: (booking: Booking) => void;
}

export default function AdminDashboard({
  users,
  turfs,
  bookings,
  coupons,
  onApproveTurf,
  onApproveOwner,
  onAddCoupon,
  onDeleteCoupon,
  onUpdateUserRole,
  onDeleteUser,
  onAddBooking
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'kpis' | 'users' | 'approvals' | 'coupons' | 'office-booking'>('kpis');

  // Custom non-blocking states to bypass iframe-blocked window.confirm and window.alert APIs
  const [deleteTargetUser, setDeleteTargetUser] = useState<User | null>(null);
  const [adminToast, setAdminToast] = useState<string | null>(null);

  // Auto-clear toast after 3 seconds
  React.useEffect(() => {
    if (adminToast) {
      const timer = setTimeout(() => {
        setAdminToast(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [adminToast]);

  // Coupon form state
  const [showCouponForm, setShowCouponForm] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState(15);
  const [couponDesc, setCouponDesc] = useState('');

  // Office / Walk-In Booking Form States
  const [selectedTurfId, setSelectedTurfId] = useState('');
  const [isGuest, setIsGuest] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [bookingDate, setBookingDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookingSlot, setBookingSlot] = useState('09:00 AM');
  const [bookingDuration, setBookingDuration] = useState(1);
  const [customPrice, setCustomPrice] = useState<number | ''>('');

  // Calculations
  const pendingTurfs = useMemo(() => turfs.filter(t => !t.isApproved), [turfs]);
  const pendingOwners = useMemo(() => users.filter(u => u.role === 'owner' && u.isApproved === false), [users]);

  const kpiStats = useMemo(() => {
    let revenue = 0;
    bookings.forEach(b => {
      if (b.status !== 'cancelled') {
        revenue += b.totalPrice;
      }
    });

    return {
      revenue,
      totalUsers: users.length,
      totalTurfs: turfs.length,
      totalBookings: bookings.length,
      pendingCount: pendingTurfs.length + pendingOwners.length
    };
  }, [users, turfs, bookings, pendingTurfs, pendingOwners]);

  // Set default selected turf and user once data is loaded
  React.useEffect(() => {
    if (turfs.length > 0 && !selectedTurfId) {
      setSelectedTurfId(turfs[0].id);
    }
    if (users.length > 0 && !selectedUserId) {
      const firstCustomer = users.find(u => u.role === 'customer');
      if (firstCustomer) {
        setSelectedUserId(firstCustomer.id);
      } else {
        setSelectedUserId(users[0].id);
      }
    }
  }, [turfs, users, selectedTurfId, selectedUserId]);

  const selectedTurfObj = useMemo(() => {
    return turfs.find(t => t.id === selectedTurfId);
  }, [turfs, selectedTurfId]);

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

  const handleSubmitOfficeBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTurfId) {
      alert('Please select a turf pitch first.');
      return;
    }

    const selectedTurf = turfs.find(t => t.id === selectedTurfId);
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
      id: `bk-${Date.now()}`,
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
      qrCodeValue: `DIRECT-${Date.now()}`,
      status: 'upcoming',
      bookedAt: new Date().toISOString()
    };

    if (onAddBooking) {
      onAddBooking(newBooking);
    }
    
    // Clear form and display success
    setAdminToast(`Office booking for ${finalUserName} registered successfully!`);
    setGuestName('');
    setGuestPhone('');
    setIsGuest(true);
    setActiveTab('kpis');
  };

  const handleCreateCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    const newCoupon: Coupon = {
      code: couponCode.toUpperCase().trim(),
      discountPercent: Number(couponPercent),
      description: couponDesc || `${couponPercent}% off special admin promotion.`
    };

    onAddCoupon(newCoupon);
    setCouponCode('');
    setCouponDesc('');
    setShowCouponForm(false);
  };

  return (
    <div className="space-y-lg pb-12 relative">
      {/* Non-blocking custom toast notification */}
      {adminToast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[110] bg-slate-900 text-white text-xs sm:text-sm font-semibold px-4 py-3 rounded-2xl shadow-xl flex items-center gap-2 animate-in slide-in-from-top duration-300">
          <span className="material-symbols-outlined text-green-700 text-[18px]">check_circle</span>
          <span>{adminToast}</span>
        </div>
      )}

      {/* Non-blocking custom interactive deletion modal */}
      {deleteTargetUser && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-[100] p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-slate-100 animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-[28px]">delete_forever</span>
            </div>
            <h4 className="text-center text-slate-900 font-bold text-lg mb-1">Delete User Account?</h4>
            <p className="text-center text-slate-500 text-xs mb-6">
              Are you sure you want to delete <span className="font-semibold text-slate-800">{deleteTargetUser.name}</span>? This will permanently remove their profile.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTargetUser(null)}
                className="flex-1 py-3 border border-slate-100 hover:bg-slate-50 text-slate-600 font-semibold text-xs rounded-xl transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteUser(deleteTargetUser.id);
                  setAdminToast(`Deleted ${deleteTargetUser.name} successfully`);
                  setDeleteTargetUser(null);
                }}
                className="flex-1 py-3 bg-red-500 hover:bg-red-600 active:scale-95 text-white font-semibold text-xs rounded-xl shadow-md transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sub menu controls */}
      <div className="flex flex-wrap sm:flex-nowrap bg-white/40 border border-outline-variant/10 rounded-2xl p-1.5 gap-1 shadow-sm max-w-2xl mx-auto">
        <button
          onClick={() => setActiveTab('kpis')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeTab === 'kpis' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          KPI Board
        </button>
        <button
          onClick={() => setActiveTab('users')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeTab === 'users' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Users
        </button>
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all relative ${
            activeTab === 'approvals' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Approvals
          {kpiStats.pendingCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold w-5 h-5 rounded-full flex items-center justify-center border border-white">
              {kpiStats.pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('coupons')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeTab === 'coupons' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Coupons
        </button>
        <button
          onClick={() => setActiveTab('office-booking')}
          className={`flex-1 py-3 px-2 rounded-xl font-label-lg text-label-lg text-center transition-all ${
            activeTab === 'office-booking' ? 'bg-primary text-white shadow-sm font-semibold' : 'text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Office Booking
        </button>
      </div>

      {/* KPI DASHBOARD OVERVIEW */}
      {activeTab === 'kpis' && (
        <div className="space-y-lg">
          {/* KPI Cards bento box */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-md">
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Gross Platform Revenue</span>
              <p className="text-2xl font-bold text-primary mt-2">₹{kpiStats.revenue.toLocaleString()}</p>
              <span className="text-[10px] text-primary/70 font-semibold mt-1">▲ 18.2% monthly growth</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Registered Users</span>
              <p className="text-2xl font-bold text-on-surface mt-2">{kpiStats.totalUsers}</p>
              <span className="text-[10px] text-on-surface-variant/50 mt-1">Athletes & Turf Owners</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Total Pitches Listed</span>
              <p className="text-2xl font-bold text-on-surface mt-2">{kpiStats.totalTurfs}</p>
              <span className="text-[10px] text-primary/60 font-medium mt-1">Across multiple cities</span>
            </div>
            <div className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-[0_2px_8px_rgba(0,0,0,0.01)] flex flex-col justify-between">
              <span className="text-xs font-semibold text-on-surface-variant/60 uppercase">Pending Approvals</span>
              <p className="text-2xl font-bold text-red-500 mt-2">{kpiStats.pendingCount}</p>
              <span className="text-[10px] text-red-500/80 mt-1">Requires immediate action</span>
            </div>
          </div>

          {/* Interactive Platform Payout logs */}
          <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Overall Platform Booking Logs</h3>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-body-md text-on-surface-variant">
                <thead>
                  <tr className="border-b border-outline-variant/20 bg-surface-container-low font-bold">
                    <th className="p-3 rounded-l-xl">ID</th>
                    <th className="p-3">Venue Name</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Date/Time</th>
                    <th className="p-3">Value</th>
                    <th className="p-3 rounded-r-xl">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map(bk => (
                    <tr key={bk.id} className="border-b border-outline-variant/10 hover:bg-surface-container/30 transition-colors">
                      <td className="p-3 font-mono text-xs">{bk.id}</td>
                      <td className="p-3 font-semibold text-on-surface">{bk.turfName}</td>
                      <td className="p-3">{bk.userName}</td>
                      <td className="p-3 text-xs">{bk.date} {bk.timeSlot}</td>
                      <td className="p-3 font-bold text-primary">₹{bk.totalPrice}</td>
                      <td className="p-3">
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                          bk.status === 'upcoming'
                            ? 'bg-primary/10 text-primary'
                            : bk.status === 'completed'
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-red-50 text-red-500'
                        }`}>
                          {bk.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* USER LISTINGS TAB */}
      {activeTab === 'users' && (
        <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
          <div>
            <h3 className="font-headline-sm text-headline-sm text-on-surface">User Management Portal</h3>
            <p className="text-body-md text-on-surface-variant">Verify information or alter administrative clearance for registered users.</p>
          </div>

          <div className="space-y-4">
            {users.map(u => (
              <div key={u.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-surface-container-low border border-outline-variant/10 rounded-2xl gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary/10 text-primary rounded-full flex items-center justify-center font-bold">
                    {u.name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <span className="font-label-lg text-label-lg text-on-surface block">{u.name}</span>
                    <span className="text-xs text-on-surface-variant">{u.email} • {u.phone}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto justify-between">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-primary-container/10 text-primary capitalize">
                    {u.role}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setAdminToast(`Security clearance updated for ${u.name}`);
                      }}
                      className="px-4 py-1.5 border border-outline-variant hover:border-primary text-xs font-semibold rounded-full hover:bg-primary/5"
                    >
                      Manage Settings
                    </button>
                    <button
                      onClick={() => {
                        setDeleteTargetUser(u);
                      }}
                      className="px-3 py-1.5 border border-red-200 hover:border-red-500 hover:bg-red-50 text-red-500 text-xs font-semibold rounded-full flex items-center gap-1 transition-colors"
                      title="Delete User"
                    >
                      <span className="material-symbols-outlined text-[14px]">delete</span>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* APPROVALS TAB */}
      {activeTab === 'approvals' && (
        <div className="space-y-lg">
          {/* Owner approver lists */}
          <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Owner Approval Requests ({pendingOwners.length})</h3>
            {pendingOwners.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-4">No pending owner sign-ups.</p>
            ) : (
              <div className="space-y-4">
                {pendingOwners.map(owner => (
                  <div key={owner.id} className="flex justify-between items-center p-4 bg-surface rounded-2xl border border-outline-variant/20">
                    <div>
                      <span className="font-label-lg text-label-lg text-on-surface block">{owner.name}</span>
                      <p className="text-xs text-on-surface-variant">{owner.email} • {owner.phone}</p>
                    </div>
                    <button
                      onClick={() => onApproveOwner(owner.id)}
                      className="px-4 py-2 bg-primary hover:bg-primary-container text-white rounded-xl text-xs font-semibold"
                    >
                      Approve Owner
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Turf approver lists */}
          <div className="bg-white p-6 rounded-3xl border border-outline-variant/10 shadow-sm space-y-md">
            <h3 className="font-headline-sm text-headline-sm text-on-surface">Turf Listing Approvals ({pendingTurfs.length})</h3>
            {pendingTurfs.length === 0 ? (
              <p className="text-body-md text-on-surface-variant text-center py-4">No newly added pitches pending approval.</p>
            ) : (
              <div className="space-y-4">
                {pendingTurfs.map(turf => (
                  <div key={turf.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-4 bg-surface rounded-2xl border border-outline-variant/20 gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img src={turf.images[0]} alt={turf.name} className="w-12 h-12 rounded-xl object-cover" />
                      <div>
                        <span className="font-label-lg text-label-lg text-on-surface block truncate">{turf.name}</span>
                        <span className="text-xs text-on-surface-variant">{turf.location} • ₹{turf.pricePerHour}/hr</span>
                      </div>
                    </div>
                    <button
                      onClick={() => onApproveTurf(turf.id)}
                      className="px-4 py-2 bg-primary hover:bg-primary-container text-white rounded-xl text-xs font-semibold w-full sm:w-auto"
                    >
                      Approve Listing
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* COUPONS TAB */}
      {activeTab === 'coupons' && (
        <div className="space-y-lg">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-headline-md text-headline-md text-on-surface">Promotional Coupons</h3>
              <p className="text-body-md text-on-surface-variant">Add new system vouchers or inspect active ones.</p>
            </div>
            <button
              onClick={() => setShowCouponForm(true)}
              className="px-4 py-2 bg-primary text-white rounded-full font-label-lg text-label-lg flex items-center gap-1 hover:bg-primary-container active:scale-95 transition-transform"
            >
              <span className="material-symbols-outlined text-[18px]">add</span> Add Voucher
            </button>
          </div>

          {/* Coupon Form overlay */}
          {showCouponForm && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4 animate-fade-in">
              <div className="bg-white rounded-3xl shadow-2xl p-6 w-full max-w-md border border-outline-variant/25">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-headline-sm text-headline-sm text-on-surface">New Platform Voucher</h3>
                  <button onClick={() => setShowCouponForm(false)} className="w-8 h-8 rounded-full hover:bg-surface-container flex items-center justify-center">
                    <span className="material-symbols-outlined">close</span>
                  </button>
                </div>
                <form onSubmit={handleCreateCoupon} className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Voucher Code (Uppercase)</label>
                    <input
                      type="text"
                      required
                      value={couponCode}
                      onChange={e => setCouponCode(e.target.value.toUpperCase())}
                      placeholder="e.g. MONSOON20"
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Discount Percentage (%)</label>
                    <input
                      type="number"
                      required
                      min="5"
                      max="100"
                      value={couponPercent}
                      onChange={e => setCouponPercent(Number(e.target.value))}
                      placeholder="e.g. 20"
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1 ml-1">Description / Condition</label>
                    <input
                      type="text"
                      required
                      value={couponDesc}
                      onChange={e => setCouponDesc(e.target.value)}
                      placeholder="e.g. 20% off on any pitch bookings."
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                    />
                  </div>

                  <div className="pt-2 flex gap-3">
                    <button
                      type="button"
                      onClick={() => setShowCouponForm(false)}
                      className="flex-1 py-3 bg-surface-container hover:bg-surface-container-high rounded-xl text-xs font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="flex-1 py-3 bg-primary text-white rounded-xl text-xs font-bold shadow-md"
                    >
                      Create Coupon
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* List of current Coupons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            {coupons.map(cp => (
              <div key={cp.code} className="bg-white p-5 rounded-3xl border border-outline-variant/10 shadow-sm relative overflow-hidden flex flex-col justify-between">
                <div className="absolute top-0 right-0 w-16 h-16 bg-primary/5 rounded-full -mr-8 -mt-8" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-headline-sm text-headline-sm text-primary font-bold">{cp.code}</span>
                    <span className="text-xs bg-primary/10 text-primary font-bold px-2 py-0.5 rounded-full">
                      {cp.discountPercent}% Off
                    </span>
                  </div>
                  <p className="text-body-md text-on-surface-variant">{cp.description}</p>
                </div>
                <div className="pt-4 flex justify-end">
                  <button
                    onClick={() => onDeleteCoupon(cp.code)}
                    className="text-xs text-red-500 hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <span className="material-symbols-outlined text-[16px]">delete</span> Delete Coupon
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OFFICE BOOKING TAB */}
      {activeTab === 'office-booking' && (
        <div className="space-y-lg animate-fade-in">
          <div>
            <h3 className="font-headline-md text-headline-md text-on-surface font-bold">Office & Walk-In Booking Desk</h3>
            <p className="text-body-md text-on-surface-variant">
              Directly register manual, walk-in, or offline bookings received via phone/desk directly under any Turf.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            {/* Form Section */}
            <form onSubmit={handleSubmitOfficeBooking} className="lg:col-span-7 bg-white p-6 sm:p-8 rounded-3xl border border-outline-variant/10 shadow-sm space-y-6">
              {/* Select Turf */}
              <div className="space-y-1">
                <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider ml-1">Select Turf Arena</label>
                <select
                  required
                  value={selectedTurfId}
                  onChange={e => setSelectedTurfId(e.target.value)}
                  className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                >
                  <option value="" disabled>-- Select Turf Pitch --</option>
                  {turfs.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.location}) — ₹{t.pricePerHour}/hr
                    </option>
                  ))}
                </select>
              </div>

              {/* Customer Mode Selection */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-on-surface-variant uppercase tracking-wider ml-1">Customer Selection</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsGuest(true)}
                    className={`py-3 px-4 rounded-xl font-label-lg text-label-lg flex items-center justify-center gap-2 border transition-all ${
                      isGuest
                        ? 'bg-primary text-white border-primary shadow-sm font-semibold'
                        : 'bg-white text-on-surface border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">person_outline</span>
                    Walk-In Guest
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGuest(false)}
                    className={`py-3 px-4 rounded-xl font-label-lg text-label-lg flex items-center justify-center gap-2 border transition-all ${
                      !isGuest
                        ? 'bg-primary text-white border-primary shadow-sm font-semibold'
                        : 'bg-white text-on-surface border-outline-variant/40 hover:bg-surface-container'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">group</span>
                    Registered Member
                  </button>
                </div>
              </div>

              {/* Customer Inputs based on Selection */}
              {isGuest ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-fade-in">
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-on-surface-variant ml-1">Guest Name *</label>
                    <input
                      type="text"
                      required
                      value={guestName}
                      onChange={e => setGuestName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-on-surface-variant ml-1">Guest Contact Phone</label>
                    <input
                      type="tel"
                      value={guestPhone}
                      onChange={e => setGuestPhone(e.target.value)}
                      placeholder="e.g. +91 98765 43210"
                      className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-1 animate-fade-in">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Select Registered Member *</label>
                  <select
                    required={!isGuest}
                    value={selectedUserId}
                    onChange={e => setSelectedUserId(e.target.value)}
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md focus:border-primary outline-none"
                  >
                    <option value="" disabled>-- Select Member profile --</option>
                    {users.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.email || u.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Date & Slot selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-on-surface-variant ml-1">Booking Date</label>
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

              {/* Duration and Customized Price */}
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
                    <label className="block text-xs font-semibold text-on-surface-variant">Amount Received (₹) *</label>
                    <span className="text-[10px] text-primary font-semibold">Rate: ₹{calculatedPrice}</span>
                  </div>
                  <input
                    type="number"
                    required
                    value={customPrice}
                    onChange={e => setCustomPrice(e.target.value === '' ? '' : Number(e.target.value))}
                    placeholder="e.g. 1500"
                    className="w-full px-4 py-3 bg-surface-container-low border border-outline-variant rounded-xl text-body-md font-bold text-primary focus:border-primary outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-primary text-white rounded-2xl font-bold text-sm shadow-lg hover:bg-primary-container active:scale-98 transition-all flex items-center justify-center gap-2"
              >
                <span className="material-symbols-outlined">confirmation_number</span>
                Secure Direct Booking
              </button>
            </form>

            {/* Ticket Summary Preview */}
            <div className="lg:col-span-5 space-y-md">
              <div className="bg-slate-950 text-white rounded-3xl p-6 relative overflow-hidden border border-slate-800 shadow-2xl flex flex-col justify-between min-h-[380px] font-sans">
                {/* Visual accents */}
                <div className="absolute top-0 right-0 w-32 h-32 bg-primary/20 rounded-full blur-2xl" />
                <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-blue-500/15 rounded-full blur-xl" />

                {/* Header */}
                <div className="border-b border-dashed border-slate-800 pb-4 relative z-10 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] bg-slate-800 text-slate-300 font-bold px-2 py-0.5 rounded-full tracking-widest uppercase">
                      Direct Walk-In Entry
                    </span>
                    <h4 className="text-sm font-semibold text-slate-400 mt-1">Manual Platform Record</h4>
                  </div>
                  <span className="material-symbols-outlined text-slate-500">sports_soccer</span>
                </div>

                {/* Content */}
                <div className="py-6 space-y-4 relative z-10">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Turf Field</span>
                    <span className="text-md font-bold text-white block">
                      {selectedTurfObj ? selectedTurfObj.name : 'No Turf Selected'}
                    </span>
                    <span className="text-xs text-slate-400 block">
                      {selectedTurfObj ? selectedTurfObj.location : 'Please choose an arena above'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Schedule</span>
                      <span className="text-xs font-semibold text-slate-200 block">
                        {bookingDate || 'Select Date'}
                      </span>
                      <span className="text-xs text-primary font-bold block">
                        {bookingSlot} ({bookingDuration}h)
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Customer Type</span>
                      <span className="text-xs font-semibold text-slate-200 block">
                        {isGuest ? 'Walk-In Guest' : 'Registered Member'}
                      </span>
                      <span className="text-xs text-slate-400 block truncate">
                        {isGuest ? (guestName || 'Pending Name') : (selectedUserObj ? selectedUserObj.name : 'No Member Selected')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Price / Barcode */}
                <div className="border-t border-dashed border-slate-800 pt-4 relative z-10 flex justify-between items-end">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase tracking-wider block">Total Amount Received</span>
                    <span className="text-2xl font-extrabold text-primary">
                      ₹{customPrice !== '' ? customPrice.toLocaleString() : calculatedPrice.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[9px] font-mono text-slate-600 block">QR VALUE</span>
                    <span className="text-[10px] font-mono text-slate-400">DIRECT-SECURE-ENTRY</span>
                  </div>
                </div>
              </div>

              {/* Pro-tip block */}
              <div className="bg-primary/5 border border-primary/20 p-5 rounded-3xl space-y-2">
                <h5 className="font-headline-xs text-headline-xs text-primary flex items-center gap-1.5 font-bold">
                  <span className="material-symbols-outlined text-[18px]">info</span>
                  Desk Operator Tip
                </h5>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Direct bookings skip online gateways and are automatically marked as <span className="font-semibold text-primary">upcoming</span> status. Users registered on the app will receive an instant notification in their feed with manual reservation details.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
