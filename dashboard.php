<?php
require __DIR__ . '/config.php';

if (empty($_SESSION['user_id'])) {
    header('Location: login.php');
    exit;
}

$fullName = $_SESSION['full_name'] ?? 'User';
$userType = $_SESSION['user_type'] ?? 'member';
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dashboard - BharLab</title>
  <link rel="stylesheet" href="style/style.css">
</head>
<body>
  <main class="auth-page">
    <section class="auth-card dashboard-card">
      <a class="auth-brand" href="index.html">
        <img src="images/logo.png" alt="BharLab logo">
        <span>BharLab</span>
      </a>

      <h1>Welcome, <?= htmlspecialchars($fullName) ?></h1>
      <p>Aap BharLab mein <strong><?= htmlspecialchars(ucfirst($userType)) ?></strong> account se logged in hain.</p>

      <div class="dashboard-actions">
        <a href="index.html">Go to Home</a>
        <a class="danger" href="logout.php">Logout</a>
      </div>
    </section>
  </main>
</body>
</html>
