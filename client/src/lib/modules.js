import { Plane, Hotel, House, TreePalm, TrainFront, Bus, CarFront, Ship, Mountain, Stamp, ShieldCheck, Banknote, Gift, BadgePercent, PlaneLanding, BookOpen, Route, Compass } from 'lucide-react';

export const MODULES = [
  { key: 'flight', label: 'Flights', path: '/flights', icon: Plane, color: 'var(--brand)', bg: 'transparent' },
  { key: 'hotel', label: 'Hotels', path: '/hotels', icon: Hotel, color: 'var(--brand)', bg: 'transparent' },
  { key: 'homestay', label: 'Homestays', path: '/homestays', icon: House, color: 'var(--brand)', bg: 'transparent' },
  { key: 'holiday', label: 'Holidays', path: '/holidays', icon: TreePalm, color: 'var(--brand)', bg: 'transparent' },
  { key: 'train', label: 'Trains', path: '/trains', icon: TrainFront, color: 'var(--brand)', bg: 'transparent' },
  { key: 'bus', label: 'Buses', path: '/buses', icon: Bus, color: 'var(--brand)', bg: 'transparent' },
  { key: 'cab', label: 'Cabs', path: '/cabs', icon: CarFront, color: 'var(--brand)', bg: 'transparent' },
  { key: 'cruise', label: 'Cruises', path: '/cruises', icon: Ship, color: 'var(--brand)', bg: 'transparent' },
  { key: 'activity', label: 'Activities', path: '/activities', icon: Mountain, color: 'var(--brand)', bg: 'transparent' },
  { key: 'visa', label: 'Visa', path: '/visa', icon: Stamp, color: 'var(--brand)', bg: 'transparent' },
  { key: 'insurance', label: 'Insurance', path: '/insurance', icon: ShieldCheck, color: 'var(--brand)', bg: 'transparent' },
  { key: 'forex', label: 'Forex', path: '/forex', icon: Banknote, color: 'var(--brand)', bg: 'transparent' },
  { key: 'giftcard', label: 'Gift Cards', path: '/gift-cards', icon: Gift, color: 'var(--brand)', bg: 'transparent' },
  { key: 'offers', label: 'Offers', path: '/offers', icon: BadgePercent, color: 'var(--brand)', bg: 'transparent' },
  { key: 'status', label: 'Flight Status', path: '/flight-status', icon: PlaneLanding, color: 'var(--brand)', bg: 'transparent' },
  { key: 'guides', label: 'Travel Guides', path: '/guides', icon: BookOpen, color: 'var(--brand)', bg: 'transparent' },
  { key: 'planner', label: 'Trip Planner', path: '/planner', icon: Route, color: 'var(--brand)', bg: 'transparent' },
  { key: 'explore', label: 'Explore', path: '/explore', icon: Compass, color: 'var(--brand)', bg: 'transparent' }
];
export const moduleOf = (key) => MODULES.find((m) => m.key === key) || MODULES[0];
