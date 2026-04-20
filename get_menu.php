<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

try {
    $stmt = $conn->prepare('SELECT food_id, name, image, price, category FROM FoodItems ORDER BY price ASC');
    $stmt->execute();
    $result = $stmt->get_result();

    $items = [];
    while ($row = $result->fetch_assoc()) {
        $row['food_id'] = (int) $row['food_id'];
        $row['price'] = (float) $row['price'];
        $items[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($items),
        'data' => $items
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch menu items.'], 500);
}
