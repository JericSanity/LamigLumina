
<?php

require_once __DIR__ . "/../config/database.php";
require_once __DIR__ . "/_auth.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    respond(405, ["success" => false, "message" => "Method not allowed."]);
}

$data = getRequestData();

$fullName = trim($data["full_name"] ?? "");
$email = trim($data["email"] ?? "");
$password = $data["password"] ?? "";

if ($fullName === "" || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($password) < 8) {
    respond(422, [
        "success" => false,
        "message" => "Enter a valid name, email, and password of at least 8 characters."
    ]);
}

$check = $pdo->prepare("SELECT id FROM users WHERE email = ?");
$check->execute([$email]);

if ($check->fetch()) {
    respond(409, ["success" => false, "message" => "Email already exists."]);
}

$hashedPassword = password_hash($password, PASSWORD_DEFAULT);

$stmt = $pdo->prepare("
    INSERT INTO users (full_name, email, password, role)
    VALUES (?, ?, ?, 'customer')
");

$stmt->execute([$fullName, $email, $hashedPassword]);

respond(201, [
    "success" => true,
    "message" => "Registration successful."
]);
