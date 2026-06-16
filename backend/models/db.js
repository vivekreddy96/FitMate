const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

// --- schemas for MongoDB ---
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  age: { type: Number, default: 25 },
  height: { type: Number, default: 170 }, // cm
  weight: { type: Number, default: 70 }, // kg
  goalWeight: { type: Number, default: 65 }, // kg
  gender: { type: String, default: 'Other' },
  activityLevel: { type: String, default: 'Moderately Active' },
  targetCalories: { type: Number, default: 2000 },
  targetWater: { type: Number, default: 3000 }, // ml
  targetSteps: { type: Number, default: 10000 },
  streakCount: { type: Number, default: 0 },
  lastActiveDate: { type: String, default: '' }, // YYYY-MM-DD
  badges: [{ type: String }],
  createdAt: { type: Date, default: Date.now }
});

const weightLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  weight: { type: Number, required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  createdAt: { type: Date, default: Date.now }
});

const activityLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  waterIntake: { type: Number, default: 0 }, // ml
  steps: { type: Number, default: 0 },
  caloriesConsumed: { type: Number, default: 0 },
  caloriesBurned: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const chatMessageSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  sender: { type: String, enum: ['user', 'ai'], required: true },
  message: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const progressPhotoSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // YYYY-MM-DD
  photoType: { type: String, enum: ['front', 'side', 'back'], required: true },
  photoUrl: { type: String, required: true }, // relative upload url, e.g. /uploads/123_front.jpg
  isPrivate: { type: Boolean, default: true },
  aiAnalysis: {
    fatLossProgress: { type: String, default: '' },
    waistReduction: { type: String, default: '' },
    postureImprovements: { type: String, default: '' },
    muscleDevelopment: { type: String, default: '' },
    overallTransformation: { type: String, default: '' },
    progressScore: { type: Number, default: 0 },
    percentageImprovement: { type: Number, default: 0 },
    recommendations: { type: String, default: '' }
  },
  createdAt: { type: Date, default: Date.now }
});

const MongoUser = mongoose.model('User', userSchema);
const MongoWeightLog = mongoose.model('WeightLog', weightLogSchema);
const MongoActivityLog = mongoose.model('ActivityLog', activityLogSchema);
const MongoChatMessage = mongoose.model('ChatMessage', chatMessageSchema);
const MongoProgressPhoto = mongoose.model('ProgressPhoto', progressPhotoSchema);

// --- file-based Mock DB Engine ---
const MOCK_DB_PATH = path.join(__dirname, '..', 'data', 'db.json');

// Ensure data folder exists
const dataDir = path.dirname(MOCK_DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

function loadMockData() {
  if (!fs.existsSync(MOCK_DB_PATH)) {
    const defaultData = { users: [], weightLogs: [], activityLogs: [], chatMessages: [], progressPhotos: [] };
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
  try {
    const data = JSON.parse(fs.readFileSync(MOCK_DB_PATH, 'utf8'));
    if (!data.users) data.users = [];
    if (!data.weightLogs) data.weightLogs = [];
    if (!data.activityLogs) data.activityLogs = [];
    if (!data.chatMessages) data.chatMessages = [];
    if (!data.progressPhotos) data.progressPhotos = [];
    return data;
  } catch (e) {
    console.error('Failed to parse mock database, resetting', e);
    const defaultData = { users: [], weightLogs: [], activityLogs: [], chatMessages: [], progressPhotos: [] };
    fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
}

function saveMockData(data) {
  fs.writeFileSync(MOCK_DB_PATH, JSON.stringify(data, null, 2));
}

// Generate unique mock ID
function generateId() {
  return Math.random().toString(36).substring(2, 9) + Date.now().toString(36);
}

// Unified interface matching basic Mongoose operations
const db = {
  isMock: false,

  User: {
    findOne: async (query) => {
      if (!db.isMock) {
        try { return await MongoUser.findOne(query); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      return data.users.find(u => {
        for (let key in query) {
          if (u[key] !== query[key]) return false;
        }
        return true;
      }) || null;
    },

    findById: async (id) => {
      if (!db.isMock) {
        try { return await MongoUser.findById(id); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const user = data.users.find(u => u._id === id || u.id === id);
      return user || null;
    },

    create: async (userData) => {
      if (!db.isMock) {
        try { return await MongoUser.create(userData); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const newUser = {
        _id: generateId(),
        streakCount: 0,
        lastActiveDate: '',
        badges: [],
        age: 25,
        height: 170,
        weight: 70,
        goalWeight: 65,
        gender: 'Other',
        activityLevel: 'Moderately Active',
        targetCalories: 2000,
        targetWater: 3000,
        targetSteps: 10000,
        createdAt: new Date().toISOString(),
        ...userData
      };
      data.users.push(newUser);
      saveMockData(data);
      return newUser;
    },

    findByIdAndUpdate: async (id, update, options = {}) => {
      if (!db.isMock) {
        try { return await MongoUser.findByIdAndUpdate(id, update, { new: true, ...options }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const idx = data.users.findIndex(u => u._id === id || u.id === id);
      if (idx === -1) return null;

      let fieldsToUpdate = update.$set || update;
      let fieldsToPush = update.$push || null;

      data.users[idx] = { ...data.users[idx], ...fieldsToUpdate };

      if (fieldsToPush) {
        for (let key in fieldsToPush) {
          if (!data.users[idx][key]) data.users[idx][key] = [];
          if (Array.isArray(fieldsToPush[key])) {
            data.users[idx][key].push(...fieldsToPush[key]);
          } else {
            data.users[idx][key].push(fieldsToPush[key]);
          }
        }
      }

      saveMockData(data);
      return data.users[idx];
    }
  },

  WeightLog: {
    find: async (query) => {
      if (!db.isMock) {
        try { return await MongoWeightLog.find(query).sort({ date: 1 }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let logs = data.weightLogs.filter(log => {
        for (let key in query) {
          if (log[key] !== query[key]) return false;
        }
        return true;
      });
      return logs.sort((a, b) => a.date.localeCompare(b.date));
    },

    create: async (logData) => {
      if (!db.isMock) {
        try { return await MongoWeightLog.create(logData); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const newLog = {
        _id: generateId(),
        createdAt: new Date().toISOString(),
        ...logData
      };
      data.weightLogs.push(newLog);
      saveMockData(data);
      return newLog;
    }
  },

  ActivityLog: {
    findOne: async (query) => {
      if (!db.isMock) {
        try { return await MongoActivityLog.findOne(query); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      return data.activityLogs.find(log => {
        for (let key in query) {
          if (log[key] !== query[key]) return false;
        }
        return true;
      }) || null;
    },

    create: async (logData) => {
      if (!db.isMock) {
        try { return await MongoActivityLog.create(logData); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const newLog = {
        _id: generateId(),
        waterIntake: 0,
        steps: 0,
        caloriesConsumed: 0,
        caloriesBurned: 0,
        createdAt: new Date().toISOString(),
        ...logData
      };
      data.activityLogs.push(newLog);
      saveMockData(data);
      return newLog;
    },

    findOneAndUpdate: async (query, update, options = {}) => {
      if (!db.isMock) {
        try { return await MongoActivityLog.findOneAndUpdate(query, update, { new: true, upsert: true, ...options }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let log = data.activityLogs.find(l => {
        for (let key in query) {
          if (l[key] !== query[key]) return false;
        }
        return true;
      });

      let fieldsToUpdate = update.$set || update;
      let fieldsToInc = update.$inc || null;

      if (!log) {
        if (options.upsert) {
          log = {
            _id: generateId(),
            userId: query.userId,
            date: query.date,
            waterIntake: 0,
            steps: 0,
            caloriesConsumed: 0,
            caloriesBurned: 0,
            createdAt: new Date().toISOString()
          };
          data.activityLogs.push(log);
        } else {
          return null;
        }
      }

      if (fieldsToUpdate) {
        Object.assign(log, fieldsToUpdate);
      }
      if (fieldsToInc) {
        for (let key in fieldsToInc) {
          log[key] = (log[key] || 0) + fieldsToInc[key];
        }
      }

      saveMockData(data);
      return log;
    }
  },

  ChatMessage: {
    find: async (query) => {
      if (!db.isMock) {
        try { return await MongoChatMessage.find(query).sort({ createdAt: 1 }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let msgs = data.chatMessages.filter(m => {
        for (let key in query) {
          if (m[key] !== query[key]) return false;
        }
        return true;
      });
      return msgs.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    },

    create: async (msgData) => {
      if (!db.isMock) {
        try { return await MongoChatMessage.create(msgData); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const newMsg = {
        _id: generateId(),
        createdAt: new Date().toISOString(),
        ...msgData
      };
      data.chatMessages.push(newMsg);
      saveMockData(data);
      return newMsg;
    }
  },

  ProgressPhoto: {
    find: async (query) => {
      if (!db.isMock) {
        try { return await MongoProgressPhoto.find(query).sort({ date: -1 }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let photos = data.progressPhotos.filter(p => {
        for (let key in query) {
          if (p[key] !== query[key]) return false;
        }
        return true;
      });
      return photos.sort((a, b) => b.date.localeCompare(a.date));
    },

    create: async (photoData) => {
      if (!db.isMock) {
        try { return await MongoProgressPhoto.create(photoData); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      const newPhoto = {
        _id: generateId(),
        isPrivate: true,
        aiAnalysis: {
          fatLossProgress: '',
          waistReduction: '',
          postureImprovements: '',
          muscleDevelopment: '',
          overallTransformation: '',
          progressScore: 0,
          percentageImprovement: 0,
          recommendations: ''
        },
        createdAt: new Date().toISOString(),
        ...photoData
      };
      data.progressPhotos.push(newPhoto);
      saveMockData(data);
      return newPhoto;
    },

    findOneAndUpdate: async (query, update, options = {}) => {
      if (!db.isMock) {
        try { return await MongoProgressPhoto.findOneAndUpdate(query, update, { new: true, upsert: true, ...options }); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let photo = data.progressPhotos.find(p => {
        for (let key in query) {
          if (p[key] !== query[key]) return false;
        }
        return true;
      });

      let fieldsToUpdate = update.$set || update;

      if (!photo) {
        if (options.upsert) {
          photo = {
            _id: generateId(),
            userId: query.userId,
            date: query.date,
            photoType: query.photoType,
            photoUrl: fieldsToUpdate.photoUrl || '',
            isPrivate: fieldsToUpdate.isPrivate !== undefined ? fieldsToUpdate.isPrivate : true,
            aiAnalysis: fieldsToUpdate.aiAnalysis || {
              fatLossProgress: '',
              waistReduction: '',
              postureImprovements: '',
              muscleDevelopment: '',
              overallTransformation: '',
              progressScore: 0,
              percentageImprovement: 0,
              recommendations: ''
            },
            createdAt: new Date().toISOString()
          };
          data.progressPhotos.push(photo);
        } else {
          return null;
        }
      } else {
        Object.assign(photo, fieldsToUpdate);
      }

      saveMockData(data);
      return photo;
    },

    updateMany: async (query, update) => {
      if (!db.isMock) {
        try { return await MongoProgressPhoto.updateMany(query, update); } catch (e) { console.error(e); }
      }
      const data = loadMockData();
      let fieldsToUpdate = update.$set || update;

      let count = 0;
      data.progressPhotos.forEach(p => {
        let match = true;
        for (let key in query) {
          if (p[key] !== query[key]) match = false;
        }
        if (match) {
          Object.assign(p, fieldsToUpdate);
          count++;
        }
      });
      if (count > 0) saveMockData(data);
      return { modifiedCount: count };
    }
  }
};

module.exports = db;
