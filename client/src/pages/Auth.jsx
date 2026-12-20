import { useState } from 'react';
import { Link, useNavigate, useSearchParams, Navigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, User, Phone, Sparkles, Gift, MessageSquare, KeyRound } from 'lucide-react';
import { setToken } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { Field, Spinner, Img } from '../components/UI.jsx';
import { Logo } from '../components/Layout.jsx';
import { api } from '../lib/api.js';
import { useTitle } from '../lib/hooks.js';
import { hero, city, u, HOTEL } from '../../../shared/photos.js';

export default function Auth({ mode }) {
  useTitle(mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Reset password');
  const { login, signup, user, refresh } = useAuth();
  const toast = useToast();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const next = sp.get('next') || '/';
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', referral: sp.get('ref') || '' });
  const [otpMode, setOtpMode] = useState(false);
  const [otpSent, setOtpSent] = useState(null);
  const [otp, setOtp] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  if (user && mode !== 'forgot') return <Navigate to={next} replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      if (mode === 'login') {
        const u = await login(form.email, form.password);
        toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
        nav(next, { replace: true });
      } else if (mode === 'signup') {
        const u = await signup({ ...form, referral: form.referral || undefined });
        toast.success(`Account created! ${u.wallet > 500 ? '₹750' : '₹500'} added to your wallet.`);
        nav(next, { replace: true });
      } else {
        const r = await api('/auth/forgot', { method: 'POST', body: { email: form.email } });
        toast.success(r.message);
        nav('/login');
      }
    } catch (x) {
      setErr(x.message);
    }
    setBusy(false);
  };
  const demo = (email, password) => { setOtpMode(false); setForm({ ...form, email, password }); };
  const requestOtp = async (e) => {
    e?.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const r = await api('/auth/otp/request', { method: 'POST', body: { identifier: form.email } });
      setOtpSent(r);
      toast.info(`OTP sent: ${r.devOtp}`, 9000);
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  const verifyOtp = async (e) => {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      const r = await api('/auth/otp/verify', { method: 'POST', body: { identifier: form.email, otp } });
      setToken(r.token);
      await refresh();
      toast.success(`Welcome back, ${r.user.name.split(' ')[0]}!`);
      nav(next, { replace: true });
    } catch (x) { setErr(x.message); }
    setBusy(false);
  };
  return (
    <div className="auth-wrap">
      <div className="auth-art">
        <Img src={hero('auth', 1600)} alt="" />
        <span className="eyebrow" >Membership</span>
        <h2>Privileged rates, <em>quietly</em> rewarded.</h2>
        <div className="col small" style={{ color: 'var(--ink-2)' }}>
          {['Up to 25% off on hotels', '1 reward point for every ₹100 spent', 'Instant refunds to wallet', 'Saved travellers & cards for 1-tap checkout'].map((x) => <span key={x} className="row gap-sm"><Sparkles size={14} color="var(--brand)" /> {x}</span>)}
        </div>
      </div>
      <div className="auth-form">
        <div className="card">
          <div className="mb"><Logo /></div>
          <h2 style={{ marginBottom: 4 }}>{mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Forgot password?'}</h2>
          <p className="muted small">{mode === 'login' ? 'Log in to manage trips and check out faster.' : mode === 'signup' ? 'Join free and get ₹500 in your wallet.' : 'We’ll email you a reset link.'}</p>
          {err && <div className="alert alert-error small mb">{err}</div>}
          {mode === 'login' && (
            <div className="tabs" style={{ marginBottom: 16 }}>
              <button className={!otpMode ? 'active' : ''} onClick={() => { setOtpMode(false); setErr(''); }}><KeyRound size={14} /> Password</button>
              <button className={otpMode ? 'active' : ''} onClick={() => { setOtpMode(true); setErr(''); }}><MessageSquare size={14} /> OTP</button>
            </div>
          )}
          {mode === 'login' && otpMode ? (
            !otpSent ? (
              <form onSubmit={requestOtp} className="col">
                <Field label="Email or mobile number"><input className="input" value={form.email} onChange={set('email')} placeholder="you@email.com or 98XXXXXXXX" required /></Field>
                <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <Spinner /> : 'Send OTP'}</button>
              </form>
            ) : (
              <form onSubmit={verifyOtp} className="col">
                <div className="alert alert-info small">OTP sent to {otpSent.channel}. <button type="button" className="link" onClick={() => setOtpSent(null)}>Change</button></div>
                <Field label="Enter 6-digit OTP"><input className="input" inputMode="numeric" maxLength={6} style={{ letterSpacing: '.5em', fontSize: 20, fontWeight: 800, textAlign: 'center' }} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))} autoFocus /></Field>
                <button className="btn btn-primary btn-lg btn-block" disabled={busy || otp.length !== 6}>{busy ? <Spinner /> : 'Verify & log in'}</button>
                <button type="button" className="link small" onClick={requestOtp}>Resend OTP</button>
              </form>
            )
          ) : (
          <form onSubmit={submit} className="col">
            {mode === 'signup' && <Field label="Full name"><div className="row gap-sm input" style={{ padding: '0 12px' }}><User size={16} color="#9aa2b6" /><input style={{ border: 0, outline: 0, padding: '11px 0', flex: 1, minWidth: 0 }} value={form.name} onChange={set('name')} required /></div></Field>}
            <Field label="Email"><div className="row gap-sm input" style={{ padding: '0 12px' }}><Mail size={16} color="#9aa2b6" /><input type="email" style={{ border: 0, outline: 0, padding: '11px 0', flex: 1, minWidth: 0 }} value={form.email} onChange={set('email')} required autoComplete="email" /></div></Field>
            {mode === 'signup' && <Field label="Mobile number"><div className="row gap-sm input" style={{ padding: '0 12px' }}><Phone size={16} color="#9aa2b6" /><span className="small muted">+91</span><input inputMode="numeric" maxLength={10} style={{ border: 0, outline: 0, padding: '11px 0', flex: 1, minWidth: 0 }} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '') })} required /></div></Field>}
            {mode !== 'forgot' && (
              <Field label="Password"><div className="row gap-sm input" style={{ padding: '0 12px' }}><Lock size={16} color="#9aa2b6" /><input type={show ? 'text' : 'password'} style={{ border: 0, outline: 0, padding: '11px 0', flex: 1, minWidth: 0 }} value={form.password} onChange={set('password')} required minLength={6} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /><button type="button" style={{ background: 'none', border: 0 }} onClick={() => setShow(!show)} aria-label="Toggle password">{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></Field>
            )}
            {mode === 'signup' && <Field label="Referral code (optional)"><div className="row gap-sm input" style={{ padding: '0 12px' }}><Gift size={16} color="#9aa2b6" /><input style={{ border: 0, outline: 0, padding: '11px 0', flex: 1, minWidth: 0, textTransform: 'uppercase' }} value={form.referral} onChange={(e) => setForm({ ...form, referral: e.target.value.toUpperCase() })} placeholder="Get ₹250 extra" /></div></Field>}
            {mode === 'login' && <div className="right"><Link to="/forgot" className="link small">Forgot password?</Link></div>}
            <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? <Spinner /> : mode === 'login' ? 'Log in' : mode === 'signup' ? 'Create account' : 'Send reset link'}</button>
          </form>
          )}
          {mode === 'login' && (
            <div className="traveller-box mt small">
              <b>Demo accounts</b>
              <div className="row wrap gap-sm mt" style={{ marginTop: 8 }}>
                <button className="chip" onClick={() => demo('demo@plandestination.com', 'demo1234')}>Traveller · demo1234</button>
                <button className="chip" onClick={() => demo('admin@plandestination.com', 'admin1234')}>Admin · admin1234</button>
              </div>
            </div>
          )}
          <p className="small center mt">
            {mode === 'login' ? <>New here? <Link className="link" to={`/signup?next=${encodeURIComponent(next)}`}>Create an account</Link></> : <>Already a member? <Link className="link" to={`/login?next=${encodeURIComponent(next)}`}>Log in</Link></>}
          </p>
        </div>
      </div>
    </div>
  );
}
