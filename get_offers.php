<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

try {
    $stmt = $conn->prepare(
        'SELECT offer_id, title, description, discount, start_date, end_date
         FROM Offers
         WHERE CURDATE() BETWEEN start_date AND end_date
         ORDER BY discount DESC, start_date ASC'
    );
    $stmt->execute();
    $result = $stmt->get_result();

    $offers = [];
    while ($row = $result->fetch_assoc()) {
        $row['offer_id'] = (int) $row['offer_id'];
        $row['discount'] = (float) $row['discount'];
        $offers[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($offers),
        'data' => $offers
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch offers.'], 500);
}
