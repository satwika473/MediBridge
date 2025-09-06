import React from 'react';
import { Accordion, Container } from 'react-bootstrap';

const faqs = [
  { question: 'What is MediBridge AI?', answer: 'MediBridge AI is a patient + doctor collaboration layer: AI triage chat, structured risk reports, claimable cases, and optional n8n automation hooks.' },
  { question: 'How does the report system work?', answer: 'A chat conversation is summarized to JSON (summary, symptoms, red flags, recommendations, risk score) then rendered to a PDF the doctor can review or regenerate.' },
  { question: 'What doctor features are included?', answer: 'Doctors can view unassigned chats, claim a case, generate or refresh reports, inspect full transcripts, and triage based on risk scoring.' },
  { question: 'What automations can n8n run?', answer: 'High-risk alerts, daily or weekly exports, Slack / Teams notifications, EHR webhook posts, tagging pipelines, and anomaly monitoring of red flags.' },
  { question: 'How is sharing controlled?', answer: 'Patients explicitly set consent and a primary doctor email; no report distribution occurs without those flags.' },
  { question: 'Is this a diagnostic tool?', answer: 'No. It offers educational triage guidance only; it does not replace professional medical diagnosis or emergency services.' },
];

const FAQAccordion = () => {
  return (
    <div style={{
      background: 'linear-gradient(135deg,rgb(7, 3, 22),rgb(46, 46, 122))',
      minHeight: '100vh',
      padding: '50px 20px',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center'
    }}>
      <Container style={{
        background: 'linear-gradient(135deg, #2b2d8f, #4e1a88)',
        borderRadius: '16px',
        padding: '40px 30px',
        boxShadow: '0 0 30px rgba(0,0,0,0.6)',
        maxWidth: '800px',
        width: '100%'
      }}>
        <div className="text-center mb-4">
          <h2 style={{ fontWeight: '700', color: '#e6f7ff' }}>Frequently Asked <span style={{color:'#66ccff'}}>Questions</span></h2>
          <p style={{ color: '#b9ddf5' }}>Learn more about MediBridge AI</p>
        </div>
        <Accordion flush>
          {faqs.map((faq, index) => (
            <Accordion.Item eventKey={index.toString()} key={index}>
              <Accordion.Header style={{ fontSize: '16px', fontWeight: '500' }}>{faq.question}</Accordion.Header>
              <Accordion.Body style={{ fontSize: '15px', color: '#1a41ddff' }}>{faq.answer}</Accordion.Body>
            </Accordion.Item>
          ))}
        </Accordion>
        <p className="text-center mt-4" style={{ fontSize: '14px', color: '#aaaaaa' }}>
          Feel free to reach out if you have more questions or need further assistance.
        </p>
      </Container>
    </div>
  );
};

export default FAQAccordion;
