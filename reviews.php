<?php
require_once 'config.php';

// Auto-create reviews table with status column
$pdo->exec("CREATE TABLE IF NOT EXISTS reviews (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    location VARCHAR(100) DEFAULT '',
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    review_text TEXT NOT NULL,
    status ENUM('pending','approved') DEFAULT 'pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
)");

// Add status column if it doesn't exist (for existing tables)
try {
    $pdo->exec("ALTER TABLE reviews ADD COLUMN status ENUM('pending','approved') DEFAULT 'pending'");
} catch (Exception $e) {
    // Column already exists, ignore
}

$action = $_GET['action'] ?? '';

// GET: fetch approved reviews only (for public display)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'fetch') {
    $stmt = $pdo->query("SELECT id, name, location, rating, review_text, created_at FROM reviews WHERE status='approved' ORDER BY created_at DESC LIMIT 20");
    $reviews = $stmt->fetchAll();
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'reviews' => $reviews]);
    exit;
}

// GET: fetch all reviews for admin (pending + approved)
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $action === 'admin_fetch') {
    $stmt = $pdo->query("SELECT id, name, location, rating, review_text, status, created_at FROM reviews ORDER BY created_at DESC");
    $reviews = $stmt->fetchAll();
    header('Content-Type: application/json');
    echo json_encode(['success' => true, 'reviews' => $reviews]);
    exit;
}

// POST: submit a new review (goes to pending)
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'submit') {
    header('Content-Type: application/json');

    $name        = trim($_POST['name'] ?? '');
    $location    = trim($_POST['location'] ?? '');
    $rating      = (int)($_POST['rating'] ?? 0);
    $review_text = trim($_POST['review_text'] ?? '');

    if (!$name || !$review_text || $rating < 1 || $rating > 5) {
        echo json_encode(['success' => false, 'message' => 'Saari fields fill karein aur rating select karein.']);
        exit;
    }

    if (strlen($review_text) < 10) {
        echo json_encode(['success' => false, 'message' => 'Review thoda lamba likhein (kam se kam 10 characters).']);
        exit;
    }

    $stmt = $pdo->prepare("INSERT INTO reviews (name, location, rating, review_text, status) VALUES (?, ?, ?, ?, 'pending')");
    $stmt->execute([$name, $location, $rating, $review_text]);

    echo json_encode(['success' => true, 'message' => 'Review submit ho gaya! Admin approval ke baad show hoga. Shukriya 🙏']);
    exit;
}

// POST: admin approve review
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'approve') {
    header('Content-Type: application/json');
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) { echo json_encode(['success' => false, 'message' => 'Invalid ID']); exit; }
    $stmt = $pdo->prepare("UPDATE reviews SET status='approved' WHERE id=?");
    $stmt->execute([$id]);
    echo json_encode(['success' => true, 'message' => 'Review approve ho gaya!']);
    exit;
}

// POST: admin delete review
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $action === 'delete') {
    header('Content-Type: application/json');
    $id = (int)($_POST['id'] ?? 0);
    if (!$id) { echo json_encode(['success' => false, 'message' => 'Invalid ID']); exit; }
    $stmt = $pdo->prepare("DELETE FROM reviews WHERE id=?");
    $stmt->execute([$id]);
    echo json_encode(['success' => true, 'message' => 'Review delete ho gaya!']);
    exit;
}

http_response_code(400);
echo json_encode(['success' => false, 'message' => 'Invalid request']);
