#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Eisenhower Matrix App
Tests authentication, task CRUD operations, and database functionality
"""

import requests
import json
import uuid
from datetime import datetime
import sys
import os

# Get backend URL from frontend .env file
def get_backend_url():
    try:
        with open('/app/frontend/.env', 'r') as f:
            for line in f:
                if line.startswith('EXPO_PUBLIC_BACKEND_URL='):
                    base_url = line.split('=')[1].strip()
                    return f"{base_url}/api"
    except Exception as e:
        print(f"Error reading frontend .env: {e}")
    
    # Fallback
    return "http://localhost:8001/api"

BASE_URL = get_backend_url()
print(f"Testing backend at: {BASE_URL}")

class BackendTester:
    def __init__(self):
        self.base_url = BASE_URL
        self.session = requests.Session()
        self.auth_token = None
        self.test_user_id = str(uuid.uuid4())[:8]
        self.test_username = f"testuser_{self.test_user_id}"
        self.test_email = f"test_{self.test_user_id}@example.com"
        self.test_password = "SecurePass123!"
        self.created_task_ids = []
        
    def log_test(self, test_name, success, details=""):
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}")
        if details:
            print(f"   Details: {details}")
        if not success:
            print(f"   This is a CRITICAL issue that needs attention")
        print()
        
    def test_health_check(self):
        """Test the health endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/health", timeout=10)
            success = response.status_code == 200
            details = f"Status: {response.status_code}, Response: {response.json() if success else response.text}"
            self.log_test("Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("Health Check", False, f"Exception: {str(e)}")
            return False
    
    def test_user_registration(self):
        """Test user registration endpoint"""
        try:
            payload = {
                "username": self.test_username,
                "email": self.test_email,
                "password": self.test_password
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/register",
                json=payload,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = "access_token" in data and "token_type" in data
                if success:
                    self.auth_token = data["access_token"]
                    details = f"Registration successful, token received"
                else:
                    details = f"Missing token fields in response: {data}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("User Registration", success, details)
            return success
            
        except Exception as e:
            self.log_test("User Registration", False, f"Exception: {str(e)}")
            return False
    
    def test_duplicate_registration(self):
        """Test that duplicate registration is properly rejected"""
        try:
            payload = {
                "username": self.test_username,
                "email": self.test_email,
                "password": self.test_password
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/register",
                json=payload,
                timeout=10
            )
            
            success = response.status_code == 400
            details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Duplicate Registration Rejection", success, details)
            return success
            
        except Exception as e:
            self.log_test("Duplicate Registration Rejection", False, f"Exception: {str(e)}")
            return False
    
    def test_user_login(self):
        """Test user login endpoint"""
        try:
            payload = {
                "username": self.test_username,
                "password": self.test_password
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json=payload,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = "access_token" in data and "token_type" in data
                if success:
                    self.auth_token = data["access_token"]
                    details = f"Login successful, token received"
                else:
                    details = f"Missing token fields in response: {data}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("User Login", success, details)
            return success
            
        except Exception as e:
            self.log_test("User Login", False, f"Exception: {str(e)}")
            return False
    
    def test_invalid_login(self):
        """Test login with invalid credentials"""
        try:
            payload = {
                "username": self.test_username,
                "password": "wrongpassword"
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json=payload,
                timeout=10
            )
            
            success = response.status_code == 401
            details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Invalid Login Rejection", success, details)
            return success
            
        except Exception as e:
            self.log_test("Invalid Login Rejection", False, f"Exception: {str(e)}")
            return False
    
    def test_get_current_user(self):
        """Test getting current user info with JWT token"""
        if not self.auth_token:
            self.log_test("Get Current User", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.get(
                f"{self.base_url}/auth/me",
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = "id" in data and "username" in data and data["username"] == self.test_username
                details = f"User info retrieved: {data}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Get Current User", success, details)
            return success
            
        except Exception as e:
            self.log_test("Get Current User", False, f"Exception: {str(e)}")
            return False
    
    def test_unauthorized_access(self):
        """Test that protected endpoints reject requests without valid token"""
        try:
            response = self.session.get(f"{self.base_url}/auth/me", timeout=10)
            success = response.status_code == 401
            details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Unauthorized Access Rejection", success, details)
            return success
            
        except Exception as e:
            self.log_test("Unauthorized Access Rejection", False, f"Exception: {str(e)}")
            return False
    
    def test_create_task(self):
        """Test creating tasks in different quadrants"""
        if not self.auth_token:
            self.log_test("Create Task", False, "No auth token available")
            return False
        
        quadrants = [
            "urgent_important",
            "not_urgent_important", 
            "urgent_not_important",
            "not_urgent_not_important"
        ]
        
        success_count = 0
        headers = {"Authorization": f"Bearer {self.auth_token}"}
        
        for i, quadrant in enumerate(quadrants):
            try:
                payload = {
                    "title": f"Test Task {i+1} - {quadrant.replace('_', ' ').title()}",
                    "description": f"This is a test task for the {quadrant} quadrant",
                    "quadrant": quadrant
                }
                
                response = self.session.post(
                    f"{self.base_url}/tasks",
                    json=payload,
                    headers=headers,
                    timeout=10
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if all(key in data for key in ["id", "title", "quadrant", "status"]):
                        self.created_task_ids.append(data["id"])
                        success_count += 1
                        print(f"   ✅ Created task in {quadrant}: {data['title']}")
                    else:
                        print(f"   ❌ Invalid task response for {quadrant}: {data}")
                else:
                    print(f"   ❌ Failed to create task in {quadrant}: {response.status_code} - {response.text}")
                    
            except Exception as e:
                print(f"   ❌ Exception creating task in {quadrant}: {str(e)}")
        
        success = success_count == len(quadrants)
        details = f"Created {success_count}/{len(quadrants)} tasks successfully"
        self.log_test("Create Tasks (All Quadrants)", success, details)
        return success
    
    def test_get_tasks(self):
        """Test retrieving user's tasks"""
        if not self.auth_token:
            self.log_test("Get Tasks", False, "No auth token available")
            return False
            
        try:
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            response = self.session.get(
                f"{self.base_url}/tasks",
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = isinstance(data, list) and len(data) >= len(self.created_task_ids)
                details = f"Retrieved {len(data)} tasks"
                
                # Verify task structure
                if data:
                    first_task = data[0]
                    required_fields = ["id", "title", "quadrant", "status", "created_at", "updated_at"]
                    missing_fields = [field for field in required_fields if field not in first_task]
                    if missing_fields:
                        success = False
                        details += f", Missing fields: {missing_fields}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Get Tasks", success, details)
            return success
            
        except Exception as e:
            self.log_test("Get Tasks", False, f"Exception: {str(e)}")
            return False
    
    def test_update_task(self):
        """Test updating a task"""
        if not self.auth_token or not self.created_task_ids:
            self.log_test("Update Task", False, "No auth token or tasks available")
            return False
            
        try:
            task_id = self.created_task_ids[0]
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            payload = {
                "title": "Updated Task Title",
                "description": "Updated task description",
                "quadrant": "not_urgent_important",
                "status": "completed"
            }
            
            response = self.session.put(
                f"{self.base_url}/tasks/{task_id}",
                json=payload,
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = (data["title"] == payload["title"] and 
                          data["status"] == payload["status"] and
                          data["quadrant"] == payload["quadrant"])
                details = f"Task updated successfully: {data['title']}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Update Task", success, details)
            return success
            
        except Exception as e:
            self.log_test("Update Task", False, f"Exception: {str(e)}")
            return False
    
    def test_delete_task(self):
        """Test deleting a task"""
        if not self.auth_token or not self.created_task_ids:
            self.log_test("Delete Task", False, "No auth token or tasks available")
            return False
            
        try:
            task_id = self.created_task_ids[-1]  # Delete the last created task
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            response = self.session.delete(
                f"{self.base_url}/tasks/{task_id}",
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 200
            if success:
                data = response.json()
                success = "message" in data
                details = f"Task deleted: {data.get('message', 'Success')}"
            else:
                details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Delete Task", success, details)
            return success
            
        except Exception as e:
            self.log_test("Delete Task", False, f"Exception: {str(e)}")
            return False
    
    def test_delete_nonexistent_task(self):
        """Test deleting a non-existent task"""
        if not self.auth_token:
            self.log_test("Delete Non-existent Task", False, "No auth token available")
            return False
            
        try:
            fake_task_id = str(uuid.uuid4())
            headers = {"Authorization": f"Bearer {self.auth_token}"}
            
            response = self.session.delete(
                f"{self.base_url}/tasks/{fake_task_id}",
                headers=headers,
                timeout=10
            )
            
            success = response.status_code == 404
            details = f"Status: {response.status_code}, Response: {response.text}"
            
            self.log_test("Delete Non-existent Task", success, details)
            return success
            
        except Exception as e:
            self.log_test("Delete Non-existent Task", False, f"Exception: {str(e)}")
            return False
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("=" * 60)
        print("EISENHOWER MATRIX BACKEND TESTING")
        print("=" * 60)
        print()
        
        test_results = []
        
        # Health check
        test_results.append(self.test_health_check())
        
        # Authentication tests
        test_results.append(self.test_user_registration())
        test_results.append(self.test_duplicate_registration())
        test_results.append(self.test_user_login())
        test_results.append(self.test_invalid_login())
        test_results.append(self.test_get_current_user())
        test_results.append(self.test_unauthorized_access())
        
        # Task CRUD tests
        test_results.append(self.test_create_task())
        test_results.append(self.test_get_tasks())
        test_results.append(self.test_update_task())
        test_results.append(self.test_delete_task())
        test_results.append(self.test_delete_nonexistent_task())
        
        # Summary
        passed = sum(test_results)
        total = len(test_results)
        
        print("=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        print(f"Total Tests: {total}")
        print(f"Passed: {passed}")
        print(f"Failed: {total - passed}")
        print(f"Success Rate: {(passed/total)*100:.1f}%")
        
        if passed == total:
            print("\n🎉 ALL TESTS PASSED! Backend is working correctly.")
        else:
            print(f"\n⚠️  {total - passed} CRITICAL ISSUES found that need attention.")
        
        return passed == total

if __name__ == "__main__":
    tester = BackendTester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)