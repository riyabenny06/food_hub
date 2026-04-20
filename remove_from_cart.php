<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$userId = require_login();
$input = require_post_fields(['food_id']);

$foodId = (int) $input['food_id'];

if ($foodId <= 0) {
    send_json(['success' => false, 'message' => 'food_id must be a positive integer.'], 400);
}

try {
    $stmt = $conn->prepare('DELETE FROM Cart WHERE user_id = ? AND food_id = ?');
    $stmt->bind_param('ii', $userId, $foodId);
    $stmt->execute();

    send_json(['success' => true, 'message' => 'Item removed from cart.']);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to remove item from cart.'], 500);
}

