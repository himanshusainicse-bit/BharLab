<?php
declare(strict_types=1);

session_start();

$host = 'localhost';
$database = 'bharlab';
$username = 'root';
$password = '';

try {
    $serverPdo = new PDO(
        "mysql:host={$host};charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );

    $serverPdo->exec("CREATE DATABASE IF NOT EXISTS `{$database}` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

    $pdo = new PDO(
        "mysql:host={$host};dbname={$database};charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS users (
            id INT AUTO_INCREMENT PRIMARY KEY,
            full_name VARCHAR(100) NOT NULL,
            email VARCHAR(150) NOT NULL UNIQUE,
            phone VARCHAR(20) NOT NULL,
            aadhaar_number VARCHAR(12) NOT NULL,
            worker_category VARCHAR(80) NOT NULL,
            profile_image_path VARCHAR(255) NOT NULL,
            document_image_path VARCHAR(255) NOT NULL,
            user_type ENUM('worker', 'employer') NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )"
    );

    $existingColumns = $pdo->query("SHOW COLUMNS FROM users")->fetchAll(PDO::FETCH_COLUMN);

    if (!in_array('aadhaar_number', $existingColumns, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN aadhaar_number VARCHAR(12) NOT NULL DEFAULT '' AFTER phone");
    }

    if (!in_array('worker_category', $existingColumns, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN worker_category VARCHAR(80) NOT NULL DEFAULT '' AFTER aadhaar_number");
    }

    if (!in_array('profile_image_path', $existingColumns, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN profile_image_path VARCHAR(255) NOT NULL DEFAULT '' AFTER worker_category");
    }

    if (!in_array('document_image_path', $existingColumns, true)) {
        $pdo->exec("ALTER TABLE users ADD COLUMN document_image_path VARCHAR(255) NOT NULL DEFAULT '' AFTER profile_image_path");
    }
} catch (PDOException $exception) {
    exit('Database connection failed. Please check MySQL is running and config.php has the correct username/password.');
}
