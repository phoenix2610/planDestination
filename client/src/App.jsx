import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { Loading } from './components/UI.jsx';
import { useAuth } from './context/AuthContext.jsx';
import { usePrefs } from './context/PrefsContext.jsx';
import Home from './pages/Home.jsx';

const Flights = lazy(() => import('./pages/Flights.jsx'));
const FlightResults = lazy(() => import('./pages/FlightResults.jsx'));
const Stays = lazy(() => import('./pages/Stays.jsx'));
const StayResults = lazy(() => import('./pages/StayResults.jsx'));
const StayDetail = lazy(() => import('./pages/StayDetail.jsx'));
const Holidays = lazy(() => import('./pages/Holidays.jsx'));
const HolidayDetail = lazy(() => import('./pages/HolidayDetail.jsx'));
const Trains = lazy(() => import('./pages/Trains.jsx'));
const Buses = lazy(() => import('./pages/Buses.jsx'));
const Cabs = lazy(() => import('./pages/Cabs.jsx'));
const Cruises = lazy(() => import('./pages/Cruises.jsx'));
const CruiseDetail = lazy(() => import('./pages/CruiseDetail.jsx'));
const Activities = lazy(() => import('./pages/Activities.jsx'));
const ActivityDetail = lazy(() => import('./pages/ActivityDetail.jsx'));
const Visa = lazy(() => import('./pages/Visa.jsx'));
const VisaDetail = lazy(() => import('./pages/VisaDetail.jsx'));
const Insurance = lazy(() => import('./pages/Insurance.jsx'));
const Forex = lazy(() => import('./pages/Forex.jsx'));
const GiftCards = lazy(() => import('./pages/GiftCards.jsx'));
const Offers = lazy(() => import('./pages/Offers.jsx'));
const FlightStatus = lazy(() => import('./pages/FlightStatus.jsx'));
const Guides = lazy(() => import('./pages/Guides.jsx'));
const GuideDetail = lazy(() => import('./pages/GuideDetail.jsx'));
const Checkout = lazy(() => import('./pages/Checkout.jsx'));
const Payment = lazy(() => import('./pages/Payment.jsx'));
const BookingDetail = lazy(() => import('./pages/BookingDetail.jsx'));
const Trips = lazy(() => import('./pages/Trips.jsx'));
const Auth = lazy(() => import('./pages/Auth.jsx'));
const Account = lazy(() => import('./pages/Account.jsx'));
const WalletPage = lazy(() => import('./pages/Wallet.jsx'));
const Wishlist = lazy(() => import('./pages/Wishlist.jsx'));
const Notifications = lazy(() => import('./pages/Notifications.jsx'));
const Support = lazy(() => import('./pages/Support.jsx'));
const Admin = lazy(() => import('./pages/Admin.jsx'));
const Static = lazy(() => import('./pages/Static.jsx'));
const NotFound = lazy(() => import('./pages/NotFound.jsx'));
const Planner = lazy(() => import('./pages/Planner.jsx'));
const PlannerDetail = lazy(() => import('./pages/PlannerDetail.jsx'));
const SharedPlan = lazy(() => import('./pages/SharedPlan.jsx'));
const Explore = lazy(() => import('./pages/Explore.jsx'));
const Refer = lazy(() => import('./pages/Refer.jsx'));
const Rewards = lazy(() => import('./pages/Rewards.jsx'));
const Invoice = lazy(() => import('./pages/Invoice.jsx'));
const Track = lazy(() => import('./pages/Track.jsx'));
const GroupBooking = lazy(() => import('./pages/GroupBooking.jsx'));

function Private({ children, admin }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <Loading />;
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { currency } = usePrefs();
  return (
    <Suspense fallback={<Loading />}>
      <Routes key={currency}>
        <Route path="/invoice/:id" element={<Private><Invoice /></Private>} />
        <Route path="/pay/:id" element={<Private><Payment /></Private>} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="flights" element={<Flights />} />
          <Route path="flights/search" element={<FlightResults />} />
          <Route path="hotels" element={<Stays kind="hotel" />} />
          <Route path="hotels/search" element={<StayResults kind="hotel" />} />
          <Route path="hotels/:id" element={<StayDetail />} />
          <Route path="homestays" element={<Stays kind="homestay" />} />
          <Route path="homestays/search" element={<StayResults kind="homestay" />} />
          <Route path="homestays/:id" element={<StayDetail />} />
          <Route path="holidays" element={<Holidays />} />
          <Route path="holidays/:id" element={<HolidayDetail />} />
          <Route path="trains" element={<Trains />} />
          <Route path="buses" element={<Buses />} />
          <Route path="cabs" element={<Cabs />} />
          <Route path="cruises" element={<Cruises />} />
          <Route path="cruises/:id" element={<CruiseDetail />} />
          <Route path="activities" element={<Activities />} />
          <Route path="activities/:id" element={<ActivityDetail />} />
          <Route path="visa" element={<Visa />} />
          <Route path="visa/:slug" element={<VisaDetail />} />
          <Route path="insurance" element={<Insurance />} />
          <Route path="forex" element={<Forex />} />
          <Route path="gift-cards" element={<GiftCards />} />
          <Route path="offers" element={<Offers />} />
          <Route path="flight-status" element={<FlightStatus />} />
          <Route path="guides" element={<Guides />} />
          <Route path="guides/:slug" element={<GuideDetail />} />
          <Route path="checkout" element={<Private><Checkout /></Private>} />
          <Route path="booking/:id" element={<Private><BookingDetail /></Private>} />
          <Route path="trips" element={<Private><Trips /></Private>} />
          <Route path="login" element={<Auth mode="login" />} />
          <Route path="signup" element={<Auth mode="signup" />} />
          <Route path="forgot" element={<Auth mode="forgot" />} />
          <Route path="account" element={<Private><Account /></Private>} />
          <Route path="wallet" element={<Private><WalletPage /></Private>} />
          <Route path="wishlist" element={<Private><Wishlist /></Private>} />
          <Route path="notifications" element={<Private><Notifications /></Private>} />
          <Route path="support" element={<Support />} />
          <Route path="admin" element={<Private admin><Admin /></Private>} />
          <Route path="planner" element={<Private><Planner /></Private>} />
          <Route path="planner/:id" element={<Private><PlannerDetail /></Private>} />
          <Route path="plan/:shareId" element={<SharedPlan />} />
          <Route path="explore" element={<Explore />} />
          <Route path="refer" element={<Private><Refer /></Private>} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="track/:id" element={<Private><Track /></Private>} />
          <Route path="group-booking" element={<GroupBooking />} />
          {['about', 'contact', 'terms', 'privacy', 'careers'].map((p) => <Route key={p} path={p} element={<Static page={p} />} />)}
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
