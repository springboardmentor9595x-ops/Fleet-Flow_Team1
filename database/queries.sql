-- FleetFlow Useful Queries & Testing Script

-- 1. Check current active database
SELECT current_database();

-- 2. View all users in the system
SELECT user_id, full_name, email, role, phone, created_at 
FROM users;

-- 3. Update user phone number
UPDATE users 
SET phone = '9999999999' 
WHERE email = 'admin@fleetflow.com';

-- 4. Get driver details along with user account info
SELECT 
    d.driver_id,
    u.full_name,
    u.email,
    d.license_number,
    d.experience_years,
    d.status AS driver_status
FROM drivers d
JOIN users u ON d.user_id = u.user_id;

-- 5. List vehicles with their assigned driver names
SELECT 
    v.vehicle_id,
    v.registration_number,
    v.brand,
    v.model,
    v.status AS vehicle_status,
    u.full_name AS assigned_driver_name
FROM vehicles v
LEFT JOIN drivers d ON v.assigned_driver = d.driver_id
LEFT JOIN users u ON d.user_id = u.user_id;

-- 6. Check shipment status with vehicle and driver info
SELECT 
    s.tracking_number,
    s.customer_name,
    s.source,
    s.destination,
    s.shipment_weight,
    s.status AS shipment_status,
    v.registration_number,
    u.full_name AS driver_name
FROM shipments s
LEFT JOIN vehicles v ON s.vehicle_id = v.vehicle_id
LEFT JOIN drivers d ON s.driver_id = d.driver_id
LEFT JOIN users u ON d.user_id = u.user_id;

-- 7. Get latest GPS location tracking for vehicles
SELECT 
    v.registration_number,
    g.latitude,
    g.longitude,
    g.speed,
    g.recorded_time
FROM gps_tracking g
JOIN vehicles v ON g.vehicle_id = v.vehicle_id
ORDER BY g.recorded_time DESC;

-- 8. Total fuel spent and liters refilled per vehicle
SELECT 
    v.registration_number,
    SUM(f.fuel_amount) AS total_liters,
    SUM(f.fuel_cost) AS total_cost
FROM fuel_records f
JOIN vehicles v ON f.vehicle_id = v.vehicle_id
GROUP BY v.registration_number;
