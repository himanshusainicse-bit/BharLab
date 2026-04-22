<?php
require_once 'config.php';

// Auto-create reviews table
$pdo->exec("CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100) DEFAULT '',
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)");

$action = $_GET['action'] ?? '';

// GET: fetch approved reviews
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'fetch') {
    $stmt = $pdo->query("SELECT id, name, location, rating, review_text, created_at FROM reviews ORDER BY created_at DESC LIMIT 20");
    $reviews = $stmt->fetchAll();
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'reviews' => $reviews]);
    exit;
}

// POST: submit a new review
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'submit') {
    header('Content-Type: application/json');

    $name       = trim($_POST['name'] ?? '');
    $location   = trim($_POST['location'] ?? '');
    $rating     = (int)($_POST['rating'] ?? 0);
    $review_text = trim($_POST['review_text'] ?? '');

    if (!$name || !$review_text || $rating < 1 || $rating > 5) {
        echo json_encode(['success' => false, 'message' => 'Saari fields fill karein aur rating select karein.']);
        exit;
    }

    if (strlen($review_text) < 10) {
        echo json_encode(['success' => false, 'message' => 'Review thoda lamba likhein (kam se kam 10 characters).']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO reviews (name, location, rating, review_text) VALUES (?, ?, ?, ?)");
    $stmt->execute([$name, $location, $rating, $review_text]);

    echo json_encode(['success' => true, 'message' => 'Review submit ho gaya! Shukriya 🙏']);
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'message' => 'Invalid request']);
