
<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/_auth.php";

$user = requireLogin();
$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {

    case "GET":

        if ($user["role"] === "dispatcher") {
            $stmt = $pdo->query("
                SELECT t.*, u.full_name, u.email
                FROM technicians t
                JOIN users u ON t.user_id = u.id
                ORDER BY t.id DESC
            ");

            respond(200, ["success" => true, "data" => $stmt->fetchAll()]);
        }

        if ($user["role"] === "technician") {
            $stmt = $pdo->prepare("
                SELECT t.*, u.full_name, u.email
                FROM technicians t
                JOIN users u ON t.user_id = u.id
                WHERE t.user_id = ?
            ");

            $stmt->execute([$user["id"]]);

            respond(200, ["success" => true, "data" => $stmt->fetchAll()]);
        }

        respond(403, ["success" => false, "message" => "Access denied."]);

    case "POST":

        requireRole(["dispatcher"]);

        $data = getRequestData();

        $fullName = trim($data["full_name"] ?? "");
        $email = trim($data["email"] ?? "");
        $password = $data["password"] ?? "";
        $specialization = trim($data["specialization"] ?? "");
        $contactNumber = trim($data["contact_number"] ?? "");

        if ($fullName === "" || !filter_var($email, FILTER_VALIDATE_EMAIL)
            || strlen($password) < 8 || $specialization === ""
            || $contactNumber === "") {
            respond(422, ["success" => false, "message" => "Complete all technician fields. Password must have at least 8 characters."]);
        }

        $check = $pdo->prepare("SELECT id FROM users WHERE email = ?");
        $check->execute([$email]);

        if ($check->fetch()) {
            respond(409, ["success" => false, "message" => "Email already exists."]);
        }

        $pdo->beginTransaction();

        try {
            $hashedPassword = password_hash($password, PASSWORD_DEFAULT);

            $userStmt = $pdo->prepare("
                INSERT INTO users (full_name, email, password, role)
                VALUES (?, ?, ?, 'technician')
            ");

            $userStmt->execute([$fullName, $email, $hashedPassword]);

            $userId = $pdo->lastInsertId();

            $techStmt = $pdo->prepare("
                INSERT INTO technicians
                (user_id, specialization, contact_number)
                VALUES (?, ?, ?)
            ");

            $techStmt->execute([
                $userId,
                $specialization,
                $contactNumber
            ]);

            $pdo->commit();

            respond(201, ["success" => true, "message" => "Technician created."]);

        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }

            respond(500, ["success" => false, "message" => "Unable to create technician."]);
        }

    case "PUT":

        requireRole(["dispatcher"]);

        $data = getRequestData();
        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if (!$id) {
            respond(422, ["success" => false, "message" => "Valid technician ID is required."]);
        }

        $availability = $data["availability_status"] ?? "available";

        if (!in_array($availability, ["available", "unavailable"], true)) {
            respond(422, ["success" => false, "message" => "Invalid availability status."]);
        }

        $stmt = $pdo->prepare("
            UPDATE technicians
            SET specialization = ?, contact_number = ?,
                availability_status = ?
            WHERE id = ?
        ");

        $stmt->execute([
            trim($data["specialization"] ?? ""),
            trim($data["contact_number"] ?? ""),
            $availability,
            $id
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare("SELECT id FROM technicians WHERE id = ?");
            $check->execute([$id]);

            if (!$check->fetch()) {
                respond(404, ["success" => false, "message" => "Technician not found."]);
            }
        }

        respond(200, ["success" => true, "message" => "Technician updated."]);

    case "DELETE":

        requireRole(["dispatcher"]);

        $id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

        if (!$id) {
            respond(422, ["success" => false, "message" => "Valid technician ID is required."]);
        }

        $check = $pdo->prepare("
            SELECT COUNT(*) FROM bookings
            WHERE technician_id = ?
            AND status IN ('pending', 'confirmed', 'in_progress')
        ");

        $check->execute([$id]);

        if ((int) $check->fetchColumn() > 0) {
            respond(409, [
                "success" => false,
                "message" => "Cannot delete a technician with active bookings."
            ]);
        }

        $stmt = $pdo->prepare("DELETE FROM technicians WHERE id = ?");
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            respond(404, ["success" => false, "message" => "Technician not found."]);
        }

        respond(200, ["success" => true, "message" => "Technician deleted."]);

    default:
        respond(405, ["success" => false, "message" => "Method not allowed."]);
}
