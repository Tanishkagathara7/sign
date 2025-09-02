import requests
import sys
import json
from datetime import datetime
import uuid

class AuthAPITester:
    def __init__(self, base_url="https://signinplus.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        self.test_user_password = "TestPass123!"
        self.test_user_name = "Test User"

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        if details:
            print(f"   Details: {details}")

    def test_health_check(self):
        """Test basic health endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/health")
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Response: {data}"
            self.log_test("Health Check", success, details)
            return success
        except Exception as e:
            self.log_test("Health Check", False, str(e))
            return False

    def test_root_endpoint(self):
        """Test root API endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/")
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'No message')}"
            self.log_test("Root Endpoint", success, details)
            return success
        except Exception as e:
            self.log_test("Root Endpoint", False, str(e))
            return False

    def test_password_validation(self):
        """Test password validation endpoint"""
        test_cases = [
            ("weak", "123", False),
            ("medium", "Password123", False),
            ("strong", "Password123!", True),
            ("empty", "", False)
        ]
        
        all_passed = True
        for case_name, password, should_be_valid in test_cases:
            try:
                response = self.session.post(
                    f"{self.base_url}/auth/validate-password",
                    json={"password": password}
                )
                
                if response.status_code == 200:
                    data = response.json()
                    is_valid = data.get("is_valid", False)
                    success = is_valid == should_be_valid
                    details = f"Password: '{password}', Expected valid: {should_be_valid}, Got valid: {is_valid}, Strength: {data.get('strength', 'N/A')}"
                else:
                    success = False
                    details = f"HTTP {response.status_code}: {response.text}"
                
                self.log_test(f"Password Validation ({case_name})", success, details)
                if not success:
                    all_passed = False
                    
            except Exception as e:
                self.log_test(f"Password Validation ({case_name})", False, str(e))
                all_passed = False
        
        return all_passed

    def test_user_signup(self):
        """Test user registration"""
        try:
            signup_data = {
                "name": self.test_user_name,
                "email": self.test_user_email,
                "password": self.test_user_password,
                "gender": "other",
                "date_of_birth": "1990-01-01"
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/signup",
                json=signup_data
            )
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f", User ID: {data.get('user', {}).get('id', 'N/A')}"
                # Store token for future tests
                self.auth_token = data.get('token')
                if self.auth_token:
                    self.session.headers.update({'Authorization': f'Bearer {self.auth_token}'})
            else:
                details += f", Error: {response.text}"
            
            self.log_test("User Signup", success, details)
            return success
            
        except Exception as e:
            self.log_test("User Signup", False, str(e))
            return False

    def test_duplicate_signup(self):
        """Test duplicate user registration (should fail)"""
        try:
            signup_data = {
                "name": self.test_user_name,
                "email": self.test_user_email,  # Same email as previous test
                "password": self.test_user_password
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/signup",
                json=signup_data
            )
            
            # Should return 409 Conflict for duplicate email
            success = response.status_code == 409
            details = f"Status: {response.status_code} (Expected 409 for duplicate)"
            
            if not success:
                details += f", Response: {response.text}"
            
            self.log_test("Duplicate Signup Prevention", success, details)
            return success
            
        except Exception as e:
            self.log_test("Duplicate Signup Prevention", False, str(e))
            return False

    def test_user_login(self):
        """Test user login"""
        try:
            login_data = {
                "email": self.test_user_email,
                "password": self.test_user_password
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json=login_data
            )
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f", User: {data.get('user', {}).get('email', 'N/A')}"
                # Update token
                self.auth_token = data.get('token')
                if self.auth_token:
                    self.session.headers.update({'Authorization': f'Bearer {self.auth_token}'})
            else:
                details += f", Error: {response.text}"
            
            self.log_test("User Login", success, details)
            return success
            
        except Exception as e:
            self.log_test("User Login", False, str(e))
            return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        try:
            login_data = {
                "email": self.test_user_email,
                "password": "wrongpassword"
            }
            
            response = self.session.post(
                f"{self.base_url}/auth/login",
                json=login_data
            )
            
            # Should return 401 Unauthorized
            success = response.status_code == 401
            details = f"Status: {response.status_code} (Expected 401 for invalid credentials)"
            
            self.log_test("Invalid Login Prevention", success, details)
            return success
            
        except Exception as e:
            self.log_test("Invalid Login Prevention", False, str(e))
            return False

    def test_get_current_user(self):
        """Test getting current user info (protected route)"""
        try:
            response = self.session.get(f"{self.base_url}/auth/me")
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f", User: {data.get('email', 'N/A')}, ID: {data.get('id', 'N/A')}"
            else:
                details += f", Error: {response.text}"
            
            self.log_test("Get Current User (Protected Route)", success, details)
            return success
            
        except Exception as e:
            self.log_test("Get Current User (Protected Route)", False, str(e))
            return False

    def test_logout(self):
        """Test user logout"""
        try:
            response = self.session.post(f"{self.base_url}/auth/logout")
            
            success = response.status_code == 200
            details = f"Status: {response.status_code}"
            
            if success:
                data = response.json()
                details += f", Message: {data.get('message', 'N/A')}"
                # Remove auth header
                if 'Authorization' in self.session.headers:
                    del self.session.headers['Authorization']
            else:
                details += f", Error: {response.text}"
            
            self.log_test("User Logout", success, details)
            return success
            
        except Exception as e:
            self.log_test("User Logout", False, str(e))
            return False

    def test_protected_route_after_logout(self):
        """Test accessing protected route after logout (should fail)"""
        try:
            response = self.session.get(f"{self.base_url}/auth/me")
            
            # Should return 401 Unauthorized after logout
            success = response.status_code == 401
            details = f"Status: {response.status_code} (Expected 401 after logout)"
            
            self.log_test("Protected Route After Logout", success, details)
            return success
            
        except Exception as e:
            self.log_test("Protected Route After Logout", False, str(e))
            return False

    def test_google_auth_endpoint(self):
        """Test Google OAuth endpoint (without valid session_id)"""
        try:
            # Test with missing session_id
            response = self.session.post(
                f"{self.base_url}/auth/google",
                json={}
            )
            
            # Should return 400 Bad Request for missing session_id
            success = response.status_code == 400
            details = f"Status: {response.status_code} (Expected 400 for missing session_id)"
            
            if not success:
                details += f", Response: {response.text}"
            
            self.log_test("Google OAuth Endpoint (Missing Session ID)", success, details)
            return success
            
        except Exception as e:
            self.log_test("Google OAuth Endpoint (Missing Session ID)", False, str(e))
            return False

    def run_all_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Backend API Tests")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Basic connectivity tests
        self.test_health_check()
        self.test_root_endpoint()
        
        # Password validation tests
        self.test_password_validation()
        
        # Authentication flow tests
        self.test_user_signup()
        self.test_duplicate_signup()
        self.test_user_login()
        self.test_invalid_login()
        
        # Protected route tests
        self.test_get_current_user()
        
        # Logout tests
        self.test_logout()
        self.test_protected_route_after_logout()
        
        # Google OAuth tests
        self.test_google_auth_endpoint()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} tests passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All backend tests passed!")
            return True
        else:
            failed_tests = self.tests_run - self.tests_passed
            print(f"⚠️  {failed_tests} test(s) failed. Please check the issues above.")
            return False

def main():
    """Main function to run backend tests"""
    tester = AuthAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())