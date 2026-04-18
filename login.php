<?php
require __DIR__ . '/config.php';

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $email = strtolower(trim($_POST['email'] ?? ''));
    $password = $_POST['password'] ?? '';

    if ($email === '' || $password === '') {
        $error = 'Please enter email and password.';
    } else {
        $statement = $pdo->prepare('SELECT id, full_name, email, user_type, password_hash FROM users WHERE email = ? LIMIT 1');
        $statement->execute([$email]);
        $user = $statement->fetch();

        if ($user && password_verify($password, $user['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['user_id'] = $user['id'];
            $_SESSION['full_name'] = $user['full_name'];
            $_SESSION['email'] = $user['email'];
            $_SESSION['user_type'] = $user['user_type'];
            header('Location: dashboard.html?name=' . urlencode($user['full_name']) . '&type=' . urlencode($user['user_type']));
            exit;
        }

        $error = 'Invalid email or password.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login - BharLab</title>
  <link rel="stylesheet" href="style/style.css">
</head>
<body>
  <main class="auth-page">
    <form class="auth-card" method="POST" action="login.php">
      <a class="auth-brand" href="index.html">
        <img src="images/logo.png" alt="BharLab logo">
        <span>BharLab</span>
      </a>

      <h1>Welcome back</h1>
      <p>Apne BharLab account mein login karein.</p>

      <?php if ($error): ?>
        <div class="alert error"><?= htmlspecialchars($error) ?></div>
      <?php endif; ?>

      <label>
        Email
        <input type="email" name="email" required value="<?= htmlspecialchars($_POST['email'] ?? '') ?>">
      </label>

      <label>
        Password
        <input type="password" name="password" required>
      </label>

      <button type="submit">Login</button>
      <p class="auth-switch">New to BharLab? <a href="signup.php">Create account</a></p>
    </form>
  </main>
</body>
</html>
