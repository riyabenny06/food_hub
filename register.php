<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== false) {
    $json = json_decode(file_get_contents('php://input'), true);
    if (is_array($json)) {
        $_POST = $json;
    }
}

$input = require_post_fields(['name', 'email', 'password', 'phone', 'address']);

$name = $input['name'];
$email = strtolower($input['email']);
$plainPassword = $input['password'];
$phone = $input['phone'];
$address = $input['address'];

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_json(['success' => false, 'message' => 'Invalid email format.'], 400);
}

if (strlen($plainPassword) < 6) {
    send_json(['success' => false, 'message' => 'Password must be at least 6 characters.'], 400);
}

try {
    $checkStmt = $conn->prepare('SELECT user_id FROM Users WHERE email = ? LIMIT 1');
    $checkStmt->bind_param('s', $email);
    $checkStmt->execute();
    $result = $checkStmt->get_result();

    if ($result->num_rows > 0) {
        send_json(['success' => false, 'message' => 'Email already registered.'], 409);
    }

    $hashedPassword = password_hash($plainPassword, PASSWORD_DEFAULT);

    $insertStmt = $conn->prepare(
        'INSERT INTO Users (name, email, password, phone, address) VALUES (?, ?, ?, ?, ?)'
    );
    $insertStmt->bind_param('sssss', $name, $email, $hashedPassword, $phone, $address);
    $insertStmt->execute();

    send_json([
        'success' => true,
        'message' => 'Registration successful.',
        'user_id' => $insertStmt->insert_id
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Registration failed.'], 500);
}
