<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

$userId = require_login();

try {
    $stmt = $conn->prepare(
        'SELECT order_id, total_amount, status, order_date
         FROM Orders
         WHERE user_id = ?
         ORDER BY order_date DESC'
    );
    $stmt->bind_param('i', $userId);
    $stmt->execute();
    $result = $stmt->get_result();

    $orders = [];
    while ($row = $result->fetch_assoc()) {
        $row['order_id'] = (int) $row['order_id'];
        $row['total_amount'] = (float) $row['total_amount'];
        $orders[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($orders),
        'data' => $orders
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch orders.'], 500);
}

