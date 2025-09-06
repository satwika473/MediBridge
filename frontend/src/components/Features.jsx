// Features.jsx
import React, { useState } from 'react';
import './Features.css';
import { motion } from 'framer-motion';
import { FaRobot, FaUserMd, FaCheckCircle } from 'react-icons/fa';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Pagination, Navigation, Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const featuresData = [
  {
    icon: <FaRobot />,
    title: 'Intelligent Triage Engine',
    text: 'Converts raw chat into structured medical insight instantly.',
    description: `Conversation → Parsed context → Structured JSON (summary, symptoms, red flags, recommendations, risk score).
Reduces noise for clinicians. Enhances clarity for patients.
Built for rapid orientation before a consult.`,
  },
  {
    icon: <FaUserMd />,
    title: 'Doctor Claim & Review',
    text: 'Doctors claim unassigned cases and generate PDF reports.',
    description: `Unassigned chats surface in a unified dashboard.
Claim ownership, produce or regenerate a report, and view transcript + embedded PDF.
Streamlines intake & pre‑visit preparation.`,
  },
  {
    icon: <FaCheckCircle />,
    title: 'n8n Automation Hooks',
    text: 'Trigger flows from risk scores & report events.',
    description: `Examples: High risk → Slack / email alert.
Nightly export → Analytics sheet.
Push JSON report to EHR integration endpoint.
Tag & classify for population health tracking.`,
  },
  {
    icon: <FaRobot />,
    title: 'Real-Time AI Chat',
    text: '24/7 context-aware patient assistant.',
    description: `Supports natural symptom description.
Guides user with safe triage phrasing.
Avoids diagnostic overreach.
Consistent educational responses.`,
  },
  {
    icon: <FaUserMd />,
    title: 'Consent-Gated Sharing',
    text: 'Patients control doctor linkage & data flow.',
    description: `Primary doctor email + explicit consent field.
No report distribution unless approved.
Enables transparent, user-led data governance.`,
  },
  {
    icon: <FaCheckCircle />,
    title: 'Secure Role Access',
    text: 'Scoped endpoints for user, doctor, admin.',
    description: `JWT + cookie session for protected routes.
Doctors only see assigned / unassigned triage items.
Exact audit trail in server logs (expandable).`,
  },
  {
    icon: <FaRobot />,
    title: 'Extensible Architecture',
    text: 'Modular backend & schema-first design.',
    description: `Chats store raw messages + derived report object.
Lightweight PDF pipeline.
Add future metrics (e.g., triage confidence) without migration pain.`,
  },
];

const FeatureCard = ({ icon, title, text, description }) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div
      className="card"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 200 }}
    >
      <div className="icon">{icon}</div>
      <h3>{title}</h3>
      <p>{text}</p>
      <p className={`card-description ${expanded ? 'expanded' : ''}`}>{description}</p>
      <div className="read-toggle">
        <button onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Show Less' : 'Read More'}
        </button>
      </div>
    </motion.div>
  );
};

const Features = () => {
  return (
    <section className="features-section">
      <motion.h2
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        Discover the <span className="highlight">AI-Powered Features</span>
      </motion.h2>

      <Swiper
        modules={[Pagination, Navigation, Autoplay]}
        spaceBetween={30}
        slidesPerView={1}
        pagination={{ clickable: true }}
        navigation
        autoplay={{ delay: 3000, disableOnInteraction: false }}
        breakpoints={{
          640: { slidesPerView: 1 },
          768: { slidesPerView: 2 },
          1024: { slidesPerView: 3 },
        }}
        className="features-swiper"
      >
        {featuresData.map((feature, index) => (
          <SwiperSlide key={index}>
            <FeatureCard {...feature} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  );
};

export default Features;
