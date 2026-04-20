<?php
declare(strict_types=1);

require_once __DIR__ . '/db.php';

if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== false) {
    $json = json_decode(file_get_contents('php://input'), true);
    if (is_array($json)) {
        $_POST = $json;
    }
}

$input = require_post_fields(['email', 'password']);

$email = strtolower(trim($input['email']));
$password = $input['password'];

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    send_json(['success' => false, 'message' => 'Invalid email format.'], 400);
}

try {
    $stmt = $conn->prepare('SELECT user_id, name, email, password FROM Users WHERE email = ? LIMIT 1');
    $stmt->bind_param('s', $email);
    $stmt->execute();
    $result = $stmt->get_result();

    if ($result->num_rows === 0) {
        send_json(['success' => false, 'message' => 'Invalid email or password.'], 401);
    }

    $user = $result->fetch_assoc();

    if (!password_verify($password, $user['password'])) {
        send_json(['success' => false, 'message' => 'Invalid email or password.'], 401);
    }

    $_SESSION['user_id'] = (int) $user['user_id'];
    $_SESSION['name'] = $user['name'];
    $_SESSION['email'] = $user['email'];

    send_json([
        'success' => true,
        'message' => 'Login successful.',
        'user' => [
            'user_id' => (int) $user['user_id'],
            'name' => $user['name'],
            'email' => $user['email']
        ],
        'user_id' => (int) $user['user_id']
    ]);
} catch (mysqli_sql_exception $e) {
    send_json(['success' => false, 'message' => 'Login failed.'], 500);
}