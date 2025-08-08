'use client'

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { Users, Calendar, Clock, UserPlus, LogOut, Stethoscope } from 'lucide-react';

export default function FrontDeskSystem() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [queue, setQueue] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  
  // Login state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Queue form state
  const [patientName, setPatientName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [reason, setReason] = useState('');
  
  // Appointment form state
  const [appointmentData, setAppointmentData] = useState({
    patientName: '',
    phoneNumber: '',
    doctorId: '',
    date: '',
    time: '',
    reason: ''
  });

  const [isAddPatientOpen, setIsAddPatientOpen] = useState(false);
  const [isBookAppointmentOpen, setIsBookAppointmentOpen] = useState(false);

  // Check authentication on load
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      const userData = localStorage.getItem('user');
      if (userData) {
        setUser(JSON.parse(userData));
      }
    }
    setLoading(false);
  }, []);

  // Fetch data when user is authenticated
  useEffect(() => {
    if (user) {
      fetchQueue();
      fetchDoctors();
      fetchAppointments();
      // Refresh data every 30 seconds for real-time updates
      const interval = setInterval(() => {
        fetchQueue();
        fetchAppointments();
      }, 30000);
      return () => clearInterval(interval);
    }
  }, [user]);

  const apiCall = async (endpoint, options = {}) => {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
      },
      ...options,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Something went wrong');
    }

    return response.json();
  };

  const login = async (e) => {
    e.preventDefault();
    try {
      const data = await apiCall('auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      toast.success('Login successful!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  };

  const fetchQueue = async () => {
    try {
      const data = await apiCall('queue');
      setQueue(data);
    } catch (error) {
      console.error('Error fetching queue:', error);
    }
  };

  const fetchDoctors = async () => {
    try {
      const data = await apiCall('doctors');
      setDoctors(data);
    } catch (error) {
      console.error('Error fetching doctors:', error);
    }
  };

  const fetchAppointments = async () => {
    try {
      const data = await apiCall('appointments');
      setAppointments(data);
    } catch (error) {
      console.error('Error fetching appointments:', error);
    }
  };

  const addPatientToQueue = async (e) => {
    e.preventDefault();
    try {
      await apiCall('queue', {
        method: 'POST',
        body: JSON.stringify({ patientName, phoneNumber, reason }),
      });
      
      toast.success('Patient added to queue!');
      setPatientName('');
      setPhoneNumber('');
      setReason('');
      setIsAddPatientOpen(false);
      fetchQueue();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const updateQueueStatus = async (queueId, newStatus) => {
    try {
      await apiCall(`queue/${queueId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      
      toast.success('Status updated!');
      fetchQueue();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const removeFromQueue = async (queueId) => {
    try {
      await apiCall(`queue/${queueId}`, {
        method: 'DELETE',
      });
      
      toast.success('Patient removed from queue!');
      fetchQueue();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const bookAppointment = async (e) => {
    e.preventDefault();
    try {
      await apiCall('appointments', {
        method: 'POST',
        body: JSON.stringify(appointmentData),
      });
      
      toast.success('Appointment booked!');
      setAppointmentData({
        patientName: '',
        phoneNumber: '',
        doctorId: '',
        date: '',
        time: '',
        reason: ''
      });
      setIsBookAppointmentOpen(false);
      fetchAppointments();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'waiting': return 'bg-yellow-500';
      case 'with_doctor': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getAppointmentStatusColor = (status) => {
    switch (status) {
      case 'booked': return 'bg-blue-500';
      case 'completed': return 'bg-green-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-lg">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center mb-4">
              <Stethoscope className="h-8 w-8 text-blue-600 mr-2" />
              <CardTitle className="text-2xl">Front Desk System</CardTitle>
            </div>
            <CardDescription>
              Sign in to manage patient queues and appointments
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={login} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username</Label>
                <Input
                  id="username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="frontdesk"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="admin123"
                  required
                />
              </div>
              <Button type="submit" className="w-full">
                Sign In
              </Button>
            </form>
            <div className="mt-4 text-sm text-gray-600 text-center">
              Demo credentials: frontdesk / admin123
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <Stethoscope className="h-8 w-8 text-blue-600 mr-3" />
            <h1 className="text-2xl font-bold text-gray-900">Front Desk System</h1>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-600">Welcome, {user.name}</span>
            <Button variant="outline" onClick={logout}>
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        <Tabs defaultValue="queue" className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="queue" className="flex items-center">
              <Users className="h-4 w-4 mr-2" />
              Queue Management
            </TabsTrigger>
            <TabsTrigger value="appointments" className="flex items-center">
              <Calendar className="h-4 w-4 mr-2" />
              Appointments
            </TabsTrigger>
            <TabsTrigger value="doctors" className="flex items-center">
              <Stethoscope className="h-4 w-4 mr-2" />
              Doctors
            </TabsTrigger>
          </TabsList>

          {/* Queue Management Tab */}
          <TabsContent value="queue" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Patient Queue</h2>
              <Dialog open={isAddPatientOpen} onOpenChange={setIsAddPatientOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <UserPlus className="h-4 w-4 mr-2" />
                    Add Patient
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Patient to Queue</DialogTitle>
                    <DialogDescription>
                      Enter patient details to add them to the waiting queue.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={addPatientToQueue} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="patientName">Patient Name</Label>
                      <Input
                        id="patientName"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        placeholder="Enter patient name"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phoneNumber">Phone Number</Label>
                      <Input
                        id="phoneNumber"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Enter phone number"
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reason">Reason for Visit</Label>
                      <Textarea
                        id="reason"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Enter reason for visit"
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Add to Queue
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {queue.length === 0 ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-8">
                    <div className="text-center text-gray-500">
                      <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No patients in queue</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                queue.map((patient) => (
                  <Card key={patient.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center font-bold text-lg">
                            {patient.queueNumber}
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">{patient.patientName}</h3>
                            <p className="text-gray-600">{patient.phoneNumber}</p>
                            <p className="text-sm text-gray-500">{patient.reason}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className={`${getStatusColor(patient.status)} text-white`}>
                            {patient.status.replace('_', ' ').toUpperCase()}
                          </Badge>
                          <Select
                            value={patient.status}
                            onValueChange={(value) => updateQueueStatus(patient.id, value)}
                          >
                            <SelectTrigger className="w-40">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="waiting">Waiting</SelectItem>
                              <SelectItem value="with_doctor">With Doctor</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                            </SelectContent>
                          </Select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => removeFromQueue(patient.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Appointments Tab */}
          <TabsContent value="appointments" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-semibold">Appointments</h2>
              <Dialog open={isBookAppointmentOpen} onOpenChange={setIsBookAppointmentOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Calendar className="h-4 w-4 mr-2" />
                    Book Appointment
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle>Book New Appointment</DialogTitle>
                    <DialogDescription>
                      Schedule an appointment for a patient with a doctor.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={bookAppointment} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="appointmentPatientName">Patient Name</Label>
                        <Input
                          id="appointmentPatientName"
                          value={appointmentData.patientName}
                          onChange={(e) => setAppointmentData({...appointmentData, patientName: e.target.value})}
                          placeholder="Enter patient name"
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="appointmentPhoneNumber">Phone Number</Label>
                        <Input
                          id="appointmentPhoneNumber"
                          value={appointmentData.phoneNumber}
                          onChange={(e) => setAppointmentData({...appointmentData, phoneNumber: e.target.value})}
                          placeholder="Enter phone number"
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="doctor">Doctor</Label>
                      <Select
                        value={appointmentData.doctorId}
                        onValueChange={(value) => setAppointmentData({...appointmentData, doctorId: value})}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select a doctor" />
                        </SelectTrigger>
                        <SelectContent>
                          {doctors.map((doctor) => (
                            <SelectItem key={doctor.id} value={doctor.id}>
                              {doctor.name} - {doctor.specialization}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="appointmentDate">Date</Label>
                        <Input
                          id="appointmentDate"
                          type="date"
                          value={appointmentData.date}
                          onChange={(e) => setAppointmentData({...appointmentData, date: e.target.value})}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="appointmentTime">Time</Label>
                        <Input
                          id="appointmentTime"
                          type="time"
                          value={appointmentData.time}
                          onChange={(e) => setAppointmentData({...appointmentData, time: e.target.value})}
                          required
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="appointmentReason">Reason</Label>
                      <Textarea
                        id="appointmentReason"
                        value={appointmentData.reason}
                        onChange={(e) => setAppointmentData({...appointmentData, reason: e.target.value})}
                        placeholder="Enter reason for appointment"
                      />
                    </div>
                    <Button type="submit" className="w-full">
                      Book Appointment
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid gap-4">
              {appointments.length === 0 ? (
                <Card>
                  <CardContent className="flex items-center justify-center py-8">
                    <div className="text-center text-gray-500">
                      <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No appointments scheduled</p>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                appointments.map((appointment) => (
                  <Card key={appointment.id}>
                    <CardContent className="p-6">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="bg-green-600 text-white rounded-full w-12 h-12 flex items-center justify-center">
                            <Calendar className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">{appointment.patientName}</h3>
                            <p className="text-gray-600">{appointment.phoneNumber}</p>
                            <p className="text-sm text-gray-500">
                              Dr. {appointment.doctorName} • {appointment.date} at {appointment.time}
                            </p>
                            <p className="text-sm text-gray-500">{appointment.reason}</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className={`${getAppointmentStatusColor(appointment.status)} text-white`}>
                            {appointment.status.toUpperCase()}
                          </Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          {/* Doctors Tab */}
          <TabsContent value="doctors" className="space-y-6">
            <h2 className="text-xl font-semibold">Available Doctors</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <Card key={doctor.id}>
                  <CardContent className="p-6">
                    <div className="text-center">
                      <div className="bg-blue-100 text-blue-600 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4">
                        <Stethoscope className="h-8 w-8" />
                      </div>
                      <h3 className="font-semibold text-lg">{doctor.name}</h3>
                      <p className="text-gray-600">{doctor.specialization}</p>
                      <p className="text-sm text-gray-500 mt-2">
                        {doctor.gender} • {doctor.location}
                      </p>
                      <Badge variant="outline" className="mt-2">
                        {doctor.isActive ? 'Available' : 'Unavailable'}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}