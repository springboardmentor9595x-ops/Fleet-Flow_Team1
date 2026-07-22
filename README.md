# FleetFlow Database

Database layout and sample scripts for the FleetFlow project.

## Schematic System Diagram

```
+-----------------------------------------------------------------------------------+
|                            FLEETFLOW DATABASE SCHEMATIC                           |
+-----------------------------------------------------------------------------------+
                                          |
                                          v
                                   +--------------+
                                   |    USERS     | (Admin, FleetManager,
                                   +-------+------+  Driver, Dispatcher)
                                           |
                   +-----------------------+-----------------------+
                   | (1:1 Profile)                                 | (1:N Alerts)
                   v                                               v
            +--------------+                               +---------------+
            |   DRIVERS    |                               | NOTIFICATIONS |
            +------+-------+                               +---------------+
                   |
     +-------------+-------------+
     | (1:N Assignment)          | (1:N Log)
     v                           v
+---------------+         +--------------+
|   VEHICLES    | <-----> |  ATTENDANCE  |
+-------+-------+         +--------------+
        |
        +------------------------+------------------------+------------------------+
        | (1:N Cargo)            | (1:N Route)            | (1:N Telemetry)        | (1:N Service)
        v                        v                        v                        v
+---------------+        +---------------+        +---------------+        +---------------+
|   SHIPMENTS   |        |     TRIPS     |        | GPS_TRACKING  |        | MAINTENANCE   |
+---------------+        +---------------+        +---------------+        +---------------+
        |                                                                          |
        +--------------------------------------------------------------------------+
                                                 | (1:N Refuel)
                                                 v
                                         +---------------+
                                         | FUEL_RECORDS  |
                                         +---------------+
```

## Entity Relationship (ER) Diagram

```mermaid
erDiagram
    users ||--o| drivers : "has driver profile"
    users ||--o{ notifications : "receives"
    drivers ||--o{ vehicles : "assigned to"
    drivers ||--o{ attendance : "logs attendance"
    vehicles ||--o{ shipments : "carries"
    drivers ||--o{ shipments : "transports"
    vehicles ||--o{ trips : "executes"
    drivers ||--o{ trips : "drives"
    shipments ||--o{ trips : "linked to"
    vehicles ||--o{ gps_tracking : "records location"
    vehicles ||--o{ vehicle_maintenance : "undergoes"
    vehicles ||--o{ fuel_records : "refuels"

    users {
        uuid user_id PK
        string full_name
        string email
        string password
        string phone
        string role
        timestamp created_at
        timestamp updated_at
    }

    drivers {
        uuid driver_id PK
        uuid user_id FK
        string license_number
        int experience_years
        string address
        string status
        timestamp created_at
    }

    vehicles {
        uuid vehicle_id PK
        string registration_number
        string vehicle_type
        string brand
        string model
        int manufacture_year
        string fuel_type
        int capacity
        uuid assigned_driver FK
        string status
        timestamp created_at
    }

    shipments {
        uuid shipment_id PK
        string tracking_number
        string source
        string destination
        string customer_name
        decimal shipment_weight
        uuid vehicle_id FK
        uuid driver_id FK
        string status
        timestamp created_at
    }

    trips {
        uuid trip_id PK
        uuid vehicle_id FK
        uuid driver_id FK
        uuid shipment_id FK
        string start_location
        string destination
        timestamp start_time
        timestamp end_time
        decimal distance
        string status
    }

    gps_tracking {
        uuid tracking_id PK
        uuid vehicle_id FK
        decimal latitude
        decimal longitude
        decimal speed
        timestamp recorded_time
    }

    vehicle_maintenance {
        uuid maintenance_id PK
        uuid vehicle_id FK
        string maintenance_type
        date service_date
        date next_service_date
        decimal cost
        string remarks
        string status
    }

    fuel_records {
        uuid fuel_id PK
        uuid vehicle_id FK
        decimal fuel_amount
        decimal fuel_cost
        decimal mileage
        date refill_date
    }

    notifications {
        uuid notification_id PK
        uuid user_id FK
        string title
        string message
        string type
        boolean is_read
        timestamp created_at
    }

    attendance {
        uuid attendance_id PK
        uuid driver_id FK
        date date
        string status
    }
```

---

## Files

- schema.sql - Contains all table structures and rules for storing fleet data.
- seed.sql - Sample data to populate the tables for testing.
- queries.sql - Example queries to search, update, and inspect the database.
- drop.sql - Removes all created tables from the database.
- setup_database.ps1 - PowerShell script to create the database and run the setup files automatically.

---

## Database Summary

The database is built to manage 10 main areas:

1. users - Accounts for admins, fleet managers, drivers, and dispatchers.
2. drivers - Driver details, license numbers, and work experience.
3. vehicles - Vehicle details, fuel type, capacity, and driver assignments.
4. shipments - Packages and cargo being moved, including status and tracking numbers.
5. trips - Vehicle trip logs with locations and distance.
6. gps_tracking - Location and speed updates for vehicles.
7. vehicle_maintenance - Service history and upcoming maintenance checks.
8. fuel_records - Gas and fuel refills, costs, and mileage.
9. notifications - Messages and alerts sent to users.
10. attendance - Daily attendance records for drivers.

---

## How to Run

### Automatic Setup (PowerShell)

Run the script in PowerShell:

```powershell
.\setup_database.ps1
```

### Manual Setup (PostgreSQL CLI)

Run these commands in your command prompt or terminal:

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE fleetflow_db;"

# 2. Add tables and sample data
psql -U postgres -d fleetflow_db -f schema.sql
psql -U postgres -d fleetflow_db -f seed.sql

# 3. Test example queries
psql -U postgres -d fleetflow_db -f queries.sql
```
