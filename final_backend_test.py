#!/usr/bin/env python3
"""
Final Comprehensive Backend API Testing for Front Desk System
"""

import requests
import json
import time
from datetime import datetime, timedelta

# Configuration
BASE_URL = "http://localhost:3000/api"
AUTH_TOKEN = None

def print_test_result(test_name, success, message=""):
    """Print formatted test results"""
    status = "✅ PASS" if success else "❌ FAIL"
    print(f"{status} {test_name}")
    if message:
        print(f"   {message}")
    print()

def test_all_apis():
    """Test all backend APIs comprehensively"""
    global AUTH_TOKEN
    
    print("🏥 FRONT DESK SYSTEM - COMPREHENSIVE BACKEND API TESTING")
    print("=" * 60)
    print(f"Testing against: {BASE_URL}")
    print()
    
    # 1. Test Database Initialization
    print("=== 1. DATABASE INITIALIZATION ===")
    try:
        response = requests.get(f"{BASE_URL}/", timeout=10)
        if response.status_code == 200:
            data = response.json()
            print_test_result("Database initialization", True, f"API ready: {data.get('message', 'OK')}")
        else:
            print_test_result("Database initialization", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Database initialization", False, f"Error: {e}")
    
    # 2. Test Authentication System
    print("=== 2. AUTHENTICATION SYSTEM ===")
    
    # Valid login
    try:
        response = requests.post(f"{BASE_URL}/auth/login", 
                               json={"username": "frontdesk", "password": "admin123"}, 
                               timeout=10)
        if response.status_code == 200:
            data = response.json()
            AUTH_TOKEN = data.get('token')
            user = data.get('user', {})
            print_test_result("Valid login", True, f"Token received for {user.get('name', 'User')}")
        else:
            print_test_result("Valid login", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Valid login", False, f"Error: {e}")
    
    # Invalid login
    try:
        response = requests.post(f"{BASE_URL}/auth/login", 
                               json={"username": "frontdesk", "password": "wrongpassword"}, 
                               timeout=10)
        if response.status_code == 401:
            print_test_result("Invalid login rejection", True, "Correctly rejected invalid credentials")
        else:
            print_test_result("Invalid login rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        print_test_result("Invalid login rejection", False, f"Error: {e}")
    
    # Unauthorized access
    try:
        response = requests.get(f"{BASE_URL}/queue", timeout=10)
        if response.status_code == 401:
            print_test_result("Unauthorized access rejection", True, "Correctly rejected unauthorized access")
        else:
            print_test_result("Unauthorized access rejection", False, f"Expected 401, got {response.status_code}")
    except Exception as e:
        print_test_result("Unauthorized access rejection", False, f"Error: {e}")
    
    if not AUTH_TOKEN:
        print("❌ Cannot continue testing without authentication token")
        return
    
    headers = {"Authorization": f"Bearer {AUTH_TOKEN}", "Content-Type": "application/json"}
    
    # 3. Test Queue Management
    print("=== 3. QUEUE MANAGEMENT API ===")
    
    # Get current queue
    try:
        response = requests.get(f"{BASE_URL}/queue", headers=headers, timeout=10)
        if response.status_code == 200:
            queue = response.json()
            print_test_result("Get queue", True, f"Queue has {len(queue)} entries")
        else:
            print_test_result("Get queue", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Get queue", False, f"Error: {e}")
    
    # Get next queue number
    try:
        response = requests.get(f"{BASE_URL}/queue/next-number", headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            next_num = data.get('nextNumber', 0)
            print_test_result("Get next queue number", True, f"Next number: {next_num}")
        else:
            print_test_result("Get next queue number", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Get next queue number", False, f"Error: {e}")
    
    # Add patient to queue
    patient_id = None
    try:
        patient_data = {
            "patientName": "John Doe",
            "phoneNumber": "555-1234",
            "reason": "General checkup"
        }
        response = requests.post(f"{BASE_URL}/queue", json=patient_data, headers=headers, timeout=10)
        if response.status_code == 200:
            data = response.json()
            patient_id = data.get('id')
            queue_num = data.get('queueNumber')
            print_test_result("Add patient to queue", True, f"Added patient #{queue_num}")
        else:
            print_test_result("Add patient to queue", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Add patient to queue", False, f"Error: {e}")
    
    # Update queue status
    if patient_id:
        try:
            response = requests.put(f"{BASE_URL}/queue/{patient_id}/status", 
                                  json={"status": "with_doctor"}, headers=headers, timeout=10)
            if response.status_code == 200:
                print_test_result("Update queue status", True, "Status updated to 'with_doctor'")
            else:
                print_test_result("Update queue status", False, f"Status: {response.status_code}")
        except Exception as e:
            print_test_result("Update queue status", False, f"Error: {e}")
    
    # 4. Test Doctor Management
    print("=== 4. DOCTOR MANAGEMENT API ===")
    
    doctors = []
    try:
        response = requests.get(f"{BASE_URL}/doctors", headers=headers, timeout=10)
        if response.status_code == 200:
            doctors = response.json()
            print_test_result("Get doctors", True, f"Found {len(doctors)} doctors")
            for doc in doctors:
                print(f"   - {doc.get('name', 'Unknown')} ({doc.get('specialization', 'Unknown')})")
        else:
            print_test_result("Get doctors", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Get doctors", False, f"Error: {e}")
    
    # 5. Test Appointment Management
    print("=== 5. APPOINTMENT MANAGEMENT API ===")
    
    # Get appointments
    try:
        response = requests.get(f"{BASE_URL}/appointments", headers=headers, timeout=10)
        if response.status_code == 200:
            appointments = response.json()
            print_test_result("Get appointments", True, f"Found {len(appointments)} appointments")
        else:
            print_test_result("Get appointments", False, f"Status: {response.status_code}")
    except Exception as e:
        print_test_result("Get appointments", False, f"Error: {e}")
    
    # Book appointment
    appointment_id = None
    if doctors:
        try:
            tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
            appointment_data = {
                "patientName": "Alice Johnson",
                "phoneNumber": "555-9999",
                "doctorId": doctors[0].get('id'),
                "date": tomorrow,
                "time": "10:00",
                "reason": "Regular checkup"
            }
            response = requests.post(f"{BASE_URL}/appointments", json=appointment_data, headers=headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                appointment_id = data.get('id')
                print_test_result("Book appointment", True, f"Appointment booked for {tomorrow}")
            else:
                print_test_result("Book appointment", False, f"Status: {response.status_code}")
        except Exception as e:
            print_test_result("Book appointment", False, f"Error: {e}")
    
    # Test invalid doctor booking
    try:
        tomorrow = (datetime.now() + timedelta(days=1)).strftime('%Y-%m-%d')
        invalid_appointment = {
            "patientName": "Bob Wilson",
            "phoneNumber": "555-8888",
            "doctorId": "invalid-doctor-id",
            "date": tomorrow,
            "time": "11:00",
            "reason": "Consultation"
        }
        response = requests.post(f"{BASE_URL}/appointments", json=invalid_appointment, headers=headers, timeout=10)
        if response.status_code == 404:
            print_test_result("Invalid doctor rejection", True, "Correctly rejected invalid doctor ID")
        else:
            print_test_result("Invalid doctor rejection", False, f"Expected 404, got {response.status_code}")
    except Exception as e:
        print_test_result("Invalid doctor rejection", False, f"Error: {e}")
    
    # Update appointment status
    if appointment_id:
        try:
            response = requests.put(f"{BASE_URL}/appointments/{appointment_id}/status", 
                                  json={"status": "completed"}, headers=headers, timeout=10)
            if response.status_code == 200:
                print_test_result("Update appointment status", True, "Status updated to 'completed'")
            else:
                print_test_result("Update appointment status", False, f"Status: {response.status_code}")
        except Exception as e:
            print_test_result("Update appointment status", False, f"Error: {e}")
    
    # Delete appointment
    if appointment_id:
        try:
            response = requests.delete(f"{BASE_URL}/appointments/{appointment_id}", headers=headers, timeout=10)
            if response.status_code == 200:
                print_test_result("Delete appointment", True, "Appointment deleted successfully")
            else:
                print_test_result("Delete appointment", False, f"Status: {response.status_code}")
        except Exception as e:
            print_test_result("Delete appointment", False, f"Error: {e}")
    
    # Clean up - remove patient from queue
    if patient_id:
        try:
            response = requests.delete(f"{BASE_URL}/queue/{patient_id}", headers=headers, timeout=10)
            if response.status_code == 200:
                print_test_result("Remove patient from queue", True, "Patient removed successfully")
            else:
                print_test_result("Remove patient from queue", False, f"Status: {response.status_code}")
        except Exception as e:
            print_test_result("Remove patient from queue", False, f"Error: {e}")
    
    print("=" * 60)
    print("✅ COMPREHENSIVE BACKEND API TESTING COMPLETED")
    print(f"🔑 Authentication: {'Working' if AUTH_TOKEN else 'Failed'}")

if __name__ == "__main__":
    test_all_apis()