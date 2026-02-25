import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';
import Navbar   from './components/Navbar';
import Login    from './pages/Login';
import Signup   from './pages/Signup';
import Profile  from './pages/Profile';
import Home     from './pages/Home';

function PrivateRoute({ children }) {
  return localStorage.getItem('user_id') ? children : <Navigate to="/login" replace/>;
}
function PublicRoute({ children }) {
  return !localStorage.getItem('user_id') ? children : <Navigate to="/profile" replace/>;
}

export default function App() {
  return (
    <Router>
      <Navbar/>
      <div style={{ maxWidth:'1200px', margin:'0 auto', padding:'20px 20px 60px', flex:1 }}>
        <Routes>
          <Route path="/"        element={<Home/>}/>
          <Route path="/login"   element={<PublicRoute><Login/></PublicRoute>}/>
          <Route path="/signup"  element={<PublicRoute><Signup/></PublicRoute>}/>
          <Route path="/profile" element={<PrivateRoute><Profile/></PrivateRoute>}/>
          <Route path="*"        element={<Navigate to="/" replace/>}/>
        </Routes>
      </div>
    </Router>
  );
}