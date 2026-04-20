<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

try {
    $stmt = $conn->prepare('SELECT food_id, name, category, price, image FROM Food_Items ORDER BY food_id ASC');
    $stmt->execute();
    $result = $stmt->get_result();

    $foods = [];
    while ($row = $result->fetch_assoc()) {
        $row['food_id'] = (int) $row['food_id'];
        $row['price'] = (int) $row['price'];
        $foods[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($foods),
        'data' => $foods
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch food items.', 'error' => $e->getMessage()], 500);
}
