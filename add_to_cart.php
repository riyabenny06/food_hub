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
         ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)'
    );
    $upsert->bind_param('iii', $userId, $foodId, $quantity);
    $upsert->execute();

    $cartStmt = $conn->prepare(
        'SELECT c.cart_id, c.user_id, c.food_id, f.name, f.category, f.price, c.quantity, (f.price * c.quantity) AS line_total
         FROM Cart c
         INNER JOIN FoodItems f ON c.food_id = f.food_id
         WHERE c.user_id = ?
         ORDER BY c.cart_id ASC'
    );
    $cartStmt->bind_param('i', $userId);
    $cartStmt->execute();
    $cartResult = $cartStmt->get_result();

    $items = [];
    $cartTotal = 0;
    while ($row = $cartResult->fetch_assoc()) {
        $row['cart_id'] = (int) $row['cart_id'];
        $row['user_id'] = (int) $row['user_id'];
        $row['food_id'] = (int) $row['food_id'];
        $row['price'] = (float) $row['price'];
        $row['quantity'] = (int) $row['quantity'];
        $row['line_total'] = (float) $row['line_total'];
        $cartTotal += $row['line_total'];
        $items[] = $row;
    }

    send_json([
        'success' => true,
        'message' => 'Cart updated successfully.',
        'cart_total' => round($cartTotal, 2),
        'items' => $items
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to update cart.'], 500);
}
