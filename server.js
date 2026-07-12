/**
 * SafetyNet Backend API & Real-time Server
 * * Tech Stack: 
 * - Node.js & Express (API Routing)
 * - Socket.io (Real-time Live Location & Nearby User Sync)
 * - Twilio (SMS Gateway Integration for Offline Mode)
 * - MongoDB (Cloud Services & User Data)
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const twilio = require('twilio');
const mongoose = require('mongoose');
const cors = require('cors');

// --- Configuration & Environment Variables ---
const PORT = process.env.PORT || 5000;
const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || 'your_twilio_sid';
const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || 'your_twilio_token';
const TWILIO_PHONE_NUMBER = process.env.TWILIO_PHONE_NUMBER || '+1234567890';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/safetynet';

// Initialize Apps
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // In production, restrict this to your frontend URL
    methods: ["GET", "POST"]
  }
});
const smsClient = twilio(TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN);

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // For parsing Twilio Webhooks

// --- Database Connection (Cloud Services) ---
/* mongoose.connect(MONGODB_URI)
  .then(() => console.log('✅ Cloud Database Connected'))
  .catch(err => console.error('Database connection error:', err));
*/

// --- 1. REST API ENDPOINTS ---

// Health Check
app.get('/api/status', (req, res) => {
  res.json({ status: 'Online', service: 'SafetyNet Cloud Services active' });
});

// Fetch Trusted Contacts (Simulating Cloud Sync)
app.get('/api/users/:userId/contacts', async (req, res) => {
  // In a real app, fetch from MongoDB
  const contacts = [
    { id: 1, name: 'Mom', phone: '+12345678900', relation: 'Family' },
    { id: 2, name: 'Brother', phone: '+19876543210', relation: 'Family' }
  ];
  res.json(contacts);
});

// Offline Mode Webhook: Twilio SMS Gateway Integration
// When a user has no internet, their app sends an SMS to this Twilio number.
// Twilio forwards that SMS to this endpoint, bringing them back "Online".
app.post('/api/sms/webhook', async (req, res) => {
  const incomingMsg = req.body.Body; // e.g., "SOS! GPS: 40.7128,-74.0060"
  const fromNumber = req.body.From;

  console.log(`🚨 [OFFLINE ALERT] SMS received from ${fromNumber}: ${incomingMsg}`);

  // Extract GPS coordinates from the text message
  const gpsMatch = incomingMsg.match(/GPS:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  
  if (gpsMatch) {
    const lat = parseFloat(gpsMatch[1]);
    const lng = parseFloat(gpsMatch[2]);

    // Broadcast this offline user's location to connected emergency dashboards
    io.emit('offline_user_alert', {
      phone: fromNumber,
      location: { lat, lng },
      timestamp: new Date()
    });

    // Notify their trusted contacts via SMS
    try {
      await smsClient.messages.create({
        body: `EMERGENCY ALERT: User ${fromNumber} triggered an SOS. Last known location (Offline via SMS): https://maps.google.com/?q=${lat},${lng}`,
        from: TWILIO_PHONE_NUMBER,
        to: '+12345678900' // Replace with actual trusted contact DB lookup
      });
      console.log('✅ Emergency SMS forwarded to trusted contacts.');
    } catch (error) {
      console.error('Failed to send SMS:', error.message);
    }
  }

  // Acknowledge receipt to Twilio
  res.status(200).send('<Response></Response>');
});


// --- 2. WEBSOCKETS (Live Location & Nearby Users) ---

// Keep track of active users for "Nearby User Notification"
const activeUsers = new Map(); 

io.on('connection', (socket) => {
  console.log(`📱 User connected to Cloud Node: ${socket.id}`);

  // User connects and registers their current location
  socket.on('register_user', (userData) => {
    activeUsers.set(socket.id, {
      userId: userData.userId,
      lat: userData.lat,
      lng: userData.lng,
      isDistress: false
    });
    console.log(`User ${userData.userId} registered location.`);
  });

  // User updates live location during an active SOS
  socket.on('update_location', (data) => {
    const user = activeUsers.get(socket.id);
    if (user) {
      user.lat = data.lat;
      user.lng = data.lng;
      activeUsers.set(socket.id, user);

      // If in distress, broadcast live tracking to contacts/authorities
      if (user.isDistress) {
        io.emit(`tracking_update_${user.userId}`, { lat: data.lat, lng: data.lng });
      }
    }
  });

  // Trigger Online SOS Alert
  socket.on('trigger_sos', async (data) => {
    console.log(`🚨 [ONLINE ALERT] SOS Triggered by user: ${socket.id}`);
    
    const user = activeUsers.get(socket.id);
    if (user) user.isDistress = true;

    // 1. Notify Nearby Users (Simulated logic)
    const nearbyUsers = findNearbyUsers(data.lat, data.lng, 500); // 500 meters
    nearbyUsers.forEach(nearbyUserSocketId => {
      io.to(nearbyUserSocketId).emit('nearby_emergency_alert', {
        distressUserLocation: { lat: data.lat, lng: data.lng },
        distance: "Approx 300m"
      });
    });

    // 2. Send SMS to Trusted Contacts (Cloud -> SMS Gateway)
    try {
      await smsClient.messages.create({
        body: `EMERGENCY ALERT: Your contact has triggered an SOS. View live location: https://yourapp.com/track/${socket.id}`,
        from: TWILIO_PHONE_NUMBER,
        to: '+12345678900' // Mock contact
      });
    } catch (error) {
      console.error('Twilio SMS Error (Check credentials):', error.message);
    }

    // Confirm receipt back to the app
    socket.emit('sos_confirmed', { status: 'Alert broadcasted to contacts and nearby users.' });
  });

  // Cancel SOS Alert
  socket.on('cancel_sos', () => {
    console.log(`✅ SOS Cancelled by user: ${socket.id}`);
    const user = activeUsers.get(socket.id);
    if (user) user.isDistress = false;
    
    // Broadcast cancellation
    io.emit('sos_cancelled', { userId: socket.id });
  });

  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    activeUsers.delete(socket.id);
  });
});

// --- Utility Functions ---

// Helper function to calculate distances (Haversine formula) for Nearby Notification
function findNearbyUsers(distressLat, distressLng, radiusInMeters) {
  const nearbyIds = [];
  activeUsers.forEach((user, socketId) => {
    // Basic mock logic. In a real app, you would calculate the true distance 
    // between (distressLat, distressLng) and (user.lat, user.lng).
    if (!user.isDistress) {
       nearbyIds.push(socketId); 
    }
  });
  return nearbyIds; 
}


// --- Start Server ---
server.listen(PORT, () => {
  console.log(`
  🛡️  SafetyNet Cloud Backend Running
  -----------------------------------
  🚀 API Server listening on port ${PORT}
  📡 WebSockets enabled for Live Location
  ✉️  SMS Gateway webhook ready at /api/sms/webhook
  `);
});