## My system: LamigLumina: Aircon Service Booking

**Developer:** Lord Jeric P Bernales (BSIT 3A)

### The problem in my own words
The Problem of the business is managing the costumers booking and technichian schedule through text messages
This manual process can lead to double-booked technicians, missed appointments, and customers forgetting when their aircon units are due for cleaning. The proposed booking system will organize appointments, prevent scheduling conflicts, and automatically remind regular customers of their next scheduled cleaning.

### Roles
| Role | What they can do |
| --- | --- |
| Technician | Read, Check, Update |
| Dispatcher | Manage, Assign, Read , Delete |
| Customer   | Read, Request |
### Resources (my database tables)
| Resource | Fields |
| --- | --- |
| Users | id,full_name, email, password, role, created_at |
| Aircon Units | id, customer_id, brand, model, unit_type, location, last_service_date, next_cleaning_date, created_at |
| Booking | id, customer_id, unit_id, technician_id, service_type, booking_date, start_time, end_time, status, notes, created_at|
| Technicians | id, user_id, specialization, contact_number, availability_status, created_at|

### Key feature
The system prevents technicians from being assigned to overlapping bookings by checking their existing schedules before confirming a new appointment. It also automatically calculates each aircon unit's next cleaning date as six months after its last completed cleaning service. These rules must be enforced in PHP to prevent users from bypassing the restrictions through the frontend or directly sending API requests.

### Rules (who can do what)
- Customer access: Customers can register, view, update, and delete only their own aircon units. They can request bookings only for units they own and view their own booking records.
-  Dispatcher access: Dispatchers can manage bookings, assign available technicians, and perform create, read, update, and delete operations on technician records.
-  Technician access: Technicians can view only the jobs assigned to them and update the status of their own assigned bookings.