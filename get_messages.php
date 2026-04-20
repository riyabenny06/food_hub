<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    send_json(['success' => false, 'message' => 'Only GET method is allowed.'], 405);
}

// Protect message viewing with login to avoid exposing contact submissions publicly.
require_login();

try {
    $stmt = $conn->prepare(
        'SELECT msg_id, name, email, message, sent_at
         FROM Messages
         ORDER BY sent_at DESC'
    );
    $stmt->execute();
    $result = $stmt->get_result();

    $messages = [];
    while ($row = $result->fetch_assoc()) {
        $row['msg_id'] = (int) $row['msg_id'];
        $messages[] = $row;
    }

    send_json([
        'success' => true,
        'count' => count($messages),
        'data' => $messages
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Failed to fetch messages.'], 500);
}

