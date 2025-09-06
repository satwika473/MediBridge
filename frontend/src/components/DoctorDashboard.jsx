import React, { useEffect, useState } from 'react';
import './DoctorDashboard.css';
import axios from 'axios';

const DoctorDashboard = () => {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selected, setSelected] = useState(null);
  const [viewTab, setViewTab] = useState('report'); // 'report' | 'transcript' | 'pdf'

  useEffect(()=>{
    let isMounted = true;
    const load = async () => {
      try {
        setLoading(true);
        if (process.env.NODE_ENV !== 'production') {
          // debug cookies/token presence in browser
          console.debug('[DoctorDashboard] document.cookie=', document.cookie);
        }
  const res = await axios.get('http://localhost:5000/doctor/reports?scope=all&includeUnreported=true', { withCredentials: true });
        if (isMounted) setReports(res.data || []);
      } catch(e){
        setError(e.response?.data?.error || e.message);
      } finally { setLoading(false); }
    };
    load();
    const interval = setInterval(load, 20000); // refresh every 20s
    return ()=>{ isMounted=false; clearInterval(interval); };
  }, []);

  const openDetail = async (chatId) => {
    if (selected && selected.chatId === chatId) { setSelected(null); return; }
    try {
      const res = await axios.get(`http://localhost:5000/doctor/report/${chatId}`, { withCredentials: true });
      setSelected(res.data);
      setViewTab('report');
    } catch(e){
      setError(e.response?.data?.error || e.message);
    }
  };

  const claimChat = async () => {
    if (!selected) return;
    try {
      await axios.post(`http://localhost:5000/doctor/claim/${selected.chatId}`, {}, { withCredentials: true });
      // refresh selected + list
      const fresh = await axios.get(`http://localhost:5000/doctor/report/${selected.chatId}`, { withCredentials: true });
      setSelected(fresh.data);
      const list = await axios.get('http://localhost:5000/doctor/reports?scope=all&includeUnreported=true', { withCredentials: true });
      setReports(list.data || []);
    } catch(e){ setError(e.response?.data?.error || e.message); }
  };

  const generateReport = async () => {
    if (!selected) return;
    try {
      await axios.post(`http://localhost:5000/report/generate/${selected.chatId}`, {}, { withCredentials: true });
      const fresh = await axios.get(`http://localhost:5000/doctor/report/${selected.chatId}`, { withCredentials: true });
      setSelected(fresh.data);
      const list = await axios.get('http://localhost:5000/doctor/reports?scope=all&includeUnreported=true', { withCredentials: true });
      setReports(list.data || []);
    } catch(e){ setError(e.response?.data?.error || e.message); }
  };

  const downloadPdf = () => {
    if (!selected?.report?.pdfPath) return;
    const url = `http://localhost:5000/${selected.report.pdfPath.replace(/\\/g,'/')}`;
    const a = document.createElement('a');
    a.href = url;
    const baseName = selected.chatId ? `${selected.chatId}.pdf` : 'report.pdf';
    a.download = baseName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const messageText = (m) => {
    if (!m) return '';
    return m.text || m.content || (Array.isArray(m.parts) ? m.parts.map(p=> p.text || p).join(' ') : '') || JSON.stringify(m);
  };

  if (loading) return <div className="doctor-dash-wrapper"><p>Loading reports...</p></div>;
  if (error) return <div className="doctor-dash-wrapper error"><p>{error}</p></div>;

  return (
    <div className="doctor-dash-wrapper">
      <div className="header-bar">
        <h2>Patient Reports</h2>
        <span className="count">{reports.length} case{reports.length!==1?'s':''}</span>
      </div>
      {reports.length === 0 && <p className="empty">No reports yet.</p>}
      <div className="grid">
        {reports.map(r => (
          <div key={r.chatId} className={`card ${selected?.chatId===r.chatId?'active':''}`} onClick={()=>openDetail(r.chatId)}>
            <div className="title-line">{r.title || 'Untitled'}</div>
            <div className="meta">
              <span>{r.email || 'Unknown patient'}</span>
              <span>{r.report?.generatedAt ? new Date(r.report.generatedAt).toLocaleString() : 'Pending'}</span>
            </div>
            <div className="summary-preview">{r.report?.summary ? r.report.summary.slice(0,120) : (r.report?.generatedAt ? 'No summary' : 'Report not generated')}</div>
            <div className="risk-tag rscore-" data-score={r.report?.riskScore}>
              Risk: {r.report?.riskScore ?? 0}
              {!r.doctorEmail && <span style={{marginLeft:6,color:'#b25600',fontWeight:600}}>Unassigned</span>}
            </div>
          </div>
        ))}
      </div>
      {selected && (
        <div className="detail-panel">
          <button className="close-btn" onClick={()=>setSelected(null)}>×</button>
          <h3>{selected.title || 'Case Detail'}</h3>
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', marginBottom:10 }}>
            {!selected.doctorEmail && (
              <button onClick={claimChat} style={{ background:'#ffc107', border:'none', padding:'6px 10px', fontSize:'0.65rem', borderRadius:6, cursor:'pointer' }}>Claim</button>
            )}
            {selected.doctorEmail && !selected.report?.generatedAt && (
              <button onClick={generateReport} style={{ background:'#198754', color:'#fff', border:'none', padding:'6px 10px', fontSize:'0.65rem', borderRadius:6, cursor:'pointer' }}>Generate Report</button>
            )}
          </div>
          <p className="patient-line"><strong>Patient:</strong> {selected.email}</p>
          {selected.doctorEmail && <p className="patient-line"><strong>Assigned Doctor:</strong> {selected.doctorEmail}</p>}

          {/* Tab Switcher */}
          <div className="tab-bar">
            <button className={viewTab==='report'? 'active': ''} onClick={()=>setViewTab('report')}>Structured Report</button>
            <button className={viewTab==='transcript'? 'active': ''} onClick={()=>setViewTab('transcript')}>Chat Transcript</button>
            <button className={viewTab==='pdf'? 'active': ''} onClick={()=>setViewTab('pdf')} disabled={!selected.report?.pdfPath}>PDF</button>
          </div>

          {viewTab === 'report' && (
            <div className="report-view">
              <section>
                <h4>Summary</h4>
                <p>{selected.report?.summary || '—'}</p>
              </section>
              <section>
                <h4>Symptoms</h4>
                <ul>{(selected.report?.symptoms||[]).map(s=> <li key={s}>{s}</li>)}</ul>
              </section>
              <section>
                <h4>Red Flags</h4>
                <ul>{(selected.report?.redFlags||[]).map(s=> <li key={s}>{s}</li>)}</ul>
              </section>
              <section>
                <h4>Recommendations</h4>
                <ul>{(selected.report?.recommendations||[]).map(s=> <li key={s}>{s}</li>)}</ul>
              </section>
              <section className="risk-score">Risk Score: {selected.report?.riskScore ?? 0}/10</section>
              {selected.report?.pdfPath && (
                <p className="pdf-link-inline">PDF Path: <a href={`http://localhost:5000/${selected.report.pdfPath.replace(/\\/g,'/')}`} target="_blank" rel="noreferrer">Open in new tab</a></p>
              )}
            </div>
          )}

          {viewTab === 'transcript' && (
            <div className="transcript-view">
              <ul className="messages">
                {(selected.messages||[]).map((m,idx)=>{
                  const sender = m.sender || m.role || 'system';
                  return (
                    <li key={idx} className={`msg msg-${sender}`}>
                      <div className="sender">{sender}</div>
                      <div className="body">{messageText(m)}</div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {viewTab === 'pdf' && (
            <div className="pdf-view">
              {selected.report?.pdfPath ? (
                <>
                  <iframe
                    title="Report PDF"
                    src={`http://localhost:5000/${selected.report.pdfPath.replace(/\\/g,'/')}`}
                    style={{ width: '100%', height: '70vh', border: '1px solid #ccc', background: '#fff', borderRadius: '6px' }}
                  />
                  <div className="pdf-actions">
                    <button className="download-btn" onClick={downloadPdf}>Download PDF</button>
                    <a className="open-new" href={`http://localhost:5000/${selected.report.pdfPath.replace(/\\/g,'/')}`} target="_blank" rel="noreferrer">Open in New Tab</a>
                  </div>
                </>
              ) : (
                <p>No PDF generated.</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DoctorDashboard;
