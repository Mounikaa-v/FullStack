#!/usr/bin/env python3
"""
Comprehensive Backend API Testing for Front Desk System
Tests authentication, queue management, doctor management, appointments, and database initialization
"""

import requests
import json
import time
from datetime import datetime, timedelta

# Configuration
BASE_URL = "http://localhost:3000/api"
AUTH_TOKEN = None

def print_test_result(test_name, success, message="", data=None):
    """Print formatted test results"""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} {test_name}")
    if message:
        print(f"   {message}")
    if data and not success:
        print(f"   Response: {data}")
    print()

def make_request(method, endpoint, data=None, auth_required=True):
    """Make HTTP request with proper headers"""
    url = f"{BASE_URL}/{endpoint.lstrip('/')}"
    headers = {'Content-Type': 'application/json'}
    
    if auth_required and AUTH_TOKEN:
        headers['Authorization'] = f'Bearer {AUTH_TOKEN}'
    
    try:
        if method == 'GET':
            response = requests.get(url, headers=headers, timeout=30)
        elif method == 'POST':
            response = requests.post(url, headers=headers, json=data, timeout=30)
        elif method == 'PUT':
            response = requests.put(url, headers=headers, json=data, timeout=30)
        elif method == 'DELETE':
            response = requests.delete(url, headers=headers, timeout=30)
        
        return response
    except requests.exceptions.Timeout:
        print(f"Request timeout for {method} {url}")
        return None
    except requests.exceptions.ConnectionError:
        print(f"Connection error for {method} {url}")
        return None
    except requests.exceptions.RequestException as e:
        print(f"Request failed: {e}")
        return None

def test_database_initialization():
    """Test database initialization and API root endpoint"""
    print("=== TESTING DATABASE INITIALIZATION ===")
    
    # Test root endpoint to trigger initialization
    response = make_request('GET', '/', auth_required=False)
    if response and response.status_code == 200:
        try:
            data = response.json()
            print_test_result("Database initialization trigger", True, f"Response: {data}")
        except:
            print_test_result("Database initialization trigger", False, "Invalid JSON response")
    else:
        print_test_result("Database initialization trigger", False, f"Status: {response.status_code if response else 'No response'}")

def test_authentication():
    """Test JWT authentication system"""
    global AUTH_TOKEN
    print("=== TESTING AUTHENTICATION SYSTEM ===")
    
    # Test login with correct credentials
    login_data = {
        "username": "frontdesk",
        "password": "admin123"
    }
    
    response = make_request('POST', 'auth/login', login_data, auth_required=False)
    if response and response.status_code == 200:
        try:
            data = response.json()
            if 'token' in data and 'user' in data:
                AUTH_TOKEN = data['token']
                user_info = data['user']
                print_test_result("Login with valid credentials", True, 
                                f"Token received, User: {user_info.get('name', 'Unknown')}")
            else:
                print_test_result("Login with valid credentials", False, "Missing token or user in response", data)
        except:
            print_test_result("Login with valid credentials", False, "Invalid JSON response")
    else:
        print_test_result("Login with valid credentials", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test login with invalid credentials
    invalid_login = {
        "username": "frontdesk",
        "password": "wrongpassword"
    }
    
    response = make_request('POST', 'auth/login', invalid_login, auth_required=False)
    if response and response.status_code == 401:
        print_test_result("Login with invalid credentials", True, "Correctly rejected invalid credentials")
    elif response:
        print_test_result("Login with invalid credentials", False, 
                        f"Expected 401, got {response.status_code}")
    else:
        print_test_result("Login with invalid credentials", False, "No response received")
    
    # Test accessing protected endpoint without token
    response = make_request('GET', 'queue', auth_required=False)
    if response and response.status_code == 401:
        print_test_result("Access protected endpoint without token", True, "Correctly rejected unauthorized access")
    elif response:
        print_test_result("Access protected endpoint without token", False, 
                        f"Expected 401, got {response.status_code}")
    else:
        print_test_result("Access protected endpoint without token", False, "No response received")

def test_queue_management():
    """Test queue management API"""
    print("=== TESTING QUEUE MANAGEMENT API ===")
    
    if not AUTH_TOKEN:
        print_test_result("Queue Management", False, "No auth token available")
        return
    
    # Test getting empty queue
    response = make_request('GET', 'queue')
    if response and response.status_code == 200:
        try:
            queue_data = response.json()
            print_test_result("Get current queue", True, f"Queue has {len(queue_data)} entries")
        except:
            print_test_result("Get current queue", False, "Invalid JSON response")
    else:
        print_test_result("Get current queue", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test getting next queue number
    response = make_request('GET', 'queue/next-number')
    if response and response.status_code == 200:
        try:
            data = response.json()
            next_number = data.get('nextNumber', 0)
            print_test_result("Get next queue number", True, f"Next number: {next_number}")
        except:
            print_test_result("Get next queue number", False, "Invalid JSON response")
    else:
        print_test_result("Get next queue number", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test adding patient to queue
    patient_data = {
        "patientName": "John Doe",
        "phoneNumber": "555-1234",
        "reason": "General checkup"
    }
    
    response = make_request('POST', 'queue', patient_data)
    queue_entry_id = None
    if response and response.status_code == 200:
        try:
            data = response.json()
            queue_entry_id = data.get('id')
            queue_number = data.get('queueNumber')
            print_test_result("Add patient to queue", True, 
                            f"Patient added with queue number {queue_number}, ID: {queue_entry_id}")
        except:
            print_test_result("Add patient to queue", False, "Invalid JSON response")
    else:
        print_test_result("Add patient to queue", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test adding another patient
    patient_data2 = {
        "patientName": "Jane Smith",
        "phoneNumber": "555-5678",
        "reason": "Follow-up appointment"
    }
    
    response = make_request('POST', 'queue', patient_data2)
    queue_entry_id2 = None
    if response and response.status_code == 200:
        try:
            data = response.json()
            queue_entry_id2 = data.get('id')
            queue_number2 = data.get('queueNumber')
            print_test_result("Add second patient to queue", True, 
                            f"Patient added with queue number {queue_number2}")
        except:
            print_test_result("Add second patient to queue", False, "Invalid JSON response")
    else:
        print_test_result("Add second patient to queue", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test updating queue status
    if queue_entry_id:
        status_update = {"status": "with_doctor"}
        response = make_request('PUT', f'queue/{queue_entry_id}/status', status_update)
        if response and response.status_code == 200:
            print_test_result("Update queue status", True, "Status updated to 'with_doctor'")
        else:
            print_test_result("Update queue status", False, 
                            f"Status: {response.status_code if response else 'No response'}")
    
    # Test removing patient from queue
    if queue_entry_id2:
        response = make_request('DELETE', f'queue/{queue_entry_id2}')
        if response and response.status_code == 200:
            print_test_result("Remove patient from queue", True, "Patient removed successfully")
        else:
            print_test_result("Remove patient from queue", False, 
                            f"Status: {response.status_code if response else 'No response'}")

def test_doctor_management():
    """Test doctor management API"""
    print("=== TESTING DOCTOR MANAGEMENT API ===")
    
    if not AUTH_TOKEN:
        print_test_result("Doctor Management", False, "No auth token available")
        return
    
    # Test getting list of doctors
    response = make_request('GET', 'doctors')
    doctors_list = []
    if response and response.status_code == 200:
        try:
            doctors_list = response.json()
            if len(doctors_list) >= 2:
                print_test_result("Get doctors list", True, 
                                f"Found {len(doctors_list)} doctors")
                for doctor in doctors_list:
                    print(f"   - {doctor.get('name', 'Unknown')} ({doctor.get('specialization', 'Unknown')})")
            else:
                print_test_result("Get doctors list", False, "Expected at least 2 sample doctors")
        except:
            print_test_result("Get doctors list", False, "Invalid JSON response")
    else:
        print_test_result("Get doctors list", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    return doctors_list

def test_appointment_management():
    """Test appointment management API"""
    print("=== TESTING APPOINTMENT MANAGEMENT API ===")
    
    if not AUTH_TOKEN:
        print_test_result("Appointment Management", False, "No auth token available")
        return
    
    # First get doctors to use valid doctor ID
    doctors = test_doctor_management()
    if not doctors:
        print_test_result("Appointment Management", False, "No doctors available for testing")
        return
    
    doctor_id = doctors[0].get('id')
    doctor_name = doctors[0].get('name', 'Unknown')
    
    # Test getting appointments list
    response = make_request('GET', 'appointments')
    if response and response.status_code == 200:
        try:
            appointments = response.json()
            print_test_result("Get appointments list", True, f"Found {len(appointments)} appointments")
        except:
            print_test_result("Get appointments list", False, "Invalid JSON response")
    else:
        print_test_result("Get appointments list", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test booking new appointment
    tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
    appointment_data = {
        "patientName": "Alice Johnson",
        "phoneNumber": "555-9999",
        "doctorId": doctor_id,
        "date": tomorrow,
        "time": "10:00",
        "reason": "Regular checkup"
    }
    
    response = make_request('POST', 'appointments', appointment_data)
    appointment_id = None
    if response and response.status_code == 200:
        try:
            data = response.json()
            appointment_id = data.get('id')
            print_test_result("Book new appointment", True, 
                            f"Appointment booked with Dr. {doctor_name} for {tomorrow}")
        except:
            print_test_result("Book new appointment", False, "Invalid JSON response")
    else:
        print_test_result("Book new appointment", False, 
                        f"Status: {response.status_code if response else 'No response'}")
    
    # Test booking appointment with invalid doctor
    invalid_appointment = {
        "patientName": "Bob Wilson",
        "phoneNumber": "555-8888",
        "doctorId": "invalid-doctor-id",
        "date": tomorrow,
        "time": "11:00",
        "reason": "Consultation"
    }
    
    response = make_request('POST', 'appointments', invalid_appointment)
    if response and response.status_code == 404:
        print_test_result("Book appointment with invalid doctor", True, "Correctly rejected invalid doctor ID")
    elif response:
        print_test_result("Book appointment with invalid doctor", False, 
                        f"Expected 404, got {response.status_code}")
    else:
        print_test_result("Book appointment with invalid doctor", False, "No response received")
    
    # Test updating appointment status
    if appointment_id:
        status_update = {"status": "completed"}
        response = make_request('PUT', f'appointments/{appointment_id}/status', status_update)
        if response and response.status_code == 200:
            print_test_result("Update appointment status", True, "Status updated to 'completed'")
        else:
            print_test_result("Update appointment status", False, 
                            f"Status: {response.status_code if response else 'No response'}")
    
    # Test canceling appointment
    if appointment_id:
        response = make_request('DELETE', f'appointments/{appointment_id}')
        if response and response.status_code == 200:
            print_test_result("Cancel appointment", True, "Appointment canceled successfully")
        else:
            print_test_result("Cancel appointment", False, 
                            f"Status: {response.status_code if response else 'No response'}")

def run_all_tests():
    """Run all backend API tests in priority order"""
    print("🏥 FRONT DESK SYSTEM - BACKEND API TESTING")
    print("=" * 50)
    print(f"Testing against: {BASE_URL}")
    print()
    
    # Test in priority order as specified
    test_database_initialization()
    test_authentication()
    test_queue_management()
    test_appointment_management()
    
    print("=" * 50)
    print("✅ BACKEND API TESTING COMPLETED")
    print(f"🔑 Auth Token: {'Available' if AUTH_TOKEN else 'Not Available'}")

if __name__ == "__main__":
    run_all_tests()