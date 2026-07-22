-- FleetFlow Database Schema
-- Internship Task

-- Enable extension for generating UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Function to automatically update the updated_at column when a record changes
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Users Table
-- Stores user accounts for admins, fleet managers, drivers, and dispatchers
CREATE TABLE IF NOT EXISTS users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    phone VARCHAR(15),
    role VARCHAR(30) NOT NULL CHECK (role IN ('Admin', 'FleetManager', 'Driver', 'Dispatcher')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Trigger to auto-update updated_at timestamp on users table
DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 2. Drivers Table
-- Stores driver details like license, experience, and current status
CREATE TABLE IF NOT EXISTS drivers (
    driver_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    license_number VARCHAR(50) UNIQUE NOT NULL,
    experience_years INTEGER CHECK (experience_years >= 0),
    address TEXT,
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Active', 'Inactive')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Vehicles Table
-- Stores all vehicles in the fleet and which driver is assigned
CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_number VARCHAR(20) UNIQUE NOT NULL,
    vehicle_type VARCHAR(50),
    brand VARCHAR(50),
    model VARCHAR(50),
    manufacture_year INTEGER,
    fuel_type VARCHAR(20),
    capacity INTEGER,
    assigned_driver UUID REFERENCES drivers(driver_id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'Available' CHECK (status IN ('Available', 'Assigned', 'Maintenance', 'In Transit')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 4. Shipments Table
-- Stores shipment details and tracking info
CREATE TABLE IF NOT EXISTS shipments (
    shipment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tracking_number VARCHAR(50) UNIQUE NOT NULL,
    source VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    customer_name VARCHAR(100) NOT NULL,
    shipment_weight DECIMAL(10, 2),
    vehicle_id UUID REFERENCES vehicles(vehicle_id) ON DELETE SET NULL,
    driver_id UUID REFERENCES drivers(driver_id) ON DELETE SET NULL,
    status VARCHAR(20) DEFAULT 'Created' CHECK (status IN ('Created', 'Assigned', 'In Transit', 'Delivered', 'Delayed', 'Cancelled')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 5. Trips Table
-- Tracks vehicle trips and route distances
CREATE TABLE IF NOT EXISTS trips (
    trip_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID REFERENCES vehicles(vehicle_id) ON DELETE SET NULL,
    driver_id UUID REFERENCES drivers(driver_id) ON DELETE SET NULL,
    shipment_id UUID REFERENCES shipments(shipment_id) ON DELETE SET NULL,
    start_location VARCHAR(100) NOT NULL,
    destination VARCHAR(100) NOT NULL,
    start_time TIMESTAMP,
    end_time TIMESTAMP,
    distance DECIMAL(10, 2),
    status VARCHAR(20) DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Cancelled'))
);

-- 6. GPS Tracking Table
-- Stores real-time vehicle GPS location updates
CREATE TABLE IF NOT EXISTS gps_tracking (
    tracking_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    speed DECIMAL(5, 2) DEFAULT 0.0,
    recorded_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Vehicle Maintenance Table
-- Keeps track of vehicle service history and upcoming maintenance
CREATE TABLE IF NOT EXISTS vehicle_maintenance (
    maintenance_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    maintenance_type VARCHAR(50) NOT NULL CHECK (maintenance_type IN ('Oil Change', 'Tire Replacement', 'Engine Service', 'Brake Service', 'General Inspection')),
    service_date DATE NOT NULL,
    next_service_date DATE,
    cost DECIMAL(10, 2),
    remarks TEXT,
    status VARCHAR(20) DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'In Progress', 'Completed', 'Cancelled'))
);

-- 8. Fuel Records Table
-- Logs fuel refills, costs, and vehicle mileage
CREATE TABLE IF NOT EXISTS fuel_records (
    fuel_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id) ON DELETE CASCADE,
    fuel_amount DECIMAL(10, 2) NOT NULL,
    fuel_cost DECIMAL(10, 2) NOT NULL,
    mileage DECIMAL(10, 2),
    refill_date DATE NOT NULL
);

-- 9. Notifications Table
-- Stores system alerts for users
CREATE TABLE IF NOT EXISTS notifications (
    notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    title VARCHAR(100) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(30) DEFAULT 'Info',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 10. Attendance Table
-- Keeps track of daily driver attendance
CREATE TABLE IF NOT EXISTS attendance (
    attendance_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('Present', 'Leave', 'Absent')),
    CONSTRAINT idx_unique_driver_date UNIQUE (driver_id, date)
);

-- Basic indexes for faster searching
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_drivers_user_id ON drivers(user_id);
CREATE INDEX IF NOT EXISTS idx_vehicles_assigned_driver ON vehicles(assigned_driver);
CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);
CREATE INDEX IF NOT EXISTS idx_shipments_vehicle_driver ON shipments(vehicle_id, driver_id);
CREATE INDEX IF NOT EXISTS idx_trips_shipment_id ON trips(shipment_id);
CREATE INDEX IF NOT EXISTS idx_gps_tracking_vehicle_time ON gps_tracking(vehicle_id, recorded_time DESC);
CREATE INDEX IF NOT EXISTS idx_maintenance_vehicle_id ON vehicle_maintenance(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_fuel_records_vehicle_id ON fuel_records(vehicle_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_driver_date ON attendance(driver_id, date);
