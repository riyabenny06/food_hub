<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$userId = require_login();
$input = require_post_fields(['food_id', 'quantity']);

$foodId = (int) $input['food_id'];
$quantity = (int) $input['quantity'];

if ($foodId <= 0 || $quantity <= 0) {
    send_json(['success' => false, 'message' => 'food_id and quantity must be positive integers.'], 400);
}

try {
    $checkFood = $conn->prepare('SELECT food_id FROM FoodItems WHERE food_id = ?');
    $checkFood->bind_param('i', $foodId);
    $checkFood->execute();
    if ($checkFood->get_result()->num_rows === 0) {
        send_json(['success' => false, 'message' => 'Food item not found.'], 404);
    }

    $upsert = $conn->prepare(
        'INSERT INTO Cart (user_id, food_id, quantity)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = VALUES(quantity)'
    );
    $upsert->bind_param('iii', $userId, $foodId, $quantity);
    $upsert->execute();

    send_json(['success' => true, 'message' => 'Cart updated successfully.']);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to update cart.'], 500);
}

