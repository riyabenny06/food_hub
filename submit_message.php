<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$input = require_post_fields(['name', 'email', 'message']);

$name = trim($input['name']);
$email = strtolower(trim($input['email']));
$message = trim($input['message']);

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_json(['success' => false, 'message' => 'Invalid email format.'], 400);
}

try {
    $stmt = $conn->prepare('INSERT INTO Messages (name, email, message) VALUES (?, ?, ?)');
    $stmt->bind_param('sss', $name, $email, $message);
    $stmt->execute();

    send_json([
        'success' => true,
        'message' => 'Message submitted successfully.',
        'msg_id' => (int) $stmt->insert_id
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to submit message.'], 500);
}
