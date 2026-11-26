
<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/_auth.php";

$user = requireLogin();
$method = $_SERVER["REQUEST_METHOD"];

switch ($method) {

    case "GET":

        if ($user["role"] === "customer") {
            $stmt = $pdo->prepare("
                SELECT * FROM aircon_units
                WHERE customer_id = ?
                ORDER BY id DESC
            ");
            $stmt->execute([$user["id"]]);
        } elseif ($user["role"] === "dispatcher") {
            $stmt = $pdo->query("
                SELECT * FROM aircon_units
                ORDER BY id DESC
            ");
        } else {
            respond(403, ["success" => false, "message" => "Access denied."]);
        }

        respond(200, ["success" => true, "data" => $stmt->fetchAll()]);

    case "POST":

        requireRole(["customer"]);

        $data = getRequestData();

        $brand = trim($data["brand"] ?? "");
        $model = trim($data["model"] ?? "");
        $unitType = trim($data["unit_type"] ?? "");
        $location = trim($data["location"] ?? "");

        if ($brand === "" || $model === "" || $unitType === "" || $location === "") {
            respond(422, ["success" => false, "message" => "All unit fields are required."]);
        }

        $stmt = $pdo->prepare("
            INSERT INTO aircon_units
            (customer_id, brand, model, unit_type, location)
            VALUES (?, ?, ?, ?, ?)
        ");

        $stmt->execute([
            $user["id"],
            $brand,
            $model,
            $unitType,
            $location
        ]);

        respond(201, ["success" => true, "message" => "Aircon unit added."]);

    case "PUT":

        requireRole(["customer"]);

        $data = getRequestData();
        $id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

        if (!$id) {
            respond(422, ["success" => false, "message" => "Valid unit ID is required."]);
        }

        $stmt = $pdo->prepare("
            UPDATE aircon_units
            SET brand = ?, model = ?, unit_type = ?, location = ?
            WHERE id = ? AND customer_id = ?
        ");

        $stmt->execute([
            trim($data["brand"] ?? ""),
            trim($data["model"] ?? ""),
            trim($data["unit_type"] ?? ""),
            trim($data["location"] ?? ""),
            $id,
            $user["id"]
        ]);

        if ($stmt->rowCount() === 0) {
            $check = $pdo->prepare("
                SELECT id FROM aircon_units
                WHERE id = ? AND customer_id = ?
            ");
            $check->execute([$id, $user["id"]]);

            if (!$check->fetch()) {
                respond(404, ["success" => false, "message" => "Unit not found."]);
            }
        }

        respond(200, ["success" => true, "message" => "Aircon unit updated."]);

    case "DELETE":

        requireRole(["customer"]);

        $id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

        if (!$id) {
            respond(422, ["success" => false, "message" => "Valid unit ID is required."]);
        }

        $stmt = $pdo->prepare("
            DELETE FROM aircon_units
            WHERE id = ? AND customer_id = ?
        ");

        $stmt->execute([$id, $user["id"]]);

        if ($stmt->rowCount() === 0) {
            respond(404, ["success" => false, "message" => "Unit not found."]);
        }

        respond(200, ["success" => true, "message" => "Aircon unit deleted."]);

    default:
        respond(405, ["success" => false, "message" => "Method not allowed."]);
}
