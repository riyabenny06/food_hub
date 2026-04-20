<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

$userId = require_login();

try {
    $stmt = $conn->prepare(
        'SELECT c.cart_id, c.food_id, c.quantity, f.name, f.image, f.price, (f.price * c.quantity) AS line_total
         FROM Cart c
         INNER JOIN FoodItems f ON c.food_id = f.food_id
         WHERE c.user_id = ?
         ORDER BY c.cart_id ASC'
    );
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    $total = 0.0;
    while ($row = $result->fetch_assoc()) {
        $row['cart_id'] = (int) $row['cart_id'];
        $row['food_id'] = (int) $row['food_id'];
        $row['quantity'] = (int) $row['quantity'];
        $row['price'] = (float) $row['price'];
        $row['line_total'] = (float) $row['line_total'];
        $total += $row['line_total'];
        $items[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($items),
        'cart_total' => round($total, 2),
        'data' => $items
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch cart.'], 500);
}
