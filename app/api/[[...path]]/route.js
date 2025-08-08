import { NextResponse } from 'next/server';
import { MongoClient } from 'mongodb';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';

const JWT_SECRET = 'your-secret-key-change-in-production';

let client = null;

async function connectToDatabase() {
  if (!client) {
    client = new MongoClient(process.env.MONGO_URL);
    await client.connect();
  }
  return client.db(process.env.DB_NAME);
}

// Helper function to verify JWT token
function verifyToken(request) {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  
  const token = authHeader.substring(7);
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return null;
  }
}

// Initialize default data
async function initializeData() {
  const db = await connectToDatabase();
  
  // Create default front desk user if doesn't exist
  const usersCount = await db.collection('users').countDocuments();
  if (usersCount === 0) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await db.collection('users').insertOne({
      id: uuidv4(),
      username: 'frontdesk',
      password: hashedPassword,
      role: 'front_desk',
      name: 'Front Desk Staff',
      createdAt: new Date()
    });
  }
  
  // Create sample doctors if none exist
  const doctorsCount = await db.collection('doctors').countDocuments();
  if (doctorsCount === 0) {
    const sampleDoctors = [
      {
        id: uuidv4(),
        name: 'Dr. Sarah Johnson',
        specialization: 'General Practice',
        gender: 'Female',
        location: 'Room 101',
        availability: {
          monday: { start: '09:00', end: '17:00', available: true },
          tuesday: { start: '09:00', end: '17:00', available: true },
          wednesday: { start: '09:00', end: '17:00', available: true },
          thursday: { start: '09:00', end: '17:00', available: true },
          friday: { start: '09:00', end: '17:00', available: true },
          saturday: { start: '09:00', end: '13:00', available: false },
          sunday: { start: '09:00', end: '13:00', available: false }
        },
        isActive: true,
        createdAt: new Date()
      },
      {
        id: uuidv4(),
        name: 'Dr. Michael Chen',
        specialization: 'Cardiology',
        gender: 'Male',
        location: 'Room 205',
        availability: {
          monday: { start: '10:00', end: '16:00', available: true },
          tuesday: { start: '10:00', end: '16:00', available: true },
          wednesday: { start: '10:00', end: '16:00', available: true },
          thursday: { start: '10:00', end: '16:00', available: true },
          friday: { start: '10:00', end: '16:00', available: true },
          saturday: { start: '09:00', end: '13:00', available: false },
          sunday: { start: '09:00', end: '13:00', available: false }
        },
        isActive: true,
        createdAt: new Date()
      }
    ];
    await db.collection('doctors').insertMany(sampleDoctors);
  }
}

export async function GET(request, { params }) {
  try {
    const db = await connectToDatabase();
    const segments = params.path || [];
    const path = segments.join('/');
    
    if (path === '' || path === '/') {
      await initializeData();
      return NextResponse.json({ message: 'Front Desk System API' });
    }

    // Auth required for all other endpoints
    const user = verifyToken(request);
    if (!user && path !== 'auth/login') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Queue endpoints
    if (path === 'queue') {
      const queue = await db.collection('queue').find({}).sort({ queueNumber: 1 }).toArray();
      return NextResponse.json(queue);
    }

    if (path === 'queue/next-number') {
      const lastPatient = await db.collection('queue').findOne({}, { sort: { queueNumber: -1 } });
      const nextNumber = lastPatient ? lastPatient.queueNumber + 1 : 1;
      return NextResponse.json({ nextNumber });
    }

    // Doctors endpoints
    if (path === 'doctors') {
      const doctors = await db.collection('doctors').find({ isActive: true }).toArray();
      return NextResponse.json(doctors);
    }

    // Appointments endpoints
    if (path === 'appointments') {
      const appointments = await db.collection('appointments').find({}).sort({ date: 1, time: 1 }).toArray();
      return NextResponse.json(appointments);
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  try {
    const db = await connectToDatabase();
    const segments = params.path || [];
    const path = segments.join('/');
    const body = await request.json();

    // Login endpoint (no auth required)
    if (path === 'auth/login') {
      const { username, password } = body;
      const user = await db.collection('users').findOne({ username });
      
      if (!user || !await bcrypt.compare(password, user.password)) {
        return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
      }
      
      const token = jwt.sign(
        { id: user.id, username: user.username, role: user.role },
        JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      return NextResponse.json({
        token,
        user: { id: user.id, username: user.username, name: user.name, role: user.role }
      });
    }

    // Auth required for all other endpoints
    const user = verifyToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Add patient to queue
    if (path === 'queue') {
      const { patientName, phoneNumber, reason } = body;
      
      // Get next queue number
      const lastPatient = await db.collection('queue').findOne({}, { sort: { queueNumber: -1 } });
      const queueNumber = lastPatient ? lastPatient.queueNumber + 1 : 1;
      
      const queueEntry = {
        id: uuidv4(),
        queueNumber,
        patientName,
        phoneNumber,
        reason: reason || 'General consultation',
        status: 'waiting',
        addedAt: new Date(),
        addedBy: user.id
      };
      
      await db.collection('queue').insertOne(queueEntry);
      return NextResponse.json(queueEntry);
    }

    // Create appointment
    if (path === 'appointments') {
      const { patientName, phoneNumber, doctorId, date, time, reason } = body;
      
      // Check if doctor is available
      const doctor = await db.collection('doctors').findOne({ id: doctorId, isActive: true });
      if (!doctor) {
        return NextResponse.json({ error: 'Doctor not found' }, { status: 404 });
      }
      
      const appointment = {
        id: uuidv4(),
        patientName,
        phoneNumber,
        doctorId,
        doctorName: doctor.name,
        date,
        time,
        reason: reason || 'Regular checkup',
        status: 'booked',
        createdAt: new Date(),
        createdBy: user.id
      };
      
      await db.collection('appointments').insertOne(appointment);
      return NextResponse.json(appointment);
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PUT(request, { params }) {
  try {
    const db = await connectToDatabase();
    const segments = params.path || [];
    const path = segments.join('/');
    const body = await request.json();

    // Auth required
    const user = verifyToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Update queue status
    if (path.startsWith('queue/') && path.includes('/status')) {
      const queueId = path.split('/')[1];
      const { status } = body;
      
      const result = await db.collection('queue').updateOne(
        { id: queueId },
        { 
          $set: { 
            status,
            updatedAt: new Date(),
            updatedBy: user.id
          }
        }
      );
      
      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Queue entry not found' }, { status: 404 });
      }
      
      return NextResponse.json({ success: true });
    }

    // Update appointment status
    if (path.startsWith('appointments/') && path.includes('/status')) {
      const appointmentId = path.split('/')[1];
      const { status } = body;
      
      const result = await db.collection('appointments').updateOne(
        { id: appointmentId },
        { 
          $set: { 
            status,
            updatedAt: new Date(),
            updatedBy: user.id
          }
        }
      );
      
      if (result.matchedCount === 0) {
        return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
      }
      
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  try {
    const db = await connectToDatabase();
    const segments = params.path || [];
    const path = segments.join('/');

    // Auth required
    const user = verifyToken(request);
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Remove from queue
    if (path.startsWith('queue/')) {
      const queueId = path.split('/')[1];
      
      const result = await db.collection('queue').deleteOne({ id: queueId });
      
      if (result.deletedCount === 0) {
        return NextResponse.json({ error: 'Queue entry not found' }, { status: 404 });
      }
      
      return NextResponse.json({ success: true });
    }

    // Delete appointment
    if (path.startsWith('appointments/')) {
      const appointmentId = path.split('/')[1];
      
      const result = await db.collection('appointments').deleteOne({ id: appointmentId });
      
      if (result.deletedCount === 0) {
        return NextResponse.json({ error: 'Appointment not found' }, { status: 404 });
      }
      
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Not found' }, { status: 404 });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}