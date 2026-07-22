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

---

## Database Directory Files

- [database/schema.sql](./database/schema.sql) - Contains all table structures and rules for storing fleet data.
- [database/seed.sql](./database/seed.sql) - Sample data to populate the tables for testing.
- [database/queries.sql](./database/queries.sql) - Example queries to search, update, and inspect the database.
- [database/drop.sql](./database/drop.sql) - Removes all created tables from the database.
- [database/setup_database.ps1](./database/setup_database.ps1) - PowerShell script to create the database and run the setup files automatically.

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

Run the setup script inside the `database` directory from PowerShell:

```powershell
.\database\setup_database.ps1
```

### Manual Setup (PostgreSQL CLI)

Run these commands in your command prompt or terminal from the repository root:

```bash
# 1. Create the database
psql -U postgres -c "CREATE DATABASE fleetflow_db;"

# 2. Add tables and sample data
psql -U postgres -d fleetflow_db -f database/schema.sql
psql -U postgres -d fleetflow_db -f database/seed.sql

# 3. Test example queries
psql -U postgres -d fleetflow_db -f database/queries.sql
```
