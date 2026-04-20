<?php
declare(strict_types=1);

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

$host = 'localhost';
$username = 'root';
$password = '';
$database = 'food_order';

mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);

try {
    $conn = new mysqli($host, $username, $password, $database);
    $conn->set_charset('utf8mb4');
} catch (mysqli_sql_exception $e) {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode([
        'success' => false,
        'message' => 'Database connection failed.',
        'error' => $e->getMessage()
    ]);
    exit;
}

function send_json(array $payload, int $statusCode = 200): void
{
    http_response_code($statusCode);
    echo json_encode($payload);
    exit;
}

function require_post_fields(array $fields): array
{
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
        send_json(['success' => false, 'message' => 'Only POST method is allowed.'], 405);
    }

    $data = [];
    foreach ($fields as $field) {
        $value = trim($_POST[$field] ?? '');
        if ($value === '') {
            send_json(['success' => false, 'message' => "Missing required field: {$field}"], 400);
        }
        $data[$field] = $value;
    }

    return $data;
}

function require_login(): int
{
    if (!isset($_SESSION['user_id'])) {
        send_json(['success' => false, 'message' => 'Unauthorized. Please login first.'], 401);
    }

    return (int) $_SESSION['user_id'];
}
