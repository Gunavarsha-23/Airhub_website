import { Link } from 'react-router-dom';
import { Compass, Calendar, Shield, Star, MapPin, Award } from 'lucide-react';

const CARDS = [
  { icon:Compass,  title:'Global Destinations',  text:'Find the perfect hotel anywhere in the world.' },
  { icon:Calendar, title:'Smart Scheduling',      text:'Flexible dates and easy tools for the perfect trip.' },
  { icon:Shield,   title:'Secure Bookings',       text:'Full card numbers are never stored. Always safe.' },
  { icon:Star,     title:'Loyalty Rewards',       text:'Earn points on every booking. Unlock tiers.' },
  { icon:MapPin,   title:'Personalised Profile',  text:'Save preferences and payment for faster bookings.' },
  { icon:Award,    title:'Booking History',       text:'Track upcoming trips, past stays and cancellations.' },
];

export default function Home() {
  const loggedIn = !!localStorage.getItem('user_id');
  return (
    <div className="fade-in" style={{ maxWidth:'900px', margin:'0 auto', padding:'24px 0 60px' }}>
      <div style={{ textAlign:'center', marginBottom:'60px', paddingTop:'20px' }}>
        <div style={{ display:'inline-flex', alignItems:'center', gap:'8px', background:'rgba(204,251,241,0.7)', border:'1px solid rgba(13,148,136,0.2)', borderRadius:'100px', padding:'5px 16px', marginBottom:'24px' }}>
          <span style={{ width:'7px', height:'7px', borderRadius:'50%', background:'#0d9488', display:'inline-block' }}/>
          <span style={{ fontSize:'0.8rem', fontWeight:600, color:'#0d9488' }}>Full Profile Management</span>
        </div>
        <h1 style={{ fontSize:'clamp(2.2rem,6vw,3.8rem)', fontWeight:800, lineHeight:1.1, marginBottom:'18px', letterSpacing:'-0.02em', color:'#134e4a' }}>
          Elevate Your Journey<br/><span style={{ color:'#0d9488' }}>With Airhub</span>
        </h1>
        <p style={{ fontSize:'1.05rem', color:'#5f9ea0', maxWidth:'500px', margin:'0 auto 36px', lineHeight:1.7 }}>
          Seamless hotel bookings, personalised preferences, loyalty rewards — all in one dashboard.
        </p>
        <div style={{ display:'flex', justifyContent:'center', gap:'14px', flexWrap:'wrap' }}>
          {loggedIn ? (
            <Link to="/profile" style={{ textDecoration:'none' }}>
              <button className="btn-primary" style={{ fontSize:'1rem', padding:'13px 30px' }}>Go to My Profile →</button>
            </Link>
          ) : (
            <>
              <Link to="/signup" style={{ textDecoration:'none' }}>
                <button className="btn-primary" style={{ fontSize:'1rem', padding:'13px 30px' }}>Get Started Free</button>
              </Link>
              <Link to="/login" style={{ textDecoration:'none' }}>
                <button className="btn-secondary" style={{ fontSize:'1rem', padding:'13px 28px' }}>Login</button>
              </Link>
            </>
          )}
        </div>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:'16px' }}>
        {CARDS.map(({ icon:Icon, title, text }) => (
          <div key={title} className="glass" style={{ padding:'24px', transition:'all 0.25s' }}
            onMouseEnter={e => { e.currentTarget.style.transform='translateY(-4px)'; e.currentTarget.style.boxShadow='0 12px 28px rgba(13,148,136,0.12)'; }}
            onMouseLeave={e => { e.currentTarget.style.transform=''; e.currentTarget.style.boxShadow=''; }}>
            <div style={{ width:'42px', height:'42px', borderRadius:'11px', marginBottom:'14px', background:'rgba(13,148,136,0.08)', border:'1px solid rgba(13,148,136,0.1)', display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Icon size={20} color="#0d9488"/>
            </div>
            <h3 style={{ fontSize:'0.92rem', fontWeight:600, color:'#134e4a', marginBottom:'7px' }}>{title}</h3>
            <p style={{ fontSize:'0.83rem', color:'#5f9ea0', lineHeight:1.65, margin:0 }}>{text}</p>
          </div>
        ))}
      </div>

      <div style={{ display:'flex', justifyContent:'center', gap:'52px', marginTop:'56px', flexWrap:'wrap' }}>
        {[['50K+','Happy Guests'],['120+','Countries'],['4.9★','Rating'],['24/7','Support']].map(([n,l]) => (
          <div key={l} style={{ textAlign:'center' }}>
            <div style={{ fontSize:'2rem', fontWeight:800, background:'linear-gradient(135deg,#0d9488,#2dd4bf)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>{n}</div>
            <div style={{ fontSize:'0.78rem', color:'#5f9ea0', marginTop:'3px' }}>{l}</div>
          </div>
        ))}
      </div>
    </div>
  );
}