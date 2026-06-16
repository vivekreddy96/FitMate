require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const db = require('./models/db');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Load workouts list
const workoutsPath = path.join(__dirname, 'data', 'workouts.json');
let workoutsData = {};
try {
  workoutsData = JSON.parse(fs.readFileSync(workoutsPath, 'utf8'));
} catch (err) {
  console.error('Workouts library could not be loaded, using empty set', err);
}

// MongoDB Connection with automatic local DB fallback
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/fitmate';
const PORT = process.env.PORT || 5005;

console.log('Attempting database connection...');
mongoose.connect(MONGO_URI, {
  serverSelectionTimeoutMS: 2000 // Quick timeout to fallback fast if local Mongo isn't running
})
.then(() => {
  console.log('MongoDB successfully connected.');
  db.isMock = false;
})
.catch((err) => {
  console.warn('--------------------------------------------------------------');
  console.warn('WARNING: MongoDB connection failed or MONGO_URI not provided.');
  console.warn('FALLING BACK TO LOCAL FILE-BASED DATABASE (backend/data/db.json)');
  console.warn('--------------------------------------------------------------');
  db.isMock = true;
});

// Serve static uploads folder
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tracker', require('./routes/tracker'));
app.use('/api/ai', require('./routes/ai'));
app.use('/api/progress', require('./routes/progress'));

// Workouts Endpoint
app.get('/api/workouts', (req, res) => {
  res.json(workoutsData);
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    database: db.isMock ? 'Mock JSON DB' : 'MongoDB Connected',
    aiEngine: process.env.OPENAI_API_KEY ? 'OpenAI' : 'Mock Rules Engine'
  });
});

// Serve static files from the React frontend app in production
const frontendDistPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
  
  // Anything that doesn't match an API route or uploads folder, serve index.html
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api') && !req.path.startsWith('/uploads')) {
      res.sendFile(path.join(frontendDistPath, 'index.html'));
    } else {
      res.status(404).json({ error: 'Endpoint not found' });
    }
  });
} else {
  console.log('Frontend build not found at:', frontendDistPath);
  console.log('Server running in API-only mode.');
}

// Start Server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
