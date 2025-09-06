import React from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Container, Row, Col, Badge, Button } from 'react-bootstrap';
import './Home.css';

const HeroSection = () => {
  const navigate = useNavigate();
   const handleGetStarted = async () => {
    try {
      const res = await axios.get('http://localhost:5000/user/me', { withCredentials: true });
      const role = res.data?.role;
      console.debug('[GetStarted] /user/me role=', role);
      if (role && role.toLowerCase() === 'doctor') {
        navigate('/doctor');
      } else {
        navigate('/chatbot');
      }
    } catch (e) {
      if (e.response?.status === 401) {
        console.debug('[GetStarted] unauthorized -> /login');
        navigate('/login');
      } else {
        console.warn('[GetStarted] error calling /user/me:', e.message);
        navigate('/chatbot');
      }
    }
  };
  return (

    <div className="hero-section">
      <video autoPlay loop muted playsInline className="bg-video">
        <source src="src/assets/bg.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>

      <div className="overlay-content py-5" style={{ fontFamily: "'Poppins', sans-serif" }}>
  <Container>
    <Row>
      {/* Left Column */}
      <Col md={6} className="text-white">
  <Badge bg="primary" className="mb-3 px-3 py-2 fs-6 rounded-pill">MediBridge AI</Badge>
        
        <h1 className="fw-bold mb-3" style={{color:'#e6f7ff'}}>
          Bridging Patients & Doctors<br />
          With Intelligent Triage <br />
          <span className="highlight" style={{color:'#66ccff'}}>in Seconds</span>
        </h1>

        <p className="lead mb-4" style={{color:'#cfe9ff'}}>
          AI triage assistant + doctor dashboard + structured PDF reports + optional n8n automations for alerts, analytics and secure sharing.
        </p>

        {/* Features */}
        <Row className="mb-4 feature-list">
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-clipboard2-pulse text-info me-2 fs-5"></i> Smart Triage
          </Col>
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-file-earmark-medical text-warning me-2 fs-5"></i> PDF Reports
          </Col>
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-shield-lock text-primary me-2 fs-5"></i> Consent Control
          </Col>
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-robot text-danger me-2 fs-5"></i> AI Chat
          </Col>
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-diagram-3 text-primary me-2 fs-5"></i> n8n Automation
          </Col>
          <Col xs={6} sm={4} className="mb-3">
            <i className="bi bi-person-workspace text-danger me-2 fs-5"></i> Doctor Dashboard
          </Col>
        </Row>

        {/* Icons Row */}
       <div className="d-flex gap-3 fs-4 mb-4">
  <div className="icon-circle">
    <i className="bi bi-heart-pulse"></i>
  </div>
  <div className="icon-circle">
    <i className="bi bi-hospital"></i>
  </div>
  <div className="icon-circle">
    <i className="bi bi-thermometer-half"></i>
  </div>
  <div className="icon-circle">
    <i className="bi bi-capsule"></i>
  </div>
  <div className="icon-circle">
    <i className="bi bi-clipboard2-pulse"></i>
  </div>
  <div className="icon-circle">
    <i className="bi bi-robot"></i> {/* Chatbot Icon */}
  </div>
</div>


        {/* CTA Button */}
        <Button className="gradient-btn fw-bold text-uppercase px-4 py-2" onClick={handleGetStarted}>
          Get Started
        </Button>
      </Col>

      {/* Right Column - Slider */}
      <Col md={6} className="d-none d-md-block">
        <div className="angled-slider" > 
          <div className="slider-track">
            <img src="https://aiglobe.wpengine.com/wp-content/uploads/2024/02/main-marque-horizontal-3-1.jpg" alt="1" className="slide-img rotate1" />
            <img src="https://aiglobe.wpengine.com/wp-content/uploads/2024/02/main-marque-horizontal-2-1.jpg" alt="2" className="slide-img rotate2" />
            <img src="https://aiglobe.wpengine.com/wp-content/uploads/2024/02/vert-marq-ext1-5.jpg" alt="3" className="slide-img rotate3" />
            <img src="https://aiglobe.wpengine.com/wp-content/uploads/2024/02/vert-marq-ext1-6.jpg" alt="4" className="slide-img rotate1" />
            <img src="https://aiglobe.wpengine.com/wp-content/uploads/2024/02/vert-marq-ext1-2.jpg" alt="5" className="slide-img rotate2" />
          </div>
        </div>
      </Col>
    </Row>
  </Container>
</div>

    </div>
  );
};

export default HeroSection;
