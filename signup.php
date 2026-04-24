<?php
require __DIR__ . '/config.php';

$error = '';
$success = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $fullName = trim($_POST['full_name'] ?? '');
    $email = strtolower(trim($_POST['email'] ?? ''));
    $phone = trim($_POST['phone'] ?? '');
    $aadhaarNumber = preg_replace('/\D+/', '', $_POST['aadhaar_number'] ?? '');
    $workerCategory = trim($_POST['worker_category'] ?? '');
    $userType = 'worker';
    $generatedPassword = bin2hex(random_bytes(12));

    if ($fullName === '' || $email === '' || $phone === '' || $aadhaarNumber === '' || $workerCategory === '') {
        $error = 'Please fill all required fields.';
    } elseif (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        $error = 'Please enter a valid email address.';
    } elseif (!preg_match('/^\d{12}$/', $aadhaarNumber)) {
        $error = 'Please enter a valid 12 digit Aadhar card number.';
    } elseif (mb_strlen($workerCategory) > 80) {
        $error = 'Worker type bahut lamba hai.';
    } elseif (!isset($_FILES['profile_image']) || $_FILES['profile_image']['error'] !== UPLOAD_ERR_OK) {
        $error = 'Please upload worker image.';
    } elseif (!isset($_FILES['document_image']) || $_FILES['document_image']['error'] !== UPLOAD_ERR_OK) {
        $error = 'Please upload document image.';
    } else {
        $checkUser = $pdo->prepare('SELECT id FROM users WHERE email = ? LIMIT 1');
        $checkUser->execute([$email]);

        if ($checkUser->fetch()) {
            $error = 'This email is already registered. Please login.';
        } else {
            $uploadDirectory = __DIR__ . '/images/workers';
            if (!is_dir($uploadDirectory) && !mkdir($uploadDirectory, 0777, true) && !is_dir($uploadDirectory)) {
                $error = 'Worker image folder create nahi ho paaya.';
            } else {
                $imageInfo = @getimagesize($_FILES['profile_image']['tmp_name']);
                if ($imageInfo === false) {
                    $error = 'Uploaded file image nahi hai.';
                } else {
                    $extension = image_type_to_extension($imageInfo[2], false) ?: 'jpg';
                    $safeFileName = preg_replace('/[^a-zA-Z0-9_-]/', '-', strtolower(pathinfo($_FILES['profile_image']['name'], PATHINFO_FILENAME)));
                    $safeFileName = trim($safeFileName, '-');
                    if ($safeFileName === '') {
                        $safeFileName = 'worker';
                    }

                    $targetFileName = $safeFileName . '-' . time() . '.' . $extension;
                    $targetPath = $uploadDirectory . '/' . $targetFileName;
                    $relativeImagePath = 'images/workers/' . $targetFileName;

                    if (!move_uploaded_file($_FILES['profile_image']['tmp_name'], $targetPath)) {
                        $error = 'Worker image upload nahi ho paayi.';
                    }
                }
            }
        }

        if ($error === '') {
            $documentInfo = @getimagesize($_FILES['document_image']['tmp_name']);
            if ($documentInfo === false) {
                $error = 'Uploaded document image valid image nahi hai.';
            } else {
                $documentExtension = image_type_to_extension($documentInfo[2], false) ?: 'jpg';
                $documentBaseName = preg_replace('/[^a-zA-Z0-9_-]/', '-', strtolower(pathinfo($_FILES['document_image']['name'], PATHINFO_FILENAME)));
                $documentBaseName = trim($documentBaseName, '-');
                if ($documentBaseName === '') {
                    $documentBaseName = 'document';
                }

                $documentFileName = $documentBaseName . '-' . time() . '.' . $documentExtension;
                $documentTargetPath = $uploadDirectory . '/' . $documentFileName;
                $relativeDocumentPath = 'images/workers/' . $documentFileName;

                if (!move_uploaded_file($_FILES['document_image']['tmp_name'], $documentTargetPath)) {
                    $error = 'Document image upload nahi ho paayi.';
                }
            }
        }

        if ($error === '') {
            $passwordHash = password_hash($generatedPassword, PASSWORD_DEFAULT);
            $createUser = $pdo->prepare(
                'INSERT INTO users (full_name, email, phone, aadhaar_number, worker_category, profile_image_path, document_image_path, user_type, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $createUser->execute([$fullName, $email, $phone, $aadhaarNumber, $workerCategory, $relativeImagePath, $relativeDocumentPath, $userType, $passwordHash]);

            session_regenerate_id(true);
            $_SESSION['user_id'] = (int) $pdo->lastInsertId();
            $_SESSION['full_name'] = $fullName;
            $_SESSION['email'] = $email;
            $_SESSION['user_type'] = $userType;
            $_SESSION['worker_category'] = $workerCategory;
            $_SESSION['profile_image_path'] = $relativeImagePath;
            $_SESSION['document_image_path'] = $relativeDocumentPath;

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
    <form class="auth-card" method="POST" action="signup.php" enctype="multipart/form-data">
      <input type="hidden" name="user_type" value="worker">
      <a class="auth-brand" href="index.html">
        <img src="images/logo.png" alt="BharLab logo">
        <span>BharLab</span>
      </a>

      <h1>Worker register form</h1>
      <p>Kaam dhoondhne wale worker ki details bhar kar BharLab par register karein.</p>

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
        Aadhar card number
        <input type="text" name="aadhaar_number" maxlength="12" inputmode="numeric" pattern="[0-9]{12}" required value="<?= htmlspecialchars($_POST['aadhaar_number'] ?? '') ?>">
      </label>

      <label>
        Kis type ka worker hai
        <input type="text" name="worker_category" list="workerTypeOptions" placeholder="Type ya select worker type" required value="<?= htmlspecialchars($_POST['worker_category'] ?? '') ?>">
        <datalist id="workerTypeOptions">
          <option value="Labor"></option>
          <option value="Helper"></option>
          <option value="Contractor"></option>
          <option value="Carpenter"></option>
          <option value="Electrician"></option>
          <option value="Plumber"></option>
          <option value="Painter"></option>
          <option value="Welder"></option>
          <option value="Driver"></option>
          <option value="Security Guard"></option>
          <option value="Housekeeping"></option>
        </datalist>
      </label>

      <label>
        Worker image upload
        <input type="file" name="profile_image" accept="image/*" required>
      </label>

      <label>
        Document upload image
        <input type="file" name="document_image" accept="image/*" required>
      </label>

      <button type="submit">Sign Up</button>
      <p class="auth-switch">Already have an account? <a href="login.php">Login</a></p>
    </form>
  </main>
</body>
</html>
