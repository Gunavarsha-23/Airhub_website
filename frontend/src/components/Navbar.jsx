import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Plane, User, LogOut, LogIn, UserPlus } from 'lucide-react';

export default function Navbar() {
  const location  = useLocation();
  const navigate  = useNavigate();
  const userId    = localStorage.getItem('user_id');
  const firstName = localStorage.getItem('first_name');

  function logout() {
    localStorage.removeItem('user_id');
    localStorage.removeItem('first_name');
    navigate('/login');
  }

  return (
    <nav className="glass" style={{
      margin:'12px 20px', padding:'13px 28px',
      display:'flex', justifyContent:'space-between', alignItems:'center',
      borderRadius:'16px', position:'sticky', top:'12px', zIndex:100,
    }}>
      <Link to="/" style={{ display:'flex', alignItems:'center', gap:'9px', textDecoration:'none' }}>
        <div style={{ width:'34px', height:'34px', background:'linear-gradient(135deg,#0d9488,#2dd4bf)', borderRadius:'9px', display:'flex', alignItems:'center', justifyContent:'center', boxShadow:'0 4px 10px rgba(13,148,136,0.3)' }}>
          <Plane size={18} color="white"/>
        </div>
        <span style={{ fontSize:'1.3rem', fontWeight:800, background:'linear-gradient(135deg,#134e4a,#0d9488)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>Airhub</span>
      </Link>

      <div style={{ display:'flex', gap:'8px', alignItems:'center' }}>
        {userId ? (
          <>
            <Link to="/profile" style={{ display:'flex', alignItems:'center', gap:'7px', textDecoration:'none', color: location.pathname==='/profile'?'#0d9488':'#3d7a76', fontWeight:500, fontSize:'0.9rem', padding:'7px 13px', borderRadius:'8px', background: location.pathname==='/profile'?'rgba(13,148,136,0.09)':'transparent' }}>
              <User size={16}/> {firstName||'Profile'}
            </Link>
            <button onClick={logout} style={{ display:'flex', alignItems:'center', gap:'6px', background:'transparent', border:'1px solid rgba(13,148,136,0.25)', color:'#0d9488', padding:'7px 15px', borderRadius:'8px', cursor:'pointer', fontSize:'0.88rem', fontWeight:500, fontFamily:'inherit' }}>
              <LogOut size={14}/> Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" style={{ display:'flex', alignItems:'center', gap:'6px', textDecoration:'none', color: location.pathname==='/login'?'#0d9488':'#3d7a76', fontWeight:500, fontSize:'0.9rem', padding:'7px 13px', borderRadius:'8px', background: location.pathname==='/login'?'rgba(13,148,136,0.09)':'transparent' }}>
              <LogIn size={15}/> Login
            </Link>
            <Link to="/signup" style={{ textDecoration:'none' }}>
              <button className="btn-primary" style={{ padding:'7px 18px', fontSize:'0.88rem' }}>
                <UserPlus size={14}/> Sign Up
              </button>
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}