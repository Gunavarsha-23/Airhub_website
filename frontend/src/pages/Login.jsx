import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { LogIn, Eye, EyeOff, AlertCircle } from 'lucide-react';

export default function Login() {
  const [email,   setEmail]   = useState('');
  const [pw,      setPw]      = useState('');
  const [showPw,  setShowPw]  = useState(false);
  const [error,   setError]   = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function onSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { data } = await axios.post('http://localhost:5000/login', { email, password: pw });
      localStorage.setItem('user_id',    data.user_id);
      localStorage.setItem('first_name', data.first_name || email.split('@')[0]);
      navigate('/profile', { replace: true });
    } catch(err) {
      setError(err.code==='ERR_NETWORK'
        ? 'Cannot reach server. Is "python app.py" running on port 5000?'
        : err.response?.data?.error || 'Invalid email or password.');
    } finally { setLoading(false); }
  }

  return (
    <div className="fade-in" style={{ display:'flex', alignItems:'center', justifyContent:'center', minHeight:'70vh' }}>
      <div className="glass" style={{ width:'100%', maxWidth:'440px', padding:'42px' }}>
        <div style={{ textAlign:'center', marginBottom:'30px' }}>
          <div style={{ width:'58px', height:'58px', margin:'0 auto 14px', background:'rgba(13,148,136,0.09)', border:'1px solid rgba(13,148,136,0.18)', borderRadius:'15px', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <LogIn size={26} color="#0d9488"/>
          </div>
          <h2 style={{ color:'#134e4a', marginBottom:'5px' }}>Welcome Back</h2>
          <p style={{ color:'#5f9ea0', fontSize:'0.88rem' }}>Login to your Airhub account</p>
        </div>

        {error && (
          <div style={{ display:'flex', alignItems:'flex-start', gap:'10px', padding:'11px 14px', background:'rgba(254,242,242,0.85)', border:'1px solid rgba(252,165,165,0.4)', color:'#dc2626', borderRadius:'9px', fontSize:'0.875rem', marginBottom:'18px' }}>
            <AlertCircle size={15} style={{ flexShrink:0, marginTop:'1px' }}/>{error}
          </div>
        )}

        <form onSubmit={onSubmit}>
          <div className="fg">
            <label>Email Address</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} required placeholder="Enter your email" autoComplete="email"/>
          </div>
          <div className="fg">
            <label>Password</label>
            <div style={{ position:'relative' }}>
              <input type={showPw?'text':'password'} value={pw} onChange={e=>setPw(e.target.value)} required placeholder="Enter your password" style={{ paddingRight:'46px' }} autoComplete="current-password"/>
              <button type="button" onClick={()=>setShowPw(!showPw)} style={{ position:'absolute', right:'13px', top:'50%', transform:'translateY(-50%)', background:'none', border:'none', color:'#5f9ea0', cursor:'pointer', display:'flex' }}>
                {showPw ? <EyeOff size={17}/> : <Eye size={17}/>}
              </button>
            </div>
          </div>
          <button type="submit" className="btn-primary" style={{ width:'100%', marginTop:'8px' }} disabled={loading}>
            {loading
              ? <><span className="spin" style={{ width:'14px',height:'14px',border:'2px solid rgba(255,255,255,0.4)',borderTopColor:'white',borderRadius:'50%' }}/> Logging in…</>
              : <><LogIn size={15}/> Login</>}
          </button>
        </form>

        <p style={{ textAlign:'center', marginTop:'22px', fontSize:'0.88rem', color:'#5f9ea0' }}>
          Don't have an account? <Link to="/signup" style={{ color:'#0d9488', textDecoration:'none', fontWeight:600 }}>Sign up</Link>
        </p>
      </div>
    </div>
  );
}