#!/usr/bin/env python3
"""
Comprehensive Backend Testing for Metal Detector App
Tests all CRUD operations, validation, error handling, and API endpoints
"""

import requests
import json
import time
from datetime import datetime
from typing import Dict, Any, List

# Get backend URL from environment
BACKEND_URL = "https://magnet-scanner.preview.emergentagent.com/api"

class MetalDetectorAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.session = requests.Session()
        self.created_detection_ids = []
        self.test_results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name: str, success: bool, message: str = ""):
        """Log test result"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if message:
            print(f"   {message}")
        
        if success:
            self.test_results["passed"] += 1
        else:
            self.test_results["failed"] += 1
            self.test_results["errors"].append(f"{test_name}: {message}")
    
    def test_health_check(self):
        """Test GET /api/ - Health check"""
        try:
            response = self.session.get(f"{self.base_url}/")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "status" in data:
                    self.log_result("Health Check", True, f"API online: {data['message']}")
                    return True
                else:
                    self.log_result("Health Check", False, "Missing required fields in response")
            else:
                self.log_result("Health Check", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Health Check", False, f"Exception: {str(e)}")
        return False
    
    def test_create_detection(self):
        """Test POST /api/detections - Create detection"""
        test_detections = [
            {
                "magnetic_field": 125.5,
                "x_position": 45.2,
                "y_position": 67.8,
                "depth_estimate": 30.0,
                "metal_type": "Hierro",
                "notes": "Objeto grande detectado en el jardín",
                "saved": True
            },
            {
                "magnetic_field": 89.3,
                "x_position": 12.1,
                "y_position": 34.5,
                "depth_estimate": 15.0,
                "metal_type": "Aluminio",
                "notes": "Posible lata enterrada",
                "saved": False
            },
            {
                "magnetic_field": 200.7,
                "x_position": 78.9,
                "y_position": 23.4,
                "depth_estimate": 45.0,
                "metal_type": "Acero",
                "notes": "Señal muy fuerte - posible tubería",
                "saved": True
            }
        ]
        
        for i, detection_data in enumerate(test_detections):
            try:
                response = self.session.post(
                    f"{self.base_url}/detections",
                    json=detection_data
                )
                
                if response.status_code == 200:
                    data = response.json()
                    if "id" in data and "timestamp" in data:
                        self.created_detection_ids.append(data["id"])
                        self.log_result(f"Create Detection {i+1}", True, f"Created with ID: {data['id']}")
                    else:
                        self.log_result(f"Create Detection {i+1}", False, "Missing ID or timestamp in response")
                else:
                    self.log_result(f"Create Detection {i+1}", False, f"Status code: {response.status_code}, Response: {response.text}")
            except Exception as e:
                self.log_result(f"Create Detection {i+1}", False, f"Exception: {str(e)}")
    
    def test_get_all_detections(self):
        """Test GET /api/detections - Get all detections"""
        try:
            # Test without parameters
            response = self.session.get(f"{self.base_url}/detections")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Detections", True, f"Retrieved {len(data)} detections")
                else:
                    self.log_result("Get All Detections", False, "Response is not a list")
            else:
                self.log_result("Get All Detections", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get All Detections", False, f"Exception: {str(e)}")
    
    def test_get_saved_detections(self):
        """Test GET /api/detections?saved_only=true"""
        try:
            response = self.session.get(f"{self.base_url}/detections?saved_only=true")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    # Verify all returned detections are saved
                    all_saved = all(detection.get("saved", False) for detection in data)
                    if all_saved:
                        self.log_result("Get Saved Detections", True, f"Retrieved {len(data)} saved detections")
                    else:
                        self.log_result("Get Saved Detections", False, "Some detections are not marked as saved")
                else:
                    self.log_result("Get Saved Detections", False, "Response is not a list")
            else:
                self.log_result("Get Saved Detections", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get Saved Detections", False, f"Exception: {str(e)}")
    
    def test_get_specific_detection(self):
        """Test GET /api/detections/{id} - Get specific detection"""
        if not self.created_detection_ids:
            self.log_result("Get Specific Detection", False, "No detection IDs available for testing")
            return
        
        detection_id = self.created_detection_ids[0]
        try:
            response = self.session.get(f"{self.base_url}/detections/{detection_id}")
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["id"] == detection_id:
                    self.log_result("Get Specific Detection", True, f"Retrieved detection {detection_id}")
                else:
                    self.log_result("Get Specific Detection", False, "ID mismatch in response")
            else:
                self.log_result("Get Specific Detection", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get Specific Detection", False, f"Exception: {str(e)}")
    
    def test_update_detection(self):
        """Test PATCH /api/detections/{id} - Update detection"""
        if not self.created_detection_ids:
            self.log_result("Update Detection", False, "No detection IDs available for testing")
            return
        
        detection_id = self.created_detection_ids[0]
        update_data = {
            "notes": "Actualizado: Confirmado como tubería de agua",
            "metal_type": "Hierro galvanizado",
            "saved": True
        }
        
        try:
            response = self.session.patch(
                f"{self.base_url}/detections/{detection_id}",
                json=update_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if (data.get("notes") == update_data["notes"] and 
                    data.get("metal_type") == update_data["metal_type"] and
                    data.get("saved") == update_data["saved"]):
                    self.log_result("Update Detection", True, f"Updated detection {detection_id}")
                else:
                    self.log_result("Update Detection", False, "Update data not reflected in response")
            else:
                self.log_result("Update Detection", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Update Detection", False, f"Exception: {str(e)}")
    
    def test_invalid_detection_id(self):
        """Test error handling with invalid detection ID"""
        invalid_id = "invalid_id_123"
        try:
            response = self.session.get(f"{self.base_url}/detections/{invalid_id}")
            
            if response.status_code == 400:
                self.log_result("Invalid Detection ID Handling", True, "Correctly returned 400 for invalid ID")
            else:
                self.log_result("Invalid Detection ID Handling", False, f"Expected 400, got {response.status_code}")
        except Exception as e:
            self.log_result("Invalid Detection ID Handling", False, f"Exception: {str(e)}")
    
    def test_nonexistent_detection_id(self):
        """Test error handling with nonexistent but valid ObjectId"""
        nonexistent_id = "507f1f77bcf86cd799439011"  # Valid ObjectId format
        try:
            response = self.session.get(f"{self.base_url}/detections/{nonexistent_id}")
            
            if response.status_code == 404:
                self.log_result("Nonexistent Detection ID Handling", True, "Correctly returned 404 for nonexistent ID")
            else:
                self.log_result("Nonexistent Detection ID Handling", False, f"Expected 404, got {response.status_code}")
        except Exception as e:
            self.log_result("Nonexistent Detection ID Handling", False, f"Exception: {str(e)}")
    
    def test_get_settings(self):
        """Test GET /api/settings - Get settings"""
        try:
            response = self.session.get(f"{self.base_url}/settings")
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["sensitivity", "alert_threshold", "sound_enabled", "vibration_enabled", "calibration_offset"]
                
                if all(field in data for field in required_fields):
                    self.log_result("Get Settings", True, f"Retrieved settings with all required fields")
                else:
                    missing = [field for field in required_fields if field not in data]
                    self.log_result("Get Settings", False, f"Missing fields: {missing}")
            else:
                self.log_result("Get Settings", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get Settings", False, f"Exception: {str(e)}")
    
    def test_update_settings(self):
        """Test PATCH /api/settings - Update settings"""
        update_data = {
            "sensitivity": 85.0,
            "alert_threshold": 120.0,
            "sound_enabled": False,
            "vibration_enabled": True,
            "calibration_offset": 2.5
        }
        
        try:
            response = self.session.patch(
                f"{self.base_url}/settings",
                json=update_data
            )
            
            if response.status_code == 200:
                data = response.json()
                if all(data.get(key) == value for key, value in update_data.items()):
                    self.log_result("Update Settings", True, "Settings updated successfully")
                else:
                    self.log_result("Update Settings", False, "Update data not reflected in response")
            else:
                self.log_result("Update Settings", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Update Settings", False, f"Exception: {str(e)}")
    
    def test_get_statistics(self):
        """Test GET /api/statistics - Get statistics"""
        try:
            response = self.session.get(f"{self.base_url}/statistics")
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["total_detections", "saved_detections", "total_sessions", "strongest_detection", "detections_today"]
                
                if all(field in data for field in required_fields):
                    self.log_result("Get Statistics", True, f"Retrieved statistics: {data}")
                else:
                    missing = [field for field in required_fields if field not in data]
                    self.log_result("Get Statistics", False, f"Missing fields: {missing}")
            else:
                self.log_result("Get Statistics", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Get Statistics", False, f"Exception: {str(e)}")
    
    def test_data_validation(self):
        """Test data validation for detection creation"""
        invalid_data = {
            "magnetic_field": "invalid_string",  # Should be float
            "x_position": 45.2,
            "y_position": 67.8
        }
        
        try:
            response = self.session.post(
                f"{self.base_url}/detections",
                json=invalid_data
            )
            
            if response.status_code == 422:  # FastAPI validation error
                self.log_result("Data Validation", True, "Correctly rejected invalid data")
            else:
                self.log_result("Data Validation", False, f"Expected 422, got {response.status_code}")
        except Exception as e:
            self.log_result("Data Validation", False, f"Exception: {str(e)}")
    
    def test_delete_detection(self):
        """Test DELETE /api/detections/{id} - Delete detection"""
        if not self.created_detection_ids:
            self.log_result("Delete Detection", False, "No detection IDs available for testing")
            return
        
        # Use the last created detection for deletion
        detection_id = self.created_detection_ids[-1]
        
        try:
            response = self.session.delete(f"{self.base_url}/detections/{detection_id}")
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data:
                    self.log_result("Delete Detection", True, f"Deleted detection {detection_id}")
                    # Remove from our list
                    self.created_detection_ids.remove(detection_id)
                else:
                    self.log_result("Delete Detection", False, "Missing message in response")
            else:
                self.log_result("Delete Detection", False, f"Status code: {response.status_code}")
        except Exception as e:
            self.log_result("Delete Detection", False, f"Exception: {str(e)}")
    
    def cleanup_test_data(self):
        """Clean up any remaining test data"""
        print("\n🧹 Cleaning up test data...")
        for detection_id in self.created_detection_ids[:]:
            try:
                response = self.session.delete(f"{self.base_url}/detections/{detection_id}")
                if response.status_code == 200:
                    print(f"   Deleted detection {detection_id}")
                    self.created_detection_ids.remove(detection_id)
            except Exception as e:
                print(f"   Failed to delete {detection_id}: {str(e)}")
    
    def run_all_tests(self):
        """Run all backend tests"""
        print("🚀 Starting Metal Detector Backend API Tests")
        print(f"🔗 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test sequence
        test_methods = [
            self.test_health_check,
            self.test_create_detection,
            self.test_get_all_detections,
            self.test_get_saved_detections,
            self.test_get_specific_detection,
            self.test_update_detection,
            self.test_invalid_detection_id,
            self.test_nonexistent_detection_id,
            self.test_get_settings,
            self.test_update_settings,
            self.test_get_statistics,
            self.test_data_validation,
            self.test_delete_detection
        ]
        
        for test_method in test_methods:
            test_method()
            time.sleep(0.5)  # Small delay between tests
        
        # Cleanup
        self.cleanup_test_data()
        
        # Summary
        print("\n" + "=" * 60)
        print("📊 TEST SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        print(f"📈 Success Rate: {(self.test_results['passed'] / (self.test_results['passed'] + self.test_results['failed']) * 100):.1f}%")
        
        if self.test_results['errors']:
            print("\n🚨 FAILED TESTS:")
            for error in self.test_results['errors']:
                print(f"   • {error}")
        
        return self.test_results['failed'] == 0

if __name__ == "__main__":
    tester = MetalDetectorAPITester()
    success = tester.run_all_tests()
    
    if success:
        print("\n🎉 All tests passed! Backend API is working correctly.")
        exit(0)
    else:
        print("\n💥 Some tests failed. Check the errors above.")
        exit(1)