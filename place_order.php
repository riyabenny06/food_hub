<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$userId = require_login();

try {
    $conn->begin_transaction();

    $checkUser = $conn->prepare('SELECT user_id FROM Users WHERE user_id = ? FOR UPDATE');
    $checkUser->bind_param('i', $userId);
    $checkUser->execute();
    if ($checkUser->get_result()->num_rows === 0) {
        $conn->rollback();
        send_json(['success' => false, 'message' => 'User not found.'], 404);
    }

    $cartStmt = $conn->prepare(
        'SELECT c.food_id, c.quantity, f.price
         FROM Cart c
         INNER JOIN FoodItems f ON c.food_id = f.food_id
         WHERE c.user_id = ?
         FOR UPDATE'
    );
    $cartStmt->bind_param('i', $userId);
    $cartStmt->execute();
    $cartResult = $cartStmt->get_result();

    $cartItems = [];
    $totalAmount = 0;
    while ($row = $cartResult->fetch_assoc()) {
        $foodId = (int) $row['food_id'];
        $quantity = (int) $row['quantity'];
        $price = (float) $row['price'];
        $totalAmount += ($price * $quantity);
        $cartItems[] = [
            'food_id' => $foodId,
            'quantity' => $quantity,
            'price' => $price
        ];
    }

    if (count($cartItems) === 0) {
        $conn->rollback();
        send_json(['success' => false, 'message' => 'Cart is empty.'], 400);
    }

    $roundedTotal = round($totalAmount, 2);
    $orderStmt = $conn->prepare('INSERT INTO Orders (user_id, total_amount) VALUES (?, ?)');
    $orderStmt->bind_param('id', $userId, $roundedTotal);
    $orderStmt->execute();
    $orderId = (int) $orderStmt->insert_id;

    // Fetch latest order summary for the user (order_date descending)
    $orderSummaryStmt = $conn->prepare(
        'SELECT order_id, total_amount, status, order_date
         FROM Orders
         WHERE user_id = ?
         ORDER BY order_date DESC
         LIMIT 1'
    );
    $orderSummaryStmt->bind_param('i', $userId);
    $orderSummaryStmt->execute();
    $orderSummary = $orderSummaryStmt->get_result()->fetch_assoc() ?: [];
    $orderStatus = $orderSummary['status'] ?? 'Pending';
    $orderDate = $orderSummary['order_date'] ?? null;

    $itemStmt = $conn->prepare('INSERT INTO OrderItems (order_id, food_id, quantity, price) VALUES (?, ?, ?, ?)');
    foreach ($cartItems as $item) {
        $foodId = $item['food_id'];
        $quantity = $item['quantity'];
        $price = $item['price'];
        $itemStmt->bind_param('iiid', $orderId, $foodId, $quantity, $price);
        $itemStmt->execute();
    }

    $clearCart = $conn->prepare('DELETE FROM Cart WHERE user_id = ?');
    $clearCart->bind_param('i', $userId);
    $clearCart->execute();

    $conn->commit();

    send_json([
        'success' => true,
        'message' => 'Order placed successfully.',
        'order_id' => $orderId,
        'total_amount' => $roundedTotal,
        'status' => $orderStatus,
        'order_date' => $orderDate
    ]);
} catch (mysqli_sql_exception $e) {
    $conn->rollback();
    send_json(['success' => false, 'message' => 'Failed to place order.'], 500);
}
