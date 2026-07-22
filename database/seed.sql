-- FleetFlow Sample Data Insertion Script
-- Populating test data for all tables

-- Clear any old test data before re-inserting
TRUNCATE TABLE attendance, notifications, fuel_records, vehicle_maintenance, gps_tracking, trips, shipments, vehicles, drivers, users CASCADE;

-- 1. Insert Users
INSERT INTO users (user_id, full_name, email, password, phone, role)
VALUES 
    ('a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11', 'System Administrator', 'admin@fleetflow.com', 'admin123', '9876543210', 'Admin'),
    ('b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Alex Smith', 'alex.manager@fleetflow.com', 'manager123', '9876543211', 'FleetManager'),
    ('c0eebc99-9c0b-4ef8-bb6d-6bb9bd380a33', 'Daniel Vance', 'daniel.dispatcher@fleetflow.com', 'dispatch123', '9876543212', 'Dispatcher'),
    ('d0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'John Doe', 'john.driver@fleetflow.com', 'driver123', '9876543213', 'Driver'),
    ('e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'Jane Smith', 'jane.driver@fleetflow.com', 'driver123', '9876543214', 'Driver');

-- 2. Insert Drivers
INSERT INTO drivers (driver_id, user_id, license_number, experience_years, address, status)
VALUES
    ('11111111-1111-1111-1111-111111111111', 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'DL-2023-98765', 5, '123 Logistics Ave, Sector 4, Tech City', 'Active'),
    ('22222222-2222-2222-2222-222222222222', 'e0eebc99-9c0b-4ef8-bb6d-6bb9bd380a55', 'DL-2021-12345', 8, '456 Freight Road, Industrial Area, Metro City', 'Active');

-- 3. Insert Vehicles
INSERT INTO vehicles (vehicle_id, registration_number, vehicle_type, brand, model, manufacture_year, fuel_type, capacity, assigned_driver, status)
VALUES
    ('33333333-3333-3333-3333-333333333333', 'MH-12-AB-1234', 'Heavy Truck', 'Volvo', 'FH16', 2022, 'Diesel', 20000, '11111111-1111-1111-1111-111111111111', 'Assigned'),
    ('44444444-4444-4444-4444-444444444444', 'DL-01-XY-5678', 'Cargo Van', 'Mercedes', 'Sprinter', 2023, 'Diesel', 5000, '22222222-2222-2222-2222-222222222222', 'Available');

-- 4. Insert Shipments
INSERT INTO shipments (shipment_id, tracking_number, source, destination, customer_name, shipment_weight, vehicle_id, driver_id, status)
VALUES
    ('55555555-5555-5555-5555-555555555555', 'TRK-20260722-001', 'Warehouse Alpha, Mumbai', 'Distribution Hub, Pune', 'Acme Logistics Corp', 14500.50, '33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', 'In Transit'),
    ('66666666-6666-6666-6666-666666666666', 'TRK-20260722-002', 'Port Terminal, Surat', 'Factory West, Ahmedabad', 'Global Traders Ltd', 3200.00, '44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'Assigned');

-- 5. Insert Trips
INSERT INTO trips (trip_id, vehicle_id, driver_id, shipment_id, start_location, destination, start_time, end_time, distance, status)
VALUES
    ('77777777-7777-7777-7777-777777777777', '33333333-3333-3333-3333-333333333333', '11111111-1111-1111-1111-111111111111', '55555555-5555-5555-5555-555555555555', 'Warehouse Alpha, Mumbai', 'Distribution Hub, Pune', CURRENT_TIMESTAMP - INTERVAL '3 hours', NULL, 148.50, 'In Progress');

-- 6. Insert GPS Locations
INSERT INTO gps_tracking (tracking_id, vehicle_id, latitude, longitude, speed, recorded_time)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 18.9667, 72.8333, 65.4, CURRENT_TIMESTAMP - INTERVAL '2 hours'),
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 18.7500, 73.4000, 72.0, CURRENT_TIMESTAMP - INTERVAL '1 hour'),
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 18.5204, 73.8567, 45.2, CURRENT_TIMESTAMP);

-- 7. Insert Maintenance Records
INSERT INTO vehicle_maintenance (maintenance_id, vehicle_id, maintenance_type, service_date, next_service_date, cost, remarks, status)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 'Oil Change', '2026-06-01', '2026-09-01', 350.00, 'Engine oil & oil filter replaced', 'Completed'),
    (gen_random_uuid(), '44444444-4444-4444-4444-444444444444', 'General Inspection', '2026-07-15', '2026-10-15', 150.00, 'Routine inspection prior to long trip', 'Completed');

-- 8. Insert Fuel Records
INSERT INTO fuel_records (fuel_id, vehicle_id, fuel_amount, fuel_cost, mileage, refill_date)
VALUES
    (gen_random_uuid(), '33333333-3333-3333-3333-333333333333', 120.00, 144.00, 45230.50, '2026-07-20'),
    (gen_random_uuid(), '44444444-4444-4444-4444-444444444444', 50.00, 60.00, 18450.00, '2026-07-21');

-- 9. Insert Notifications
INSERT INTO notifications (notification_id, user_id, title, message, type, is_read)
VALUES
    (gen_random_uuid(), 'd0eebc99-9c0b-4ef8-bb6d-6bb9bd380a44', 'New Shipment Assigned', 'You have been assigned shipment TRK-20260722-001.', 'Shipment', FALSE),
    (gen_random_uuid(), 'b0eebc99-9c0b-4ef8-bb6d-6bb9bd380a22', 'Vehicle Maintenance Due', 'Vehicle MH-12-AB-1234 is due for inspection soon.', 'Alert', TRUE);

-- 10. Insert Attendance
INSERT INTO attendance (attendance_id, driver_id, date, status)
VALUES
    (gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '2026-07-22', 'Present'),
    (gen_random_uuid(), '22222222-2222-2222-2222-222222222222', '2026-07-22', 'Present');
