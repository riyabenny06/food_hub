<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

$input = require_post_fields(['order_id', 'amount', 'payment_method']);

$orderId = (int) $input['order_id'];
$amount = (int) $input['amount'];
$paymentMethod = trim($input['payment_method']);

if ($orderId <= 0 || $amount <= 0) {
    send_json(['success' => false, 'message' => 'order_id and amount must be positive integers.'], 400);
}

if (strlen($paymentMethod) > 50) {
    send_json(['success' => false, 'message' => 'payment_method is too long.'], 400);
}

try {
    $conn->begin_transaction();

    $orderStmt = $conn->prepare('SELECT order_id, total_amount FROM Orders WHERE order_id = ? FOR UPDATE');
    $orderStmt->bind_param('i', $orderId);
    $orderStmt->execute();
    $orderResult = $orderStmt->get_result();

    if ($orderResult->num_rows === 0) {
        $conn->rollback();
        send_json(['success' => false, 'message' => 'Order not found.'], 404);
    }

    $order = $orderResult->fetch_assoc();
    $expectedAmount = (int) $order['total_amount'];
    $status = ($amount === $expectedAmount) ? 'Success' : 'Pending';

    $checkPayment = $conn->prepare('SELECT payment_id FROM Payment WHERE order_id = ? LIMIT 1');
    $checkPayment->bind_param('i', $orderId);
    $checkPayment->execute();
    $existing = $checkPayment->get_result();

    if ($existing->num_rows > 0) {
        $updatePayment = $conn->prepare(
            'UPDATE Payment
             SET amount = ?, payment_method = ?, payment_status = ?, payment_date = CURRENT_TIMESTAMP
             WHERE order_id = ?'
        );
        $updatePayment->bind_param('issi', $amount, $paymentMethod, $status, $orderId);
        $updatePayment->execute();
        $paymentId = (int) $existing->fetch_assoc()['payment_id'];
    } else {
        $insertPayment = $conn->prepare(
            'INSERT INTO Payment (order_id, amount, payment_method, payment_status)
             VALUES (?, ?, ?, ?)'
        );
        $insertPayment->bind_param('iiss', $orderId, $amount, $paymentMethod, $status);
        $insertPayment->execute();
        $paymentId = (int) $insertPayment->insert_id;
    }

    $conn->commit();

    send_json([
        'success' => true,
        'message' => 'Payment processed successfully.',
        'payment_id' => $paymentId,
        'order_id' => $orderId,
        'payment_status' => $status
    ]);
} catch (mysqli_sql_exception $e) {
    $conn->rollback();
    send_json(['success' => false, 'message' => 'Payment failed.', 'error' => $e->getMessage()], 500);
}
