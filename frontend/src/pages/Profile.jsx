import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import {
  User, Mail, Phone, MapPin, CreditCard, Shield, Settings, Save, X,
  Edit2, Calendar, Globe, Bell, Plane, XCircle, Award, Lock,
  FileText, Home, DollarSign, Eye, EyeOff, AlertCircle, CheckCircle,
  ChevronRight, Star, ChevronDown,
} from 'lucide-react';

const API = 'http://localhost:5000';

const TABS = [
  { id:'personal',       label:'Personal',      icon:User },
  { id:'contact',        label:'Contact',       icon:MapPin },
  { id:'identification', label:'ID & Docs',     icon:FileText },
  { id:'preferences',    label:'Preferences',   icon:Settings },
  { id:'payment',        label:'Payment',       icon:CreditCard },
  { id:'loyalty',        label:'Loyalty',       icon:Award },
  { id:'account',        label:'Settings',      icon:Lock },
  { id:'bookings',       label:'Bookings',      icon:Plane },
];

/* ── Toast ─────────────────────────────────────────────────────── */
function Toast({ msg, onClose }) {
  useEffect(() => {
    if (msg) { const t = setTimeout(onClose, 3000); return () => clearTimeout(t); }
  }, [msg]);
  if (!msg) return null;
  return (
    <div style={{
      position:'fixed', bottom:'28px', right:'28px', zIndex:9999,
      background:'rgba(240,253,250,0.97)', border:'1px solid rgba(45,212,191,0.4)',
      color:'#134e4a', padding:'13px 20px', borderRadius:'11px',
      fontSize:'0.9rem', fontWeight:600, display:'flex', alignItems:'center', gap:'9px',
      boxShadow:'0 4px 20px rgba(13,148,136,0.18)',
    }}>
      <CheckCircle size={17} color="#0d9488"/> {msg}
      <button onClick={onClose} style={{ background:'none', border:'none', color:'#5f9ea0', cursor:'pointer', marginLeft:'4px', display:'flex' }}>
        <X size={14}/>
      </button>
    </div>
  );
}

/* ── ErrBox ────────────────────────────────────────────────────── */
function ErrBox({ msg, onClose }) {
  if (!msg) return null;
  return (
    <div style={{
      display:'flex', alignItems:'flex-start', gap:'10px',
      padding:'11px 14px', background:'rgba(254,242,242,0.85)',
      border:'1px solid rgba(252,165,165,0.4)', color:'#dc2626',
      borderRadius:'9px', fontSize:'0.875rem', marginBottom:'18px',
    }}>
      <AlertCircle size={15} style={{ flexShrink:0, marginTop:'1px' }}/>
      <span style={{ flex:1 }}>{msg}</span>
      {onClose && <button onClick={onClose} style={{ background:'none', border:'none', color:'inherit', cursor:'pointer', display:'flex' }}><X size={14}/></button>}
    </div>
  );
}

/* ── FieldRow ──────────────────────────────────────────────────── */
function FieldRow({ label, value, icon: Icon }) {
  return (
    <div style={{ marginBottom:'14px' }}>
      <p style={{ fontSize:'0.73rem', color:'#5f9ea0', marginBottom:'3px', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 3px' }}>{label}</p>
      <div style={{ display:'flex', alignItems:'center', gap:'7px' }}>
        {Icon && <Icon size={14} color="#0d9488"/>}
        <p style={{ fontWeight:500, color:'#134e4a', margin:0, fontSize:'0.93rem' }}>
          {value || <span style={{ color:'#94b4b2', fontStyle:'italic', fontWeight:400 }}>Not set</span>}
        </p>
      </div>
    </div>
  );
}

/* ── FG / Sel ──────────────────────────────────────────────────── */
function FG({ label, children }) {
  return (
    <div className="fg">
      <label>{label}</label>
      {children}
    </div>
  );
}

function Sel({ name, value, onChange, options, placeholder }) {
  return (
    <div style={{ position:'relative' }}>
      <select name={name} value={value} onChange={onChange}>
        {placeholder && <option value="">{placeholder}</option>}
        {options.map(o => {
          const val = o.value !== undefined ? o.value : o;
          const lbl = o.label !== undefined ? o.label : o;
          return <option key={val} value={val}>{lbl}</option>;
        })}
      </select>
      <ChevronDown size={15} style={{ position:'absolute', right:'13px', top:'50%', transform:'translateY(-50%)', color:'#5f9ea0', pointerEvents:'none' }}/>
    </div>
  );
}

/* ── SecHeader ─────────────────────────────────────────────────── */
function SecHeader({ icon: Icon, title, onEdit, editing, onCancel }) {
  return (
    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'22px' }}>
      <h3 style={{ display:'flex', alignItems:'center', gap:'9px', margin:0, color:'#134e4a', fontSize:'1.05rem' }}>
        <span style={{ background:'rgba(13,148,136,0.09)', padding:'7px', borderRadius:'9px', display:'flex', border:'1px solid rgba(13,148,136,0.1)' }}>
          <Icon size={17} color="#0d9488"/>
        </span>
        {title}
      </h3>
      {onEdit && !editing && (
        <button onClick={onEdit} style={{
          background:'rgba(13,148,136,0.07)', border:'1px solid rgba(13,148,136,0.22)',
          color:'#0d9488', padding:'7px 15px', borderRadius:'8px', cursor:'pointer',
          display:'flex', alignItems:'center', gap:'6px', fontSize:'0.83rem', fontWeight:500, fontFamily:'inherit',
        }}>
          <Edit2 size={13}/> Edit
        </button>
      )}
      {editing && onCancel && (
        <button onClick={onCancel} style={{
          background:'transparent', border:'1px solid rgba(220,38,38,0.3)',
          color:'#dc2626', padding:'7px 15px', borderRadius:'8px', cursor:'pointer',
          display:'flex', alignItems:'center', gap:'6px', fontSize:'0.83rem', fontFamily:'inherit',
        }}>
          <X size={13}/> Cancel
        </button>
      )}
    </div>
  );
}

/* ── SaveBtn ───────────────────────────────────────────────────── */
function SaveBtn({ loading }) {
  return (
    <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop:'6px' }}>
      {loading
        ? <><span className="spin" style={{ width:'14px', height:'14px', border:'2px solid rgba(255,255,255,0.4)', borderTopColor:'white', borderRadius:'50%' }}/> Saving…</>
        : <><Save size={14}/> Save Changes</>}
    </button>
  );
}

/* ══════════════════════════════════════════════════════════════════
   PERSONAL
══════════════════════════════════════════════════════════════════ */
function PersonalSection({ user, onUpdate, onToast }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ first_name:'', last_name:'', email:'', date_of_birth:'', gender:'', nationality:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) setForm({
      first_name:    user.first_name    || '',
      last_name:     user.last_name     || '',
      email:         user.email         || '',
      date_of_birth: user.date_of_birth || '',
      gender:        user.gender        || '',
      nationality:   user.nationality   || '',
    });
  }, [user]);

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${user.user_id}`, form);
      setForm(f => ({ ...f, ...data }));
      onUpdate(data);
      setEditing(false);
      onToast('Personal details saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={User} title="Personal Details" onEdit={() => setEditing(true)} editing={editing} onCancel={() => { setEditing(false); setError(''); }}/>
      <ErrBox msg={error} onClose={() => setError('')}/>
      {!editing ? (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 24px' }}>
          <FieldRow label="First Name"    value={form.first_name}/>
          <FieldRow label="Last Name"     value={form.last_name}/>
          <FieldRow label="Email"         value={form.email}         icon={Mail}/>
          <FieldRow label="Date of Birth" value={form.date_of_birth} icon={Calendar}/>
          <FieldRow label="Gender"        value={form.gender}/>
          <FieldRow label="Nationality"   value={form.nationality}   icon={Globe}/>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="fade-in">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="First Name"><input name="first_name" value={form.first_name} onChange={onChange} required/></FG>
            <FG label="Last Name"> <input name="last_name"  value={form.last_name}  onChange={onChange}/></FG>
            <FG label="Email">     <input type="email" name="email" value={form.email} onChange={onChange} required/></FG>
            <FG label="Date of Birth"><input type="date" name="date_of_birth" value={form.date_of_birth} onChange={onChange}/></FG>
            <FG label="Gender">
              <Sel name="gender" value={form.gender} onChange={onChange} placeholder="Select gender"
                options={['Male','Female','Non-binary','Prefer not to say']}/>
            </FG>
            <FG label="Nationality"><input name="nationality" value={form.nationality} onChange={onChange} placeholder="e.g. Indian"/></FG>
          </div>
          <SaveBtn loading={loading}/>
        </form>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   CONTACT
══════════════════════════════════════════════════════════════════ */
function ContactSection({ userId, contact, onUpdate, onToast }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ phone_number:'', alternate_phone:'', address_line1:'', city:'', state:'', country:'', zip_code:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (contact) setForm({
      phone_number:    contact.phone_number    || '',
      alternate_phone: contact.alternate_phone || '',
      address_line1:   contact.address_line1   || '',
      city:            contact.city            || '',
      state:           contact.state           || '',
      country:         contact.country         || '',
      zip_code:        contact.zip_code        || '',
    });
  }, [contact]);

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${userId}/contact`, form);
      setForm(f => ({ ...f, ...data }));
      onUpdate(data);
      setEditing(false);
      onToast('Contact information saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={MapPin} title="Contact Information" onEdit={() => setEditing(true)} editing={editing} onCancel={() => { setEditing(false); setError(''); }}/>
      <ErrBox msg={error} onClose={() => setError('')}/>
      {!editing ? (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 24px' }}>
          <FieldRow label="Mobile Number"   value={form.phone_number}    icon={Phone}/>
          <FieldRow label="Alternate Phone" value={form.alternate_phone} icon={Phone}/>
          <FieldRow label="Address"         value={form.address_line1}   icon={Home}/>
          <FieldRow label="City"            value={form.city}/>
          <FieldRow label="State"           value={form.state}/>
          <FieldRow label="Country"         value={form.country}         icon={Globe}/>
          <FieldRow label="Postal Code"     value={form.zip_code}/>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="fade-in">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="Mobile Number">   <input name="phone_number"    value={form.phone_number}    onChange={onChange} placeholder="+91 XXXXX XXXXX"/></FG>
            <FG label="Alternate Phone"> <input name="alternate_phone" value={form.alternate_phone} onChange={onChange} placeholder="+91 XXXXX XXXXX"/></FG>
          </div>
          <FG label="Address"><input name="address_line1" value={form.address_line1} onChange={onChange} placeholder="Street address"/></FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="City">        <input name="city"     value={form.city}     onChange={onChange}/></FG>
            <FG label="State">       <input name="state"    value={form.state}    onChange={onChange}/></FG>
            <FG label="Country">     <input name="country"  value={form.country}  onChange={onChange}/></FG>
            <FG label="Postal Code"> <input name="zip_code" value={form.zip_code} onChange={onChange}/></FG>
          </div>
          <SaveBtn loading={loading}/>
        </form>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   IDENTIFICATION
══════════════════════════════════════════════════════════════════ */
function IDSection({ userId, identification, onUpdate, onToast }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ id_type:'', id_number:'', expiry_date:'', issuing_country:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (identification) setForm({
      id_type:         identification.id_type         || '',
      id_number:       identification.id_number       || '',
      expiry_date:     identification.expiry_date     || '',
      issuing_country: identification.issuing_country || '',
    });
  }, [identification]);

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${userId}/identification`, form);
      setForm(f => ({ ...f, ...data }));
      onUpdate(data);
      setEditing(false);
      onToast('ID & Documents saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={FileText} title="ID & Documents" onEdit={() => setEditing(true)} editing={editing} onCancel={() => { setEditing(false); setError(''); }}/>
      <ErrBox msg={error} onClose={() => setError('')}/>
      {!editing ? (
        <div style={{ background:'rgba(204,251,241,0.35)', border:'1px solid rgba(45,212,191,0.3)', borderRadius:'12px', padding:'18px' }}>
          <div style={{ display:'inline-block', background:'rgba(13,148,136,0.1)', border:'1px solid rgba(13,148,136,0.18)', color:'#0d9488', padding:'4px 12px', borderRadius:'100px', fontSize:'0.8rem', fontWeight:600, marginBottom:'14px' }}>
            🛂 {form.id_type || 'No ID saved'}
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 24px' }}>
            <FieldRow label="ID Type"         value={form.id_type}/>
            <FieldRow label="ID Number"       value={form.id_number ? '•••• ' + form.id_number.slice(-4) : null}/>
            <FieldRow label="Expiry Date"     value={form.expiry_date}/>
            <FieldRow label="Issuing Country" value={form.issuing_country}/>
          </div>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="fade-in">
          <FG label="ID Type">
            <Sel name="id_type" value={form.id_type} onChange={onChange} placeholder="Select ID type"
              options={['Passport','Aadhaar Card','Driving License','Voter ID','PAN Card','National ID']}/>
          </FG>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="ID Number">   <input name="id_number"       value={form.id_number}       onChange={onChange} required/></FG>
            <FG label="Expiry Date"> <input type="date" name="expiry_date" value={form.expiry_date} onChange={onChange}/></FG>
          </div>
          <FG label="Issuing Country"><input name="issuing_country" value={form.issuing_country} onChange={onChange} placeholder="e.g. India"/></FG>
          <SaveBtn loading={loading}/>
        </form>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   PREFERENCES
══════════════════════════════════════════════════════════════════ */
function PreferencesSection({ userId, preferences, onUpdate, onToast }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ preferred_room_type:'', bed_preference:'', smoking_preference:'', floor_preference:'', view_preference:'', meal_preference:'', special_assistance:false });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (preferences) setForm({
      preferred_room_type: preferences.preferred_room_type || '',
      bed_preference:      preferences.bed_preference      || '',
      smoking_preference:  preferences.smoking_preference  || '',
      floor_preference:    preferences.floor_preference    || '',
      view_preference:     preferences.view_preference     || '',
      meal_preference:     preferences.meal_preference     || '',
      special_assistance:  preferences.special_assistance  || false,
    });
  }, [preferences]);

  const onChange = e => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(p => ({ ...p, [e.target.name]: val }));
  };

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${userId}/preferences`, form);
      setForm(f => ({ ...f, ...data }));
      onUpdate(data);
      setEditing(false);
      onToast('Preferences saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  function Badge({ label, value }) {
    return (
      <div style={{ background:'rgba(204,251,241,0.35)', border:'1px solid rgba(45,212,191,0.25)', borderRadius:'9px', padding:'11px 14px' }}>
        <p style={{ fontSize:'0.72rem', color:'#5f9ea0', marginBottom:'3px', textTransform:'uppercase', letterSpacing:'0.05em', margin:'0 0 3px' }}>{label}</p>
        <p style={{ fontWeight:500, color: value ? '#134e4a' : '#94b4b2', margin:0, fontStyle: value ? 'normal' : 'italic', fontSize:'0.9rem' }}>
          {value || 'Not set'}
        </p>
      </div>
    );
  }

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={Settings} title="Booking Preferences" onEdit={() => setEditing(true)} editing={editing} onCancel={() => { setEditing(false); setError(''); }}/>
      <ErrBox msg={error} onClose={() => setError('')}/>
      {!editing ? (
        <div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:'10px', marginBottom:'14px' }}>
            <Badge label="Room Type"      value={form.preferred_room_type}/>
            <Badge label="Bed Preference" value={form.bed_preference}/>
            <Badge label="Smoking"        value={form.smoking_preference}/>
            <Badge label="Floor"          value={form.floor_preference}/>
            <Badge label="View"           value={form.view_preference}/>
            <Badge label="Meal"           value={form.meal_preference}/>
          </div>
          {form.special_assistance && (
            <div style={{ display:'flex', alignItems:'center', gap:'7px', color:'#0d9488', fontSize:'0.875rem' }}>
              <CheckCircle size={15}/> Special assistance requested
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={onSubmit} className="fade-in">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="Room Type">
              <Sel name="preferred_room_type" value={form.preferred_room_type} onChange={onChange} placeholder="Select room type"
                options={['Standard','Deluxe','Suite','Executive']}/>
            </FG>
            <FG label="Bed Preference">
              <Sel name="bed_preference" value={form.bed_preference} onChange={onChange} placeholder="Select bed type"
                options={['Single','Double','Twin','King','Queen']}/>
            </FG>
            <FG label="Smoking">
              <Sel name="smoking_preference" value={form.smoking_preference} onChange={onChange} placeholder="Select preference"
                options={['Non-Smoking','Smoking']}/>
            </FG>
            <FG label="Floor Preference">
              <Sel name="floor_preference" value={form.floor_preference} onChange={onChange} placeholder="Any floor"
                options={[{value:'Low Floor',label:'Low (1–5)'},{value:'Mid Floor',label:'Mid (6–15)'},{value:'High Floor',label:'High (16+)'}]}/>
            </FG>
            <FG label="View Preference">
              <Sel name="view_preference" value={form.view_preference} onChange={onChange} placeholder="Any view"
                options={['City View','Pool View','Garden View','Sea View']}/>
            </FG>
            <FG label="Meal Preference">
              <Sel name="meal_preference" value={form.meal_preference} onChange={onChange} placeholder="No preference"
                options={['No Preference','Vegetarian','Vegan','Gluten-Free','Halal']}/>
            </FG>
          </div>
          <label style={{ display:'flex', alignItems:'center', gap:'9px', cursor:'pointer', marginBottom:'18px', fontSize:'0.9rem', color:'#5f9ea0' }}>
            <input type="checkbox" name="special_assistance" checked={form.special_assistance} onChange={onChange} style={{ width:'auto', accentColor:'#0d9488' }}/>
            Request Special Assistance
          </label>
          <SaveBtn loading={loading}/>
        </form>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   PAYMENT
══════════════════════════════════════════════════════════════════ */
function PaymentSection({ userId, payment, onUpdate, onToast }) {
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ card_type:'', last_four_digits:'', expiry_month:'', expiry_year:'', billing_address:'', preferred_payment_method:'' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (payment) setForm({
      card_type:                payment.card_type                || '',
      last_four_digits:         payment.last_four_digits         || '',
      expiry_month:             payment.expiry_month             || '',
      expiry_year:              payment.expiry_year              || '',
      billing_address:          payment.billing_address          || '',
      preferred_payment_method: payment.preferred_payment_method || '',
    });
  }, [payment]);

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${userId}/payment`, form);
      setForm(f => ({ ...f, ...data }));
      onUpdate(data);
      setEditing(false);
      onToast('Payment information saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  const cardBg = { Visa:'#1a1f71', Mastercard:'#7f1d1d', 'American Express':'#0c2a4a', RuPay:'#7c2d12' };

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={CreditCard} title="Payment Information" onEdit={() => setEditing(true)} editing={editing} onCancel={() => { setEditing(false); setError(''); }}/>
      <ErrBox msg={error} onClose={() => setError('')}/>
      {!editing ? (
        <div>
          {form.card_type && form.last_four_digits ? (
            <div style={{
              background:`linear-gradient(135deg,${cardBg[form.card_type]||'#0d9488'},#0891b2)`,
              borderRadius:'14px', padding:'22px', marginBottom:'22px', maxWidth:'340px',
              border:'1px solid rgba(255,255,255,0.15)', boxShadow:'0 8px 24px rgba(13,148,136,0.25)',
            }}>
              <p style={{ fontSize:'0.72rem', color:'rgba(255,255,255,0.7)', marginBottom:'18px', textTransform:'uppercase', letterSpacing:'2px', margin:'0 0 18px' }}>{form.card_type}</p>
              <p style={{ fontFamily:'monospace', fontSize:'1.1rem', letterSpacing:'4px', color:'white', margin:'0 0 18px' }}>
                •••• •••• •••• {form.last_four_digits}
              </p>
              <p style={{ fontSize:'0.8rem', color:'rgba(255,255,255,0.8)', margin:0 }}>
                Expires {form.expiry_month}/{form.expiry_year}
              </p>
            </div>
          ) : (
            <div style={{ textAlign:'center', padding:'28px', color:'#5f9ea0', border:'2px dashed rgba(13,148,136,0.18)', borderRadius:'12px', marginBottom:'20px' }}>
              <CreditCard size={34} style={{ marginBottom:'8px', opacity:0.35 }}/><p style={{ margin:0 }}>No card saved yet</p>
            </div>
          )}
          <FieldRow label="Preferred Method" value={form.preferred_payment_method} icon={DollarSign}/>
          <FieldRow label="Billing Address"  value={form.billing_address}          icon={MapPin}/>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="fade-in">
          <div style={{ display:'flex', gap:'8px', alignItems:'flex-start', padding:'11px 14px', background:'rgba(254,249,195,0.6)', border:'1px solid rgba(234,179,8,0.3)', borderRadius:'9px', marginBottom:'18px' }}>
            <Shield size={15} color="#d97706" style={{ marginTop:'2px', flexShrink:0 }}/>
            <p style={{ fontSize:'0.84rem', color:'#92400e', margin:0 }}>Only card type and last 4 digits are stored. Full card numbers are never saved.</p>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <FG label="Card Type">
              <Sel name="card_type" value={form.card_type} onChange={onChange} placeholder="Select card type"
                options={['Visa','Mastercard','American Express','RuPay']}/>
            </FG>
            <FG label="Last 4 Digits"><input name="last_four_digits" value={form.last_four_digits} onChange={onChange} maxLength={4} placeholder="1234"/></FG>
            <FG label="Expiry Month"><input name="expiry_month" type="number" value={form.expiry_month} onChange={onChange} min={1} max={12} placeholder="MM"/></FG>
            <FG label="Expiry Year"> <input name="expiry_year"  type="number" value={form.expiry_year}  onChange={onChange} placeholder="YYYY"/></FG>
          </div>
          <FG label="Preferred Payment Method">
            <Sel name="preferred_payment_method" value={form.preferred_payment_method} onChange={onChange} placeholder="Select method"
              options={['Credit Card','Debit Card','UPI','Net Banking','Wallet']}/>
          </FG>
          <FG label="Billing Address">
            <textarea name="billing_address" value={form.billing_address} onChange={onChange} rows={3} style={{ resize:'vertical' }}/>
          </FG>
          <SaveBtn loading={loading}/>
        </form>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   LOYALTY
══════════════════════════════════════════════════════════════════ */
function LoyaltySection({ userId, loyalty, onUpdate, onToast }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ membership_number:'', tier_level:'Silver', points_balance:0, corporate_account:'' });
  const tierColor = { Silver:'#94a3b8', Gold:'#f59e0b', Platinum:'#818cf8', Diamond:'#38bdf8' };

  const effectiveUserId = userId || localStorage.getItem('user_id');

  useEffect(() => {
    if (loyalty?.membership_id) {
      setForm({
        membership_number: loyalty.membership_number || '',
        tier_level: loyalty.tier_level || 'Silver',
        points_balance: loyalty.points_balance ?? 0,
        corporate_account: loyalty.corporate_account || '',
      });
    }
  }, [loyalty]);

  async function handleJoin() {
    if (!effectiveUserId) {
      setError('No user logged in.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      // Send an explicit empty JSON object so the backend
      // receives proper application/json content (avoids HTTP 415).
      const { data } = await axios.post(`${API}/users/${effectiveUserId}/loyalty`, {});
      onUpdate?.(data);
      onToast?.('Joined Airhub Rewards! ✅');
    } catch (err) {
      console.error('Join loyalty failed', err);
      const msg = err.response?.data?.error
        || (err.response ? `HTTP ${err.response.status}` : err.message)
        || 'Failed to join loyalty.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  if (!loyalty?.membership_id) return (
    <div className="glass" style={{ padding:'28px', textAlign:'center' }}>
      <SecHeader icon={Award} title="Loyalty & Membership"/>
      {error && <ErrBox msg={error} onClose={() => setError('')}/>}
      <div style={{ padding:'30px 20px' }}>
        <Star size={46} style={{ color:'#5f9ea0', marginBottom:'14px', opacity:0.35 }}/>
        <h4 style={{ color:'#134e4a', marginBottom:'8px' }}>No Membership Yet</h4>
        <p style={{ color:'#5f9ea0', marginBottom:'22px' }}>Join Airhub Rewards to earn points on every booking.</p>
        <button className="btn-primary" onClick={handleJoin} disabled={loading}>
          {loading ? 'Joining…' : 'Join Airhub Rewards'}
        </button>
      </div>
    </div>
  );

  const tier = loyalty.tier_level || 'Silver';
  const tc   = tierColor[tier] || '#94a3b8';
  const nextPts = { Silver:5000, Gold:20000, Platinum:50000, Diamond:100000 };
  const pct = Math.min(((loyalty.points_balance||0) / (nextPts[tier]||5000)) * 100, 100);

  async function onSubmit(e) {
    e.preventDefault();
    if (!effectiveUserId) {
      setError('No user logged in.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { data } = await axios.put(`${API}/users/${effectiveUserId}/loyalty`, form);
      onUpdate?.(data);
      onToast?.('Loyalty details updated! ✅');
      setEditing(false);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update loyalty.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={Award} title="Loyalty & Membership"/>
      {error && <ErrBox msg={error} onClose={() => setError('')}/>}
      <div style={{ background:`linear-gradient(135deg,${tc}22,${tc}08)`, border:`1px solid ${tc}44`, borderRadius:'14px', padding:'22px', marginBottom:'22px' }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:'18px' }}>
          <div>
            <p style={{ fontSize:'0.72rem', textTransform:'uppercase', letterSpacing:'0.1em', color:'#5f9ea0', margin:'0 0 3px' }}>Membership ID</p>
            <p style={{ fontFamily:'monospace', fontSize:'1.05rem', color:'#134e4a', margin:0 }}>{form.membership_number}</p>
          </div>
          <span style={{ background:`${tc}33`, border:`1px solid ${tc}66`, color:tc, padding:'4px 13px', borderRadius:'20px', fontSize:'0.84rem', fontWeight:600 }}>{tier}</span>
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'9px' }}>
          <p style={{ fontWeight:700, color:'#134e4a', fontSize:'1.5rem', margin:0 }}>
            {(form.points_balance||0).toLocaleString()} <span style={{ fontSize:'0.9rem', color:'#5f9ea0', fontWeight:400 }}>pts</span>
          </p>
          <p style={{ color:'#5f9ea0', fontSize:'0.84rem', margin:0 }}>{(nextPts[tier]||5000).toLocaleString()} pts to next tier</p>
        </div>
        <div style={{ background:'rgba(167,243,208,0.3)', borderRadius:'100px', height:'7px', overflow:'hidden' }}>
          <div style={{ background:`linear-gradient(90deg,${tc},${tc}99)`, width:`${pct}%`, height:'100%', borderRadius:'100px', transition:'width 1s ease' }}/>
        </div>
      </div>

      {editing ? (
        <form onSubmit={onSubmit} className="fade-in">
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px', marginBottom:'12px' }}>
            <FG label="Membership ID">
              <input
                name="membership_number"
                value={form.membership_number}
                onChange={e => setForm(p => ({ ...p, membership_number: e.target.value }))}
                required
              />
            </FG>
            <FG label="Loyalty Tier">
              <Sel
                name="tier_level"
                value={form.tier_level}
                onChange={e => setForm(p => ({ ...p, tier_level: e.target.value }))}
                options={['Silver','Gold','Platinum','Diamond']}
              />
            </FG>
          </div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px', marginBottom:'12px' }}>
            <FG label="Points Balance">
              <input
                type="number"
                name="points_balance"
                value={form.points_balance}
                onChange={e => setForm(p => ({ ...p, points_balance: Number(e.target.value || 0) }))}
                min={0}
              />
            </FG>
            <FG label="Corporate Account (if applicable)">
              <input
                name="corporate_account"
                value={form.corporate_account}
                onChange={e => setForm(p => ({ ...p, corporate_account: e.target.value }))}
                placeholder="Company name or ID"
              />
            </FG>
          </div>
          <div style={{ display:'flex', gap:'10px' }}>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Saving…' : 'Save Loyalty'}
            </button>
            <button type="button" className="btn-secondary" onClick={() => { setEditing(false); setError(''); setForm({
              membership_number: loyalty.membership_number || '',
              tier_level: loyalty.tier_level || 'Silver',
              points_balance: loyalty.points_balance ?? 0,
              corporate_account: loyalty.corporate_account || '',
            }); }}>
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 24px' }}>
          <FieldRow label="Program" value={loyalty.program_name} icon={Award}/>
          <FieldRow label="Joined"  value={loyalty.joined_date ? new Date(loyalty.joined_date).toLocaleDateString() : null} icon={Calendar}/>
          <FieldRow label="Corporate Account (if applicable)" value={loyalty.corporate_account}/>
          <div style={{ textAlign:'right', gridColumn:'1 / -1', marginTop:'6px' }}>
            <button
              type="button"
              onClick={() => setEditing(true)}
              style={{ background:'rgba(13,148,136,0.07)', border:'1px solid rgba(13,148,136,0.22)', color:'#0d9488', padding:'7px 14px', borderRadius:'8px', cursor:'pointer', fontSize:'0.83rem', fontFamily:'inherit' }}
            >
              Edit Loyalty Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   ACCOUNT SETTINGS
══════════════════════════════════════════════════════════════════ */
function AccountSection({ userId, settings, onUpdate, onToast }) {
  const [editing,  setEditing]  = useState(false);
  const [form,     setForm]     = useState({ receive_promotions:true, receive_booking_updates:true, two_factor_auth_enabled:false, preferred_currency:'INR', preferred_language:'en-IN' });
  const [loading,  setLoading]  = useState(false);
  const [error,    setError]    = useState('');
  const [showPw,   setShowPw]   = useState(false);
  const [pwForm,   setPwForm]   = useState({ current_password:'', new_password:'', confirm_password:'' });
  const [showF,    setShowF]    = useState({});
  const [pwErr,    setPwErr]    = useState('');
  const [pwOk,     setPwOk]     = useState('');

  useEffect(() => {
    if (settings) setForm({
      receive_promotions:      settings.receive_promotions      ?? true,
      receive_booking_updates: settings.receive_booking_updates ?? true,
      two_factor_auth_enabled: settings.two_factor_auth_enabled ?? false,
      preferred_currency:      settings.preferred_currency      || 'INR',
      preferred_language:      settings.preferred_language      || 'en-IN',
    });
  }, [settings]);

  const onChange = e => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm(p => ({ ...p, [e.target.name]: val }));
  };

  async function onSubmit(e) {
    e.preventDefault(); setLoading(true); setError('');
    try {
      const { data } = await axios.put(`${API}/users/${userId}/settings`, form);
      onUpdate(data); setEditing(false); onToast('Settings saved! ✅');
    } catch(err) { setError(err.response?.data?.error || 'Failed to update.'); }
    finally { setLoading(false); }
  }

  async function onPwSubmit(e) {
    e.preventDefault(); setPwErr(''); setPwOk('');
    if (pwForm.new_password !== pwForm.confirm_password) { setPwErr('Passwords do not match.'); return; }
    if (pwForm.new_password.length < 6) { setPwErr('Password must be at least 6 characters.'); return; }
    try {
      await axios.put(`${API}/users/${userId}/password`, { current_password:pwForm.current_password, new_password:pwForm.new_password });
      setPwOk('Password changed successfully!');
      setPwForm({ current_password:'', new_password:'', confirm_password:'' });
      setTimeout(() => { setPwOk(''); setShowPw(false); }, 3000);
    } catch(err) { setPwErr(err.response?.data?.error || 'Failed to change password.'); }
  }

  function Toggle({ name, label, desc }) {
    return (
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'13px 15px', background:'rgba(204,251,241,0.2)', borderRadius:'9px', marginBottom:'8px', border:'1px solid rgba(45,212,191,0.2)' }}>
        <div>
          <p style={{ color:'#134e4a', fontWeight:500, margin:'0 0 2px', fontSize:'0.92rem' }}>{label}</p>
          <p style={{ fontSize:'0.78rem', margin:0, color:'#5f9ea0' }}>{desc}</p>
        </div>
        <label style={{ position:'relative', display:'inline-block', width:'44px', height:'25px', flexShrink:0, cursor: editing ? 'pointer' : 'default' }}>
          <input type="checkbox" name={name} checked={!!form[name]} onChange={onChange} style={{ opacity:0, width:0, height:0 }} disabled={!editing}/>
          <span style={{ position:'absolute', inset:0, background: form[name] ? 'linear-gradient(135deg,#0d9488,#2dd4bf)' : 'rgba(167,243,208,0.4)', borderRadius:'13px', transition:'0.3s' }}>
            <span style={{ position:'absolute', height:'19px', width:'19px', left: form[name] ? '22px' : '3px', bottom:'3px', background:'white', borderRadius:'50%', transition:'0.3s', boxShadow:'0 1px 4px rgba(0,0,0,0.15)' }}/>
          </span>
        </label>
      </div>
    );
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:'18px' }}>
      <div className="glass" style={{ padding:'28px' }}>
        <SecHeader icon={Bell} title="Notifications & Settings" onEdit={() => setEditing(true)} editing={editing} onCancel={() => setEditing(false)}/>
        <ErrBox msg={error} onClose={() => setError('')}/>
        <Toggle name="receive_promotions"      label="Promotional Emails"        desc="Deals, offers and travel inspiration"/>
        <Toggle name="receive_booking_updates" label="Booking Updates"           desc="Confirmations, reminders and changes"/>
        <Toggle name="two_factor_auth_enabled" label="Two-Factor Authentication" desc="Extra security for your account"/>
        {editing ? (
          <form onSubmit={onSubmit} className="fade-in">
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px', marginTop:'14px' }}>
              <FG label="Language">
                <Sel name="preferred_language" value={form.preferred_language} onChange={onChange}
                  options={[{value:'en-IN',label:'English (India)'},{value:'en-US',label:'English (US)'},{value:'hi-IN',label:'Hindi'},{value:'ta-IN',label:'Tamil'},{value:'te-IN',label:'Telugu'}]}/>
              </FG>
              <FG label="Currency">
                <Sel name="preferred_currency" value={form.preferred_currency} onChange={onChange}
                  options={[{value:'INR',label:'INR – Indian Rupee'},{value:'USD',label:'USD – US Dollar'},{value:'EUR',label:'EUR – Euro'},{value:'GBP',label:'GBP – British Pound'},{value:'AED',label:'AED – UAE Dirham'}]}/>
              </FG>
            </div>
            <SaveBtn loading={loading}/>
          </form>
        ) : (
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'4px 24px', marginTop:'14px' }}>
            <FieldRow label="Language" value={settings?.preferred_language}/>
            <FieldRow label="Currency" value={settings?.preferred_currency} icon={DollarSign}/>
          </div>
        )}
      </div>

      {/* Password */}
      <div className="glass" style={{ padding:'28px' }}>
        <SecHeader icon={Lock} title="Password & Security"/>
        {!showPw ? (
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'14px 16px', background:'rgba(204,251,241,0.2)', border:'1px solid rgba(45,212,191,0.2)', borderRadius:'9px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:'11px' }}>
              <Lock size={17} color="#5f9ea0"/>
              <div>
                <p style={{ color:'#134e4a', fontWeight:500, margin:'0 0 2px', fontSize:'0.92rem' }}>Password</p>
                <p style={{ fontSize:'0.78rem', margin:0, color:'#5f9ea0' }}>Protect your account with a strong password</p>
              </div>
            </div>
            <button onClick={() => setShowPw(true)} style={{ background:'rgba(13,148,136,0.07)', border:'1px solid rgba(13,148,136,0.22)', color:'#0d9488', padding:'7px 14px', borderRadius:'8px', cursor:'pointer', fontSize:'0.83rem', fontFamily:'inherit' }}>
              Change Password
            </button>
          </div>
        ) : (
          <form onSubmit={onPwSubmit} className="fade-in">
            {pwErr && <ErrBox msg={pwErr} onClose={() => setPwErr('')}/>}
            {pwOk  && (
              <div style={{ display:'flex', alignItems:'center', gap:'9px', padding:'11px 14px', background:'rgba(236,253,245,0.8)', border:'1px solid rgba(110,231,183,0.4)', color:'#065f46', borderRadius:'9px', marginBottom:'16px', fontSize:'0.88rem' }}>
                <CheckCircle size={15}/>{pwOk}
              </div>
            )}
            {['current_password','new_password','confirm_password'].map(name => (
              <div key={name} style={{ position:'relative', marginBottom:'14px' }}>
                <input type={showF[name] ? 'text' : 'password'} value={pwForm[name]}
                  onChange={e => setPwForm(p => ({ ...p, [name]: e.target.value }))}
                  placeholder={name === 'current_password' ? 'Current password' : name === 'new_password' ? 'New password (min 6)' : 'Confirm new password'}
                  required style={{ paddingRight:'46px' }}/>
                <button type="button" onClick={() => setShowF(p => ({ ...p, [name]: !p[name] }))}
                  style={{ position:'absolute', right:'13px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#5f9ea0', cursor:'pointer', display:'flex' }}>
                  {showF[name] ? <EyeOff size={17}/> : <Eye size={17}/>}
                </button>
              </div>
            ))}
            <div style={{ display:'flex', gap:'10px' }}>
              <button type="submit" className="btn-primary"><Lock size={14}/> Update Password</button>
              <button type="button" className="btn-secondary" onClick={() => { setShowPw(false); setPwErr(''); }}>Cancel</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   BOOKINGS
══════════════════════════════════════════════════════════════════ */
function BookingsSection({ bookings, cancellations, loading }) {
  const [tab, setTab] = useState('upcoming');
  const now      = new Date();
  const upcoming = bookings.filter(b => new Date(b.departure_date) > now && b.status !== 'CANCELLED');
  const past     = bookings.filter(b => new Date(b.departure_date) <= now && b.status !== 'CANCELLED');
  const statusColor = { CONFIRMED:'#059669', CANCELLED:'#dc2626', PENDING:'#d97706', COMPLETED:'#0d9488' };

  function BookingCard({ b }) {
    const sc = statusColor[b.status] || '#5f9ea0';
    return (
      <div style={{ background:'rgba(255,255,255,0.75)', border:'1px solid rgba(167,243,208,0.5)', borderRadius:'11px', padding:'16px 18px', display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'10px' }}>
        <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
          <div style={{ background:'rgba(13,148,136,0.09)', padding:'9px', borderRadius:'9px', border:'1px solid rgba(167,243,208,0.5)' }}>
            <Plane size={19} color="#0d9488"/>
          </div>
          <div>
            <p style={{ color:'#134e4a', fontWeight:600, margin:'0 0 3px', fontSize:'0.93rem' }}>{b.departure_airport} → {b.arrival_airport}</p>
            <p style={{ fontSize:'0.78rem', margin:0, color:'#5f9ea0' }}>{new Date(b.departure_date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}</p>
          </div>
        </div>
        <div style={{ textAlign:'right' }}>
          <span style={{ background:`${sc}15`, border:`1px solid ${sc}33`, color:sc, padding:'3px 10px', borderRadius:'100px', fontSize:'0.76rem', fontWeight:700, display:'block', marginBottom:'4px' }}>{b.status}</span>
          <p style={{ fontSize:'0.78rem', color:'#5f9ea0', margin:0 }}>₹{b.total_amount?.toLocaleString()}</p>
        </div>
      </div>
    );
  }

  const allTabs = [['upcoming','Upcoming',upcoming],['past','Past',past],['cancellations','Cancellations',cancellations]];

  return (
    <div className="glass" style={{ padding:'28px' }}>
      <SecHeader icon={Plane} title="My Bookings"/>
      <div style={{ display:'flex', gap:'8px', marginBottom:'20px', flexWrap:'wrap' }}>
        {allTabs.map(([id, label, list]) => (
          <button key={id} onClick={() => setTab(id)} style={{
            background: tab===id ? 'linear-gradient(135deg,#0d9488,#2dd4bf)' : 'rgba(255,255,255,0.65)',
            border: tab===id ? 'none' : '1px solid rgba(167,243,208,0.5)',
            color: tab===id ? '#fff' : '#5f9ea0',
            padding:'7px 16px', borderRadius:'8px', cursor:'pointer',
            fontSize:'0.84rem', fontWeight: tab===id ? 700 : 500,
            fontFamily:'inherit', display:'flex', alignItems:'center', gap:'6px',
          }}>
            {label}
            <span style={{ background: tab===id ? 'rgba(255,255,255,0.25)' : 'rgba(13,148,136,0.1)', color: tab===id ? '#fff' : '#0d9488', borderRadius:'100px', padding:'1px 7px', fontSize:'0.75rem', fontWeight:700 }}>{list.length}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div style={{ textAlign:'center', padding:'40px' }}>
          <span className="spin" style={{ width:'28px', height:'28px', border:'3px solid rgba(13,148,136,0.2)', borderTopColor:'#0d9488', borderRadius:'50%', display:'inline-block' }}/>
        </div>
      ) : (
        <>
          {tab==='upcoming'      && (upcoming.length     ? upcoming.map(b     => <BookingCard key={b.booking_id}        b={b}/>)    : <Empty text="No upcoming bookings"/>)}
          {tab==='past'          && (past.length         ? past.map(b         => <BookingCard key={b.booking_id}        b={b}/>)    : <Empty text="No past bookings"/>)}
          {tab==='cancellations' && (cancellations.length
            ? cancellations.map(c => (
                <div key={c.cancellation_id} style={{ background:'rgba(254,242,242,0.6)', border:'1px solid rgba(252,165,165,0.3)', borderRadius:'11px', padding:'16px 18px', marginBottom:'10px', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:'14px' }}>
                    <XCircle size={20} color="#dc2626" style={{ flexShrink:0 }}/>
                    <div>
                      <p style={{ color:'#134e4a', fontWeight:600, margin:'0 0 3px', fontSize:'0.93rem' }}>Booking #{c.booking_id}</p>
                      <p style={{ fontSize:'0.78rem', margin:0, color:'#5f9ea0' }}>Cancelled · {c.cancellation_reason || 'No reason given'}</p>
                    </div>
                  </div>
                  <div style={{ textAlign:'right' }}>
                    <p style={{ color:'#059669', fontWeight:600, margin:'0 0 2px', fontSize:'0.9rem' }}>₹{c.refund_amount?.toLocaleString()} refunded</p>
                    <p style={{ fontSize:'0.76rem', color:'#5f9ea0', margin:0 }}>{c.refund_status}</p>
                  </div>
                </div>
              ))
            : <Empty text="No cancellations"/>
          )}
        </>
      )}
    </div>
  );
}

function Empty({ text }) {
  return (
    <div style={{ textAlign:'center', padding:'40px', color:'#5f9ea0', border:'2px dashed rgba(13,148,136,0.15)', borderRadius:'12px' }}>
      <Plane size={34} style={{ marginBottom:'10px', opacity:0.3 }}/><p style={{ margin:0 }}>{text}</p>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN PROFILE PAGE
══════════════════════════════════════════════════════════════════ */
export default function Profile() {
  const [activeTab,      setActiveTab]      = useState('personal');
  const [user,           setUser]           = useState(null);
  const [contact,        setContact]        = useState({});
  const [identification, setIdentification] = useState({});
  const [preferences,    setPreferences]    = useState({});
  const [payment,        setPayment]        = useState({});
  const [loyalty,        setLoyalty]        = useState(null);
  const [settings,       setSettings]       = useState({});
  const [bookings,       setBookings]       = useState([]);
  const [cancellations,  setCancellations]  = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [bLoading,       setBLoading]       = useState(false);
  const [globalErr,      setGlobalErr]      = useState('');
  const [toast,          setToast]          = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const uid = localStorage.getItem('user_id');
    if (!uid) { navigate('/login'); return; }
    loadAll(uid);
  }, []);

  async function loadAll(uid) {
    setLoading(true); setGlobalErr('');
    const safe = async fn => { try { return await fn(); } catch { return null; } };
    const [u, c, id, pref, pay, loy, set] = await Promise.all([
      safe(() => axios.get(`${API}/users/${uid}`)),
      safe(() => axios.get(`${API}/users/${uid}/contact`)),
      safe(() => axios.get(`${API}/users/${uid}/identification`)),
      safe(() => axios.get(`${API}/users/${uid}/preferences`)),
      safe(() => axios.get(`${API}/users/${uid}/payment`)),
      safe(() => axios.get(`${API}/users/${uid}/loyalty`)),
      safe(() => axios.get(`${API}/users/${uid}/settings`)),
    ]);
    if (!u) { setGlobalErr('Could not load profile. Is "python app.py" running on port 5000?'); setLoading(false); return; }
    setUser(u.data);
    if (c)    setContact(c.data        || {});
    if (id)   setIdentification(id.data|| {});
    if (pref) setPreferences(pref.data || {});
    if (pay)  setPayment(pay.data      || {});
    if (loy)  setLoyalty(loy.data      || null);
    if (set)  setSettings(set.data     || {});
    setLoading(false);
    setBLoading(true);
    const [bk, cc] = await Promise.all([
      safe(() => axios.get(`${API}/users/${uid}/bookings`)),
      safe(() => axios.get(`${API}/users/${uid}/cancellations`)),
    ]);
    if (bk) setBookings(bk.data      || []);
    if (cc) setCancellations(cc.data || []);
    setBLoading(false);
  }

  const uid = user?.user_id;
  const fields = [user?.first_name, user?.email, contact?.phone_number, contact?.city, identification?.id_number, preferences?.preferred_room_type, payment?.card_type, loyalty?.membership_number];
  const pct = Math.round((fields.filter(Boolean).length / fields.length) * 100);

  /* ── Loading ── */
  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh', flexDirection:'column', gap:'14px' }}>
      <span className="spin" style={{ width:'36px', height:'36px', border:'3px solid rgba(13,148,136,0.2)', borderTopColor:'#0d9488', borderRadius:'50%', display:'inline-block' }}/>
      <p style={{ color:'#5f9ea0', margin:0 }}>Loading your profile…</p>
    </div>
  );

  /* ── Error ── */
  if (globalErr) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'60vh', flexDirection:'column', gap:'14px', textAlign:'center' }}>
      <div style={{ fontSize:'3rem' }}>⚠️</div>
      <h3 style={{ color:'#134e4a' }}>Could not load profile</h3>
      <p style={{ color:'#5f9ea0', maxWidth:'400px' }}>{globalErr}</p>
      <button className="btn-primary" onClick={() => { const uid = localStorage.getItem('user_id'); if (uid) loadAll(uid); }}>
        Retry
      </button>
    </div>
  );

  /* ── Tab renderer ── */
  function renderTab() {
    const p = { onToast: setToast };
    switch (activeTab) {
      case 'personal':       return <PersonalSection       user={user}           onUpdate={d => { setUser(d); localStorage.setItem('first_name', d.first_name); }} {...p}/>;
      case 'contact':        return <ContactSection        userId={uid} contact={contact}               onUpdate={setContact}        {...p}/>;
      case 'identification': return <IDSection             userId={uid} identification={identification} onUpdate={setIdentification} {...p}/>;
      case 'preferences':    return <PreferencesSection    userId={uid} preferences={preferences}       onUpdate={setPreferences}    {...p}/>;
      case 'payment':        return <PaymentSection        userId={uid} payment={payment}               onUpdate={setPayment}        {...p}/>;
      case 'loyalty':        return <LoyaltySection        userId={uid} loyalty={loyalty}               onUpdate={setLoyalty}        {...p}/>;
      case 'account':        return <AccountSection        userId={uid} settings={settings}             onUpdate={setSettings}       {...p}/>;
      case 'bookings':       return <BookingsSection       bookings={bookings} cancellations={cancellations} loading={bLoading}/>;
      default:               return null;
    }
  }

  return (
    <div className="fade-in" style={{ maxWidth:'1080px', margin:'0 auto', paddingBottom:'40px' }}>
      <Toast msg={toast} onClose={() => setToast('')}/>

      {/* ── Header ── */}
      <div className="glass" style={{ padding:'26px 28px', marginBottom:'20px', display:'flex', alignItems:'center', gap:'20px', flexWrap:'wrap' }}>
        <div style={{
          width:'70px', height:'70px', borderRadius:'50%', flexShrink:0,
          background:'linear-gradient(135deg,#0d9488,#2dd4bf)',
          display:'flex', alignItems:'center', justifyContent:'center',
          boxShadow:'0 0 0 4px rgba(167,243,208,0.5),0 4px 16px rgba(13,148,136,0.2)',
        }}>
          <span style={{ fontSize:'1.7rem', fontWeight:800, color:'white' }}>
            {user?.first_name?.charAt(0)}{user?.last_name?.charAt(0)}
          </span>
        </div>
        <div style={{ flex:1, minWidth:'180px' }}>
          <h2 style={{ margin:'0 0 3px', color:'#134e4a' }}>{user?.first_name} {user?.last_name}</h2>
          <p style={{ margin:'0 0 11px', fontSize:'0.87rem', color:'#5f9ea0' }}>
            Member since {new Date(user.created_at).getFullYear()} &nbsp;•&nbsp; {user?.email}
          </p>
          <div style={{ display:'flex', alignItems:'center', gap:'11px' }}>
            <div style={{ width:'180px', background:'rgba(167,243,208,0.3)', borderRadius:'100px', height:'6px' }}>
              <div style={{ background:'linear-gradient(90deg,#0d9488,#2dd4bf)', width:`${pct}%`, height:'100%', borderRadius:'100px', transition:'width 1s ease' }}/>
            </div>
            <span style={{ fontSize:'0.78rem', color:'#5f9ea0', whiteSpace:'nowrap' }}>{pct}% complete</span>
          </div>
        </div>
        {loyalty?.tier_level && (
          <span style={{ background:'rgba(167,243,208,0.4)', border:'1px solid rgba(13,148,136,0.2)', color:'#0d9488', padding:'5px 16px', borderRadius:'100px', fontSize:'0.84rem', fontWeight:700 }}>
            🥈 {loyalty.tier_level} Member
          </span>
        )}
      </div>

      {/* ── Layout ── */}
      <div style={{ display:'grid', gridTemplateColumns:'205px 1fr', gap:'18px', alignItems:'start' }}>

        {/* Sidebar */}
        <div className="glass" style={{ padding:'9px' }}>
          {TABS.map(tab => {
            const Icon   = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
                width:'100%', display:'flex', alignItems:'center', gap:'9px',
                padding:'10px 12px', borderRadius:'9px', cursor:'pointer', marginBottom:'3px',
                background: active ? 'linear-gradient(135deg,rgba(13,148,136,0.1),rgba(45,212,191,0.07))' : 'transparent',
                border: active ? '1px solid rgba(13,148,136,0.22)' : '1px solid transparent',
                color: active ? '#0d9488' : '#5f9ea0',
                fontWeight: active ? 600 : 400, fontSize:'0.86rem',
                transition:'all 0.18s', textAlign:'left', fontFamily:'inherit',
              }}>
                <Icon size={15}/>
                {tab.label}
                {active && <ChevronRight size={13} style={{ marginLeft:'auto' }}/>}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div key={activeTab} className="fade-in">
          {renderTab()}
        </div>
      </div>
    </div>
  );
}