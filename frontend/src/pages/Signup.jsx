import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { UserPlus, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Signup() {
  const [form,    setForm]    = useState({ first_name:'', last_name:'', email:'', password:'' });
  const [showPw,  setShowPw]  = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onChange = e => setForm(p => ({ ...p, [e.target.name]: e.target.value }));

  async function onSubmit(e) {
    e.preventDefault();
    if (form.password.length < 6) { setError('Password must be at least 6 characters.'); return; }
    setError(''); setLoading(true);
    try {
      const { data } = await axios.post('http://127.0.0.1:5000/register', form);
      localStorage.setItem('user_id',    data.user_id);
      localStorage.setItem('first_name', data.first_name);
      navigate('/profile', { replace: true });
    } catch(err) {
      setError(err.code==='ERR_NETWORK'
        ? 'Cannot reach server. Is "python app.py" running on port 5000?'
        : err.response?.data?.error || 'Registration failed. Please try again.');
    } finally { setLoading(false); }
  }

  return (
    <div className="fade-in" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'70vh' }}>
      <div className="glass" style={{ width:'100%', maxWidth:'460px', padding:'42px' }}>
        <div style={{ textAlign:'center', marginBottom:'30px' }}>
          <div style={{ width:'58px', height:'58px', margin:'0 auto 14px', background:'rgba(13,148,136,0.09)', border:'1px solid rgba(13,148,136,0.18)', borderRadius:'15px', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <UserPlus size={26} color="#0d9488"/>
          </div>
          <h2 style={{ color:'#134e4a', marginBottom:'5px' }}>Create Account</h2>
          <p style={{ color:'#5f9ea0', fontSize:'0.88rem' }}>Join Airhub today — it's free</p>
        </div>

        {error && (
          <div style={{ display:'flex', alignItems:'flex-start', gap:'10px', padding:'11px 14px', background:'rgba(254,242,242,0.85)', border:'1px solid rgba(252,165,165,0.4)', color:'#dc2626', borderRadius:'9px', fontSize:'0.875rem', marginBottom:'18px' }}>
            <AlertCircle size={15} style={{ flexShrink:0, marginTop:'1px' }}/>{error}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:'0 14px' }}>
            <div className="fg"><label>First Name</label><input name="first_name" value={form.first_name} onChange={onChange} required placeholder="John" autoComplete="given-name"/></div>
            <div className="fg"><label>Last Name</label> <input name="last_name"  value={form.last_name}  onChange={onChange} required placeholder="Doe"  autoComplete="family-name"/></div>
          </div>
          <div className="fg"><label>Email Address</label><input type="email" name="email" value={form.email} onChange={onChange} required placeholder="john@example.com" autoComplete="email"/></div>
          <div className="fg">
            <label>Password</label>
            <div style={{ position:'relative' }}>
              <input type={showPw?'text':'password'} name="password" value={form.password} onChange={onChange} required placeholder="Min. 6 characters" style={{ paddingRight:'46px' }} autoComplete="new-password"/>
              <button type="button" onClick={()=>setShowPw(!showPw)} style={{ position:'absolute', right:'13px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#5f9ea0', cursor:'pointer', display:'flex' }}>
                {showPw ? <EyeOff size={17}/> : <Eye size={17}/>}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary" style={{ width:'100%', marginTop:'8px' }} disabled={loading}>
            {loading
              ? <><span className="spin" style={{ width:'14px',height:'14px',border:'2px solid rgba(255,255,255,0.4)',borderTopColor:'white',borderRadius:'50%' }}/> Creating account…</>
              : <><UserPlus size={15}/> Create Account</>}
          </button>
        </form>

        <p style={{ textAlign:'center', marginTop:'22px', fontSize:'0.88rem', color:'#5f9ea0' }}>
          Already have an account? <Link to="/login" style={{ color:'#0d9488', textDecoration:'none', fontWeight:600 }}>Login</Link>
        </p>
      </div>
    </div>
  );
}