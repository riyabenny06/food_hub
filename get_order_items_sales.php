<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

try {
    $stmt = $conn->prepare(
        'SELECT
            oi.food_id,
            f.name,
            f.image,
            SUM(oi.quantity) AS total_quantity_sold
         FROM OrderItems oi
         INNER JOIN FoodItems f ON oi.food_id = f.food_id
         GROUP BY oi.food_id, f.name, f.image
         ORDER BY total_quantity_sold DESC'
    );
    $stmt->execute();
    $result = $stmt->get_result();

    $rows = [];
    while ($row = $result->fetch_assoc()) {
        $row['food_id'] = (int) $row['food_id'];
        $row['total_quantity_sold'] = (int) $row['total_quantity_sold'];
        $rows[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($rows),
        'data' => $rows
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch sales report.'], 500);
}

