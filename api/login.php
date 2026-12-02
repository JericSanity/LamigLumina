
<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/_auth.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, ["success" => false, "message" => "Method not allowed."]);
}

$data = getRequestData();

$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";

$stmt = $pdo->prepare("
    SELECT id, full_name, email, password, role
    FROM users
    WHERE email = ?
");

$stmt->execute([$email]);
$user = $stmt->fetch();

if (!$user || !password_verify($password, $user["password"])) {
    respond(401, ["success" => false, "message" => "Invalid email or password."]);
}

session_regenerate_id(true);

unset($user["password"]);

$_SESSION["user"] = $user;

respond(200, [
    "success" => true,
    "message" => "Login successful.",
    "user" => $user
]);
