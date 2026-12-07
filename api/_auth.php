
<?php

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json");

function respond(int $status, array $data): void {
    http_response_code($status);
    echo json_encode($data);
    exit;
}

function requireLogin() {
    if (!isset($_SESSION["user"])) {
        respond(401, [
            "success" => false,
            "message" => "Please log in first."
        ]);
    }

    return $_SESSION["user"];
}

function requireRole(array $roles){
    $user = requireLogin();

    if (!in_array($user["role"], $roles, true)) {
        respond(403, [
            "success" => false,
            "message" => "You do not have permission to perform this action."
        ]);
    }

    return $user;
}

function getRequestData() {
    $data = json_decode(file_get_contents("php://input"), true);

    return is_array($data) ? $data : [];
}
