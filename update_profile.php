<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$userId = require_login();
$input = require_post_fields(['name', 'phone', 'address']);

$name = trim($input['name']);
$phone = trim($input['phone']);
$address = trim($input['address']);

try {
    $stmt = $conn->prepare('UPDATE Users SET name = ?, phone = ?, address = ? WHERE user_id = ?');
    $stmt->bind_param('sssi', $name, $phone, $address, $userId);
    $stmt->execute();

    $_SESSION['name'] = $name;

    send_json([
        'success' => true,
        'message' => 'Profile updated successfully.'
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to update profile.'], 500);
}
