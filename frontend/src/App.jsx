import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import MediBotNavbar from './components/Navbar';
import HeroSection from './components/Home';
import ChatBot from './components/Chatbot';
import { FeedbackComponent } from './components/Feedback';
import RegistrationForm from './components/RegistrationForm';
import Features from './components/Features';
import Demo from './components/Demo';
import FAQAccordion from './components/Faq';
import LoginForm from './components/LoginForm';
import Profile from './components/Profile';
import DoctorDashboard from './components/DoctorDashboard';
import 'bootstrap/dist/css/bootstrap.min.css';


function App() {
  
  return (
    <>
    <Router>   
      <MediBotNavbar />
      <Routes>
          <Route
          path="/"
          element={
            <>
              <HeroSection />
              
              <Features/>
              <Demo/>
              <FeedbackComponent /> 
              <FAQAccordion/>
            </>
          }
        />
        <Route path="/chatbot" element={<ChatBot/>} />
        <Route path="/feedback" element={<FeedbackComponent />} />
        <Route path="/register" element={<RegistrationForm/>} />
        <Route path="/features" element={<Features/>}/>
        <Route path='/demo' element={<Demo/>}/>
        <Route path="/faq" element={<FAQAccordion/>}/>
        <Route path="/login" element={<LoginForm/>} />
        <Route path='/profile' element={<Profile/>}/>
  <Route path='/doctor' element={<DoctorDashboard/>} />
      </Routes>
    </Router>

    </>
    
  );
}

export default App;
