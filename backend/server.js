const express = require("express");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const multer = require("multer");
const cors = require("cors");
const path = require("path");
const jwt = require("jsonwebtoken");
const User = require("./models/user");
const Chat = require("./models/chat");
const geminiRoute = require('./geminiRoute'); // Gemini chat route
const nodemailer = require('nodemailer');
const axios = require('axios');
// NOTE: existing middleware variants used inconsistent env var names; we implement inline auth/role helpers below
const cookieParser = require("cookie-parser");

dotenv.config();
const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: ['http://localhost:5173','http://127.0.0.1:5173'],
  credentials: true
}));
app.use(express.json());
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
// Serve generated PDF reports
app.use('/reports', express.static(path.join(__dirname, 'reports')));
app.use(cookieParser()); 

// ChatBot response endpoint (LLM)
// Single chat endpoint powered by Gemini
app.use('/chat', geminiRoute);

// MongoDB Connection
mongoose
  .connect(process.env.mongo_url)
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection failed:", err));

mongoose.connection.on('open', async () => {
  try {
    const collections = await mongoose.connection.db.listCollections({ name: 'chats' }).toArray();
    if (collections.length) {
      const Chat = require('./models/chat');
      const indexes = await Chat.collection.indexes();
      if (indexes.find(i => i.name === 'articleId_1')) {
        console.warn('[Legacy Index Detected] The index "articleId_1" exists and should be removed. Run: npm run fix-indexes');
      }
    }
  } catch (e) {
    console.warn('Index inspection failed:', e.message);
  }
});

// Multer setup
const storage = multer.diskStorage({
  destination: "./uploads",
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const upload = multer({ storage });

// Simple helpers
const getTokenFromReq = (req) => {
  // Prefer cookie, fallback Authorization header
  if (req.cookies?.token) return req.cookies.token;
  const authHeader = req.headers['authorization'] || req.header('Authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) return authHeader.slice(7).trim();
  return null;
};

const requireAuth = async (req, res, next) => {
  try {
    const token = getTokenFromReq(req);
    if (!token) {
      if (process.env.NODE_ENV !== 'production') console.warn('[AUTH] No token on request', req.method, req.originalUrl);
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const decoded = jwt.verify(token, process.env.jwt_token);
    const user = await User.findById(decoded.id).lean();
    if (!user) {
      if (process.env.NODE_ENV !== 'production') console.warn('[AUTH] Token valid but user not found id=', decoded.id);
      return res.status(401).json({ error: 'Account not found' });
    }
    delete user.password;
    req.user = user;
    next();
  } catch (e) {
    if (process.env.NODE_ENV !== 'production') console.warn('[AUTH] Token verify failed:', e.message);
    return res.status(403).json({ error: 'Invalid or expired token' });
  }
};

const requireRole = (roles=[]) => (req,res,next)=>{
  if (!req.user) return res.status(401).json({ error: 'Unauthorized'});
  if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'Forbidden'});
  next();
};

// Register route
app.post("/register", upload.single("file"), async (req, res) => {
  try {
    const {
      name, email, password, dob, residential, permanent, role,
      specialization, qualifications, licenseNumber, yearsOfExperience,
      clinicName, clinicAddress, consultationModes, availabilityNote
    } = req.body;

    if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password required' });
    let finalRole = ['user','doctor'].includes(role) ? role : 'user';

    const filePath = req.file ? req.file.path : null;

    const docFields = finalRole === 'doctor' ? {
      specialization,
      qualifications,
      licenseNumber,
      yearsOfExperience: yearsOfExperience ? Number(yearsOfExperience) : undefined,
      clinicName,
      clinicAddress,
      consultationModes: consultationModes ? (Array.isArray(consultationModes) ? consultationModes : String(consultationModes).split(',').map(s=>s.trim()).filter(Boolean)) : [],
      availabilityNote
    } : {};

    // Basic doctor validation
    if (finalRole === 'doctor' && !licenseNumber) {
      return res.status(400).json({ error: 'licenseNumber required for doctor role' });
    }

    const user1 = new User({
      name,
      email,
      password,
      dob,
      residential,
      permanent,
      filePath,
      role: finalRole,
      ...docFields
    });
    await user1.save();
    res.status(200).json({ message: "success", role: user1.role });
  } catch (err) {
    console.log(err);
    if (err.code === 11000) return res.status(409).json({ error: 'Email already registered' });
    res.status(400).json({ error: "Error registering user" });
  }
});

// Login route
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user._id, email: user.email, role: user.role },
      process.env.jwt_token,
      { expiresIn: '2h' }
    );

    res.cookie("token", token, {
      httpOnly: true,
      sameSite: "Lax",
      secure: false, // set to true in production with HTTPS
    }).json({ msg: "Logged in", token, role: user.role });
  } catch (err) {
    console.error("Login failed:", err);
    res.status(500).json({ error: "Login error" });
  }
});

// Current user profile
app.get('/user/me', requireAuth, (req,res)=>{
  // Debug log to trace role mismatches
  if (process.env.NODE_ENV !== 'production') {
    console.log('[DEBUG /user/me] user id=', req.user._id?.toString(), 'email=', req.user.email, 'role=', req.user.role);
  }
  res.json({ ...req.user, role: req.user.role || 'user' });
});

// Update consent or primary doctor (patient only)
app.patch('/user/settings', requireAuth, async (req,res)=>{
  try {
    const allowed = ['consentForShare','primaryDoctorEmail'];
    const updates = {};
    for (const k of allowed) if (k in req.body) updates[k] = req.body[k];
    if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No valid fields' });
    const updated = await User.findByIdAndUpdate(req.user._id, updates, { new: true, lean: true });
    delete updated.password;
    res.json(updated);
  } catch(e){
    res.status(500).json({ error: 'Failed to update settings' });
  }
});

// Admin list users (future) - placeholder secured route
app.get('/admin/users', requireAuth, requireRole(['admin']), async (req,res)=>{
  const users = await User.find({}, '-password');
  res.json(users);
});

// Public list of doctors (lightweight; hides sensitive fields)
app.get('/doctors', async (req,res)=>{
  try {
    const doctors = await User.find({ role: 'doctor' }, 'name email specialization qualifications yearsOfExperience clinicName consultationModes availabilityNote');
    res.json(doctors);
  } catch(e){
    res.status(500).json({ error: 'Failed to load doctors'});
  }
});

// Save or update chat (upsert)
app.post("/saveChat", async (req, res) => {
  try {
    const { chatId, messages } = req.body;
    if (!chatId) return res.status(400).json({ error: "chatId is required" });
    if (!Array.isArray(messages) || messages.length === 0)
      return res.status(400).json({ error: "messages array required" });

    // Determine title (first user/role user message text)
    let titleCandidate = "Untitled Chat";
    const firstUser = messages.find(m => m && (m.sender === 'user' || m.role === 'user'));
    if (firstUser) {
      const text = firstUser.text || firstUser.content || '';
      if (text.trim()) titleCandidate = text.trim().substring(0, 60);
    }

    // Identify user via cookie token if present
    let email = undefined;
    try {
      const token = req.cookies?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.jwt_token);
        email = decoded.email;
      }
    } catch (e) { /* ignore token issues */ }

    const savedChat = await Chat.findOneAndUpdate(
      { chatId },
      { messages, title: titleCandidate, ...(email ? { email } : {}) },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    res.status(201).json({ message: "Chat saved successfully", chat: savedChat });
  } catch (err) {
    console.error("Error saving chat:", err);
    res.status(500).json({ error: "Failed to save chat" });
  }
});

// Generate report (manual trigger) - patient or admin triggers; doctor can also regenerate
app.post('/report/generate/:chatId', requireAuth, async (req, res) => {
  try {
    const { chatId } = req.params;
    const chat = await Chat.findOne({ chatId });
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    // Authorization: owner, assigned doctor, or admin
    const isOwner = chat.email && chat.email === req.user.email;
    const isDoctor = req.user.role === 'doctor' && chat.doctorEmail === req.user.email;
    const isAdmin = req.user.role === 'admin';
    if (!(isOwner || isDoctor || isAdmin)) return res.status(403).json({ error: 'Forbidden' });

    // If patient has a primaryDoctorEmail and consent enabled, set doctorEmail field persistently
    if (req.user.role === 'user' && req.user.primaryDoctorEmail && req.user.consentForShare) {
      if (!chat.doctorEmail) chat.doctorEmail = req.user.primaryDoctorEmail;
    }

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: process.env.MODEL_NAME || 'gemini-1.5-flash' });
    const rawMessages = Array.isArray(chat.messages) ? chat.messages : [];
    const prompt = `You are a clinical triage assistant. Analyze the following conversation. Produce STRICT JSON only with keys: summary (max 2 sentences), symptoms (array short lowercase phrases), redFlags (array or []), recommendations (array actionable lifestyle or follow-up suggestions, no diagnosis), riskScore (integer 0-10). Conversation lines below:\n${rawMessages.map(m=>`[${m.sender||m.role}] ${(m.text||m.content||'').replace(/\n/g,' ')}`).join('\n')}`;
    let aiText = '';
    try {
      const result = await model.generateContent(prompt);
      aiText = result.response.text();
    } catch(err){
      console.error('Gemini summarization failed:', err.message);
      return res.status(500).json({ error: 'LLM summarization failed' });
    }
    let parsed = {};
    try {
      const match = aiText.match(/\{[\s\S]*\}/);
      if (match) parsed = JSON.parse(match[0]);
    } catch(parseErr){
      console.warn('Report JSON parse failed, using fallback');
    }
    const report = {
      summary: parsed.summary || aiText.slice(0,500),
      symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : [],
      redFlags: Array.isArray(parsed.redFlags) ? parsed.redFlags : [],
      recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
      riskScore: Number.isInteger(parsed.riskScore) ? parsed.riskScore : 0,
      generatedAt: new Date()
    };
    chat.report = { ...(chat.report||{}), ...report };

    // Generate PDF if requested (default)
    if (chat.report.format === 'pdf') {
      try {
        const PDFDocument = require('pdfkit');
        const fs = require('fs');
        const outDir = path.join(__dirname, 'reports');
        if (!fs.existsSync(outDir)) fs.mkdirSync(outDir);
  const pdfFileAbs = path.join(outDir, `${chat.chatId}.pdf`);
        const doc = new PDFDocument();
  doc.pipe(fs.createWriteStream(pdfFileAbs));
        doc.fontSize(18).text('Medical Conversation Summary', { underline: true });
        doc.moveDown();
        doc.fontSize(12).text(`Chat ID: ${chat.chatId}`);
        if (chat.email) doc.text(`Patient: ${chat.email}`);
        if (chat.doctorEmail) doc.text(`Doctor: ${chat.doctorEmail}`);
        doc.moveDown();
        doc.fontSize(14).text('Summary');
        doc.fontSize(11).text(report.summary || 'N/A');
        doc.moveDown();
        doc.fontSize(14).text('Symptoms');
        doc.fontSize(11).list(report.symptoms.length?report.symptoms:['None reported']);
        doc.moveDown();
        doc.fontSize(14).text('Red Flags');
        doc.fontSize(11).list(report.redFlags.length?report.redFlags:['None']);
        doc.moveDown();
        doc.fontSize(14).text('Recommendations');
        doc.fontSize(11).list(report.recommendations.length?report.recommendations:['No recommendations']);
        doc.moveDown();
        doc.fontSize(12).text(`Risk Score: ${report.riskScore}/10`);
        doc.end();
  // Store relative path so it can be served statically
  chat.report.pdfPath = `reports/${chat.chatId}.pdf`;
      } catch(pdfErr){
        console.warn('PDF generation failed:', pdfErr.message);
      }
    }

    // Email to doctor if consent + doctorEmail available and not yet sent
    if (chat.doctorEmail && req.user.role === 'user' && req.user.consentForShare && !chat.report.sentAt) {
      try {
        const transporter = nodemailer.createTransport({
          host: process.env.SMTP_HOST || 'smtp.gmail.com',
          port: Number(process.env.SMTP_PORT) || 587,
          secure: false,
            auth: process.env.SMTP_USER && process.env.SMTP_PASS ? {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
          }: undefined
        });
        const linkNote = chat.report.pdfPath ? `PDF generated at: ${chat.report.pdfPath}` : 'No PDF attachment created.';
        await transporter.sendMail({
          from: process.env.MAIL_FROM || 'no-reply@medibot.local',
          to: chat.doctorEmail,
          subject: 'New Patient Chat Summary',
          text: `${report.summary}\nSymptoms: ${report.symptoms.join(', ')}\nRed Flags: ${report.redFlags.join(', ')}\nRecommendations: ${report.recommendations.join('\n')}\nRisk Score: ${report.riskScore}/10\n${linkNote}`
        });
        chat.report.sentAt = new Date();
      } catch(mailErr){
        console.warn('Email sending failed:', mailErr.message);
      }
    }

    await chat.save();
    res.json({ message: 'Report generated', report: chat.report });
  } catch(err){
    console.error('Report generation error:', err);
    res.status(500).json({ error: 'Could not generate report' });
  }
});

// Doctor: list patients reports (filter by doctorEmail match)
app.get('/doctor/reports', requireAuth, requireRole(['doctor','admin']), async (req,res)=>{
  try {
    const doctorEmail = req.user.role==='doctor' ? req.user.email : (req.query.email || undefined); // admin can query ?email
    const scope = req.query.scope || 'assigned'; // assigned | all | unassigned
    const includeUnreported = req.query.includeUnreported === 'true';
    // Base filter: either has a generated report OR (if includeUnreported) any chat with messages
    let base = includeUnreported ? { messages: { $exists: true, $ne: [] } } : { 'report.generatedAt': { $exists: true } };
    let filter;
    if (scope === 'all') {
      if (req.user.role === 'admin') {
        filter = base; // admin gets all
      } else {
        filter = {
          ...base,
          $or: [
            { doctorEmail: doctorEmail },
            { doctorEmail: { $exists: false } },
            { doctorEmail: null },
            { doctorEmail: '' }
          ]
        };
      }
    } else if (scope === 'unassigned') {
      filter = {
        ...base,
        $or: [ { doctorEmail: { $exists:false } }, { doctorEmail: null }, { doctorEmail: '' } ]
      };
    } else { // assigned
      filter = { ...base };
      if (doctorEmail) filter.doctorEmail = doctorEmail; else if (req.user.role === 'doctor') filter.doctorEmail = '__never__';
    }
    const projections = { messages: 0 };
    const chats = await Chat.find(filter, projections).sort({ updatedAt: -1 });
    if (process.env.NODE_ENV !== 'production') console.log(`[doctor/reports] user=${req.user.email} scope=${scope} includeUnreported=${includeUnreported} returned=${chats.length}`);
    res.json(chats);
  } catch(e){
    console.error('doctor/reports error', e);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Doctor claims an unassigned chat
app.post('/doctor/claim/:chatId', requireAuth, requireRole(['doctor']), async (req,res)=>{
  try {
    const { chatId } = req.params;
    const chat = await Chat.findOne({ chatId });
    if (!chat) return res.status(404).json({ error: 'Not found'});
    if (chat.doctorEmail && chat.doctorEmail !== req.user.email) {
      return res.status(409).json({ error: 'Already assigned' });
    }
    chat.doctorEmail = req.user.email;
    await chat.save();
    res.json({ message: 'Claimed', chatId: chat.chatId, doctorEmail: chat.doctorEmail });
  } catch(e){
    res.status(500).json({ error: 'Failed to claim chat' });
  }
});

// Doctor: get full chat + report
app.get('/doctor/report/:chatId', requireAuth, requireRole(['doctor','admin']), async (req,res)=>{
  try {
    const { chatId } = req.params;
    const chat = await Chat.findOne({ chatId });
    if(!chat) return res.status(404).json({ error: 'Not found'});
    if (req.user.role === 'doctor' && chat.doctorEmail && chat.doctorEmail !== req.user.email) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    // Normalize pdfPath (legacy absolute -> relative)
    if (chat.report?.pdfPath) {
      const raw = chat.report.pdfPath.replace(/\\/g,'/');
      if (!raw.startsWith('reports/')) {
        const idx = raw.lastIndexOf('/reports/');
        if (idx !== -1) {
          chat.report.pdfPath = raw.substring(idx + 1); // produce reports/filename.pdf
        }
      }
    }
    res.json(chat);
  } catch(e){
    res.status(500).json({ error: 'Failed to load report'});
  }
});
// Get all chats
app.get("/chats", async (req, res) => {
  try {
    let email = undefined;
    try {
      const token = req.cookies?.token;
      if (token) {
        const decoded = jwt.verify(token, process.env.jwt_token);
        email = decoded.email;
      }
    } catch (e) { /* ignore */ }

    const query = email ? { email } : {};
    const allChats = await Chat.find(query).sort({ createdAt: -1 });
    res.json(allChats);
  } catch (err) {
    console.error("Error fetching chats:", err);
    res.status(500).json({ error: "Failed to get chats" });
  }
});

// Get chat by ID
app.get("/chat/:chatId", async (req, res) => {
  try {
    const chat = await Chat.findOne({ chatId: req.params.chatId });
    if (!chat) {
      return res.status(404).json({ error: "Chat not found" });
    }
    res.json(chat);
  } catch (err) {
    console.error("Error fetching chat:", err);
    res.status(500).json({ error: "Failed to get chat" });
  }
});
// Delete chat by ID
app.delete("/chat/:chatId", async (req, res) => {
  const { chatId } = req.params;
  try {
    const result = await Chat.deleteOne({ chatId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Chat not found" });
    }
    res.status(200).json({ message: "Chat deleted successfully" });
  } catch (error) {
    console.error("Error deleting chat:", error);
    res.status(500).json({ error: "Internal server error" });
  }
});
app.delete("/chats", async (req, res) => {
  try {
    await Chat.deleteMany({});
    res.json({ message: "All chats deleted successfully" });
  } catch (err) {
    console.error("Error deleting chats:", err);
    res.status(500).json({ error: "Failed to delete chats" });
  }
});
 

// GET user by email
// app.get("/email/:email", async (req, res) => {
//   try {
//     const user = await User.findOne({ email: req.params.email });
//     if (!user) return res.status(404).json({ message: "User not found" });
//     res.json(user);
//   } catch (err) {
//     res.status(500).json({ message: "Server error" });
//   }
// });
app.get("/email/:email", async (req, res) => {
  try {
    console.log("Looking for email:", req.params.email); // DEBUG
    const myuser = await User.findOne({ email: req.params.email });
    if (!myuser) return res.status(404).json({ message: "User not found" });
    res.json(myuser);
  } catch (err) {
    console.error("Error in /email/:email:", err); // DEBUG
    res.status(500).json({ message: "Server error" });
  }
});




// Start server
app.listen(PORT, () => console.log(`🚀 Server running at http://localhost:${PORT}`));
