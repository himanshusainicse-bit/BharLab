<?php
require __DIR__ . '/config.php';

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $fullName = trim($_POST['full_name'] ?? '');
    $email = strtolower(trim($_POST['email'] ?? ''));
    $phone = trim($_POST['phone'] ?? '');
    $userType = $_POST['user_type'] ?? '';
    $password = $_POST['password'] ?? '';
    $confirmPassword = $_POST['confirm_password'] ?? '';

    if ($fullName === '' || $email === '' || $phone === '' || $password === '' || $confirmPassword === '') {
        $error = 'Please fill all required fields.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } elseif (!in_array($userType, ['worker', 'employer'], true)) {
        $error = 'Please select Worker or Employer.';
    } elseif (strlen($password) < 6) {
        $error = 'Password must be at least 6 characters.';
    } elseif ($password !== $confirmPassword) {
        $error = 'Passwords do not match.';
    } else {
        $checkUser = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $checkUser->execute([$email]);

        if ($checkUser->fetch()) {
            $error = 'This email is already registered. Please login.';
        } else {
            $passwordHash = password_hash($password, PASSWORD_DEFAULT);
            $createUser = $pdo->prepare(
                'INSERT INTO users (full_name, email, phone, user_type, password_hash) VALUES (?, ?, ?, ?, ?)'
            );
            $createUser->execute([$fullName, $email, $phone, $userType, $passwordHash]);

            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $pdo->lastInsertId();
            $_SESSION['full_name'] = $fullName;
            $_SESSION['email'] = $email;
            $_SESSION['user_type'] = $userType;

            header('Location: dashboard.html?name=' . urlencode($fullName) . '&type=' . urlencode($userType));
            exit;
        }
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sign Up - BharLab</title>
  <link rel="stylesheet" href="style/style.css">
</head>
<body>
  <main class="auth-page">
    <form class="auth-card" method="POST" action="signup.php">
      <a class="auth-brand" href="index.html">
        <img src="images/logo.png" alt="BharLab logo">
        <span>BharLab</span>
      </a>

      <h1>Create account</h1>
      <p>Worker ya employer account bana kar BharLab se juden.</p>

      <?php if ($error): ?>
        <div class="alert error"><?= htmlspecialchars($error) ?></div>
      <?php endif; ?>

      <?php if ($success): ?>
        <div class="alert success"><?= htmlspecialchars($success) ?></div>
      <?php endif; ?>

      <label>
        Full name
        <input type="text" name="full_name" required value="<?= htmlspecialchars($_POST['full_name'] ?? '') ?>">
      </label>

      <label>
        Email
        <input type="email" name="email" required value="<?= htmlspecialchars($_POST['email'] ?? '') ?>">
      </label>

      <label>
        Phone number
        <input type="tel" name="phone" required value="<?= htmlspecialchars($_POST['phone'] ?? '') ?>">
      </label>

      <label>
        Account type
        <select name="user_type" required>
          <option value="">Select account type</option>
          <option value="worker" <?= ($_POST['user_type'] ?? '') === 'worker' ? 'selected' : '' ?>>Worker</option>
          <option value="employer" <?= ($_POST['user_type'] ?? '') === 'employer' ? 'selected' : '' ?>>Employer</option>
        </select>
      </label>

      <label>
        Password
        <input type="password" name="password" required minlength="6">
      </label>

      <label>
        Confirm password
        <input type="password" name="confirm_password" required minlength="6">
      </label>

      <button type="submit">Sign Up</button>
      <p class="auth-switch">Already have an account? <a href="login.php">Login</a></p>
    </form>
  </main>
</body>
</html>
