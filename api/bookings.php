
<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/_auth.php";
require_once __DIR__ . "/_rules.php";

$user = requireLogin();
$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {

    case "GET":

        if ($user["role"] === "customer") {
            $stmt = $pdo->prepare("
                SELECT b.*, a.brand, a.model, a.location
                FROM bookings b
                JOIN aircon_units a ON b.unit_id = a.id
                WHERE b.customer_id = ?
                ORDER BY b.booking_date DESC, b.start_time DESC
            ");
            $stmt->execute([$user["id"]]);

        } elseif ($user["role"] === "dispatcher") {
            $stmt = $pdo->query("
                SELECT b.*, a.brand, a.model, u.full_name AS customer_name,
                       t.user_id AS technician_user_id,
                       tu.full_name AS technician_name
                FROM bookings b
                JOIN aircon_units a ON b.unit_id = a.id
                JOIN users u ON b.customer_id = u.id
                LEFT JOIN technicians t ON b.technician_id = t.id
                LEFT JOIN users tu ON t.user_id = tu.id
                ORDER BY b.booking_date DESC, b.start_time DESC
            ");

        } elseif ($user["role"] === "technician") {
            $stmt = $pdo->prepare("
                SELECT b.*, a.brand, a.model, a.location,
                       u.full_name AS customer_name
                FROM bookings b
                JOIN technicians t ON b.technician_id = t.id
                JOIN aircon_units a ON b.unit_id = a.id
                JOIN users u ON b.customer_id = u.id
                WHERE t.user_id = ?
                ORDER BY b.booking_date DESC, b.start_time DESC
            ");
            $stmt->execute([$user["id"]]);

        } else {
            respond(403, ["success" => false, "message" => "Access denied."]);
        }

        respond(200, ["success" => true, "data" => $stmt->fetchAll()]);

    case "POST":

        requireRole(["customer"]);

        $data = getRequestData();

        $unitId = filter_var($data["unit_id"] ?? null, FILTER_VALIDATE_INT);
        $serviceType = trim($data["service_type"] ?? "");
        $bookingDate = $data["booking_date"] ?? "";
        $startTime = $data["start_time"] ?? "";
        $endTime = $data["end_time"] ?? "";
        $notes = trim($data["notes"] ?? "");

        if (!$unitId || $serviceType === "" || $bookingDate === ""
            || !isValidTimeRange($startTime, $endTime)) {
            respond(422, ["success" => false, "message" => "Invalid booking information."]);
        }

        $date = DateTime::createFromFormat("!Y-m-d", $bookingDate);

        if (!$date || $date->format("Y-m-d") !== $bookingDate
            || $bookingDate < date("Y-m-d")) {
            respond(422, ["success" => false, "message" => "Invalid or past booking date."]);
        }

        $unitCheck = $pdo->prepare("
            SELECT id FROM aircon_units
            WHERE id = ? AND customer_id = ?
        ");

        $unitCheck->execute([$unitId, $user["id"]]);

        if (!$unitCheck->fetch()) {
            respond(403, ["success" => false, "message" => "You can only book your own aircon units."]);
        }

        $stmt = $pdo->prepare("
            INSERT INTO bookings
            (customer_id, unit_id, service_type, booking_date,
             start_time, end_time, notes)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $user["id"],
            $unitId,
            $serviceType,
            $bookingDate,
            $startTime,
            $endTime,
            $notes
        ]);

        respond(201, ["success" => true, "message" => "Booking request submitted."]);

    case "PUT":

        $data = getRequestData();

        $bookingId = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if (!$bookingId) {
            respond(422, ["success" => false, "message" => "Valid booking ID is required."]);
        }

        if ($user["role"] === "dispatcher") {

            $pdo->beginTransaction();

            try {
                $check = $pdo->prepare("
                    SELECT * FROM bookings WHERE id = ? FOR UPDATE
                ");
                $check->execute([$bookingId]);
                $booking = $check->fetch();

                if (!$booking) {
                    $pdo->rollBack();
                    respond(404, ["success" => false, "message" => "Booking not found."]);
                }

                $technicianId = array_key_exists("technician_id", $data)
                    ? ($data["technician_id"] === null || $data["technician_id"] === ""
                        ? null
                        : filter_var($data["technician_id"], FILTER_VALIDATE_INT))
                    : $booking["technician_id"];

                $bookingDate = $data["booking_date"] ?? $booking["booking_date"];
                $startTime = $data["start_time"] ?? $booking["start_time"];
                $endTime = $data["end_time"] ?? $booking["end_time"];
                $status = $data["status"] ?? $booking["status"];

                $allowedStatuses = [
                    "pending", "confirmed", "in_progress",
                    "completed", "cancelled"
                ];

                if (!in_array($status, $allowedStatuses, true)
                    || !isValidTimeRange($startTime, $endTime)) {
                    $pdo->rollBack();
                    respond(422, ["success" => false, "message" => "Invalid booking update."]);
                }

                if ($technicianId !== null) {
                    if (!$technicianId) {
                        $pdo->rollBack();
                        respond(422, ["success" => false, "message" => "Invalid technician ID."]);
                    }

                    $techCheck = $pdo->prepare("
                        SELECT id FROM technicians
                        WHERE id = ? AND availability_status = 'available'
                    ");
                    $techCheck->execute([$technicianId]);

                    if (!$techCheck->fetch()) {
                        $pdo->rollBack();
                        respond(422, ["success" => false, "message" => "Technician is unavailable or does not exist."]);
                    }

                    if ($status !== "cancelled"
                        && hasTechnicianConflict(
                            $pdo,
                            $technicianId,
                            $bookingDate,
                            $startTime,
                            $endTime,
                            $bookingId
                        )) {
                        $pdo->rollBack();
                        respond(409, ["success" => false, "message" => "Technician already has a booking during this time."]);
                    }
                }

                $stmt = $pdo->prepare("
                    UPDATE bookings
                    SET technician_id = ?, booking_date = ?,
                        start_time = ?, end_time = ?, status = ?, notes = ?
                    WHERE id = ?
                ");

                $stmt->execute([
                    $technicianId,
                    $bookingDate,
                    $startTime,
                    $endTime,
                    $status,
                    $data["notes"] ?? $booking["notes"],
                    $bookingId
                ]);

                if ($status === "completed"
                    && $booking["status"] !== "completed"
                    && strtolower($booking["service_type"]) === "cleaning") {

                    $nextDate = calculateNextCleaningDate($bookingDate);

                    $updateUnit = $pdo->prepare("
                        UPDATE aircon_units
                        SET last_service_date = ?, next_cleaning_date = ?
                        WHERE id = ?
                    ");

                    $updateUnit->execute([
                        $bookingDate,
                        $nextDate,
                        $booking["unit_id"]
                    ]);
                }

                $pdo->commit();

                respond(200, ["success" => true, "message" => "Booking updated."]);

            } catch (Throwable $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }

                respond(500, ["success" => false, "message" => "Unable to update booking."]);
            }

        } elseif ($user["role"] === "technician") {

            $status = $data["status"] ?? "";

            if (!in_array($status, ["in_progress", "completed"], true)) {
                respond(422, ["success" => false, "message" => "Invalid technician status update."]);
            }

            $pdo->beginTransaction();

            try {
                $stmt = $pdo->prepare("
                    SELECT b.*
                    FROM bookings b
                    JOIN technicians t ON b.technician_id = t.id
                    WHERE b.id = ? AND t.user_id = ?
                    FOR UPDATE
                ");

                $stmt->execute([$bookingId, $user["id"]]);
                $booking = $stmt->fetch();

                if (!$booking) {
                    $pdo->rollBack();
                    respond(404, ["success" => false, "message" => "Assigned booking not found."]);
                }

                if ($status === "in_progress" && $booking["status"] !== "confirmed") {
                    $pdo->rollBack();
                    respond(409, ["success" => false, "message" => "Only confirmed jobs can be started."]);
                }

                if ($status === "completed" && $booking["status"] !== "in_progress") {
                    $pdo->rollBack();
                    respond(409, ["success" => false, "message" => "Only jobs in progress can be completed."]);
                }

                $update = $pdo->prepare("
                    UPDATE bookings SET status = ?
                    WHERE id = ?
                ");

                $update->execute([$status, $bookingId]);

                if ($status === "completed"
                    && strtolower($booking["service_type"]) === "cleaning") {

                    $nextDate = calculateNextCleaningDate($booking["booking_date"]);

                    $unitUpdate = $pdo->prepare("
                        UPDATE aircon_units
                        SET last_service_date = ?, next_cleaning_date = ?
                        WHERE id = ?
                    ");

                    $unitUpdate->execute([
                        $booking["booking_date"],
                        $nextDate,
                        $booking["unit_id"]
                    ]);
                }

                $pdo->commit();

                respond(200, ["success" => true, "message" => "Job status updated."]);

            } catch (Throwable $e) {
                if ($pdo->inTransaction()) {
                    $pdo->rollBack();
                }

                respond(500, ["success" => false, "message" => "Unable to update job status."]);
            }

        } else {
            respond(403, ["success" => false, "message" => "Access denied."]);
        }

    case "DELETE":

        requireRole(["dispatcher"]);

        $id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

        if (!$id) {
            respond(422, ["success" => false, "message" => "Valid booking ID is required."]);
        }

        $stmt = $pdo->prepare("
            DELETE FROM bookings WHERE id = ?
        ");

        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            respond(404, ["success" => false, "message" => "Booking not found."]);
        }

        respond(200, ["success" => true, "message" => "Booking deleted."]);

    default:
        respond(405, ["success" => false, "message" => "Method not allowed."]);
}
