(function () {
  const usersKey = 'bharlabUsers';
  const sessionKey = 'bharlabSession';

  // Live location fetch using browser GPS + OpenStreetMap
  function detectLocation(cityInput, pincodeInput, addressInput, btn, statusEl) {
    if (!navigator.geolocation) {
      if (statusEl) { statusEl.textContent = '❌ Browser location support nahi karta.'; statusEl.className = 'location-status error'; }
      return;
    }
    if (btn) { btn.textContent = '⏳ Detecting...'; btn.disabled = true; }
    if (statusEl) { statusEl.textContent = 'Location detect ho rahi hai...'; statusEl.className = 'location-status loading'; }

    navigator.geolocation.getCurrentPosition(
      function (pos) {
        var lat = pos.coords.latitude;
        var lon = pos.coords.longitude;
        fetch('https://nominatim.openstreetmap.org/reverse?format=json&lat=' + lat + '&lon=' + lon + '&addressdetails=1')
          .then(function (res) { return res.json(); })
          .then(function (data) {
            var addr = data.address || {};
            var city = addr.city || addr.town || addr.village || addr.county || '';
            var pincode = addr.postcode || '';
            var state = addr.state || '';
            var area = addr.suburb || addr.neighbourhood || '';
            var road = addr.road || '';
            var fullAddress = data.display_name || '';
            
            if (cityInput) cityInput.value = city;
            if (pincodeInput) pincodeInput.value = pincode;
            if (addressInput) addressInput.value = fullAddress;
            
            if (btn) { btn.textContent = '✅ Located'; btn.disabled = false; }
            if (statusEl) {
              statusEl.textContent = '📍 ' + [road, area, city, state, pincode].filter(Boolean).join(', ');
              statusEl.className = 'location-status success';
            }
          })
          .catch(function (err) {
            if (btn) { btn.textContent = '📍 Detect Location'; btn.disabled = false; }
            if (statusEl) { statusEl.textContent = '❌ Location fetch nahi ho paya.'; statusEl.className = 'location-status error'; }
            console.error('Location error:', err);
          });
      },
      function (err) {
        if (btn) { btn.textContent = '📍 Detect Location'; btn.disabled = false; }
        if (statusEl) { statusEl.textContent = '❌ Permission denied. Browser mein location allow karo.'; statusEl.className = 'location-status error'; }
        console.error('Geolocation error:', err);
      },
      { timeout: 15000, enableHighAccuracy: true }
    );
  }

  // Manual detect button - Worker Search
  var searchCity = document.getElementById('searchCity');
  var searchPincode = document.getElementById('searchPincode');
  var searchAddress = document.getElementById('searchAddress');
  var searchLocationBtn = document.getElementById('searchLocationBtn');
  var searchLocationStatus = document.getElementById('searchLocationStatus');
  
  if (searchLocationBtn) {
    searchLocationBtn.addEventListener('click', function () {
      detectLocation(searchCity, searchPincode, searchAddress, searchLocationBtn, searchLocationStatus);
    });
  }

  // Manual detect button - Worker Register
  var registerLocation = document.getElementById('registerLocation');
  var registerPincode = document.getElementById('registerPincode');
  var registerAddress = document.getElementById('registerAddress');
  var registerLocationBtn = document.getElementById('registerLocationBtn');
  var registerLocationStatus = document.getElementById('registerLocationStatus');
  
  if (registerLocationBtn) {
    registerLocationBtn.addEventListener('click', function () {
      detectLocation(registerLocation, registerPincode, registerAddress, registerLocationBtn, registerLocationStatus);
    });
  }

  function getUsers() {
    return JSON.parse(localStorage.getItem(usersKey) || '[]');
  }

  function saveUsers(users) {
    localStorage.setItem(usersKey, JSON.stringify(users));
    // Firestore sync — async, non-blocking
    if (window.DB_saveUser) {
      users.forEach(function(u) {
        if (u.phone && u._dirty) {
          window.DB_saveUser(u);
          delete u._dirty;
        }
      });
    }
  }

  function setSession(user) {
    localStorage.setItem(sessionKey, JSON.stringify(user));
  }

  function goToDashboard(user) {
    const params = new URLSearchParams({
      name: user.fullName,
      type: user.userType
    });
    window.location.assign(`index.html?${params.toString()}`);
  }

  function goToWorkerHome(user, skipLogin) {
    // Set worker phone in localStorage for worker-dashboard.html (persistent across tabs/refreshes)
    if (user && user.phone) {
      localStorage.setItem('workerPhone', user.phone);
    }
    if (skipLogin) {
      window.location.assign('worker-dashboard.html');
    } else {
      window.location.assign('worker-login.html?registered=1');
    }
  }

  function showError(id, message) {
    const errorBox = document.getElementById(id);
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.style.display = 'block';
    errorBox.hidden = false;
    // Scroll into view
    errorBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function showSuccess(id, message) {
    const successBox = document.getElementById(id);
    if (!successBox) return;
    successBox.textContent = message;
    successBox.style.display = 'block';
    successBox.hidden = false;
  }

  function hideMessage(id) {
    const box = document.getElementById(id);
    if (!box) return;
    box.hidden = true;
    box.style.display = 'none';
    box.textContent = '';
  }

  // ── Inline field error helpers ─────────────────────────────────────────────
  function setFieldError(inputEl, message) {
    if (!inputEl) return;
    // Remove existing error
    clearFieldError(inputEl);
    inputEl.style.borderColor = '#ef4444';
    var err = document.createElement('span');
    err.className = '__field-err';
    err.style.cssText = 'display:block;color:#fca5a5;font-size:0.78em;font-weight:600;margin-top:4px;padding-left:2px;';
    err.textContent = message;
    var wrap = inputEl.closest('.reg-input-wrap, .login-input-wrap') || inputEl.parentNode;
    wrap.parentNode.insertBefore(err, wrap.nextSibling);
    // Auto-clear on input
    inputEl.addEventListener('input', function onInput() {
      clearFieldError(inputEl);
      inputEl.removeEventListener('input', onInput);
    }, { once: true });
  }

  function clearFieldError(inputEl) {
    if (!inputEl) return;
    inputEl.style.borderColor = '';
    var wrap = inputEl.closest('.reg-input-wrap, .login-input-wrap') || inputEl.parentNode;
    var existing = wrap.parentNode && wrap.parentNode.querySelector('.__field-err');
    if (existing) existing.remove();
  }

  function clearAllFieldErrors(formEl) {
    if (!formEl) return;
    formEl.querySelectorAll('.__field-err').forEach(function(e){ e.remove(); });
    formEl.querySelectorAll('input, select, textarea').forEach(function(el){ el.style.borderColor = ''; });
  }

  function showSuccessPopup(title, message, onClose) {
    var existing = document.getElementById('successPopupModal');
    if (existing) existing.remove();

    var modal = document.createElement('div');
    modal.id = 'successPopupModal';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;z-index:99999;';
    
    modal.innerHTML = `
      <div style="background:#fff;border-radius:16px;padding:32px 28px;max-width:420px;width:90%;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,0.25);animation:popupSlideIn 0.3s ease;">
        <div style="font-size:3.5em;margin-bottom:12px;">✅</div>
        <h2 style="font-size:1.5em;color:#16a34a;margin:0 0 12px 0;font-weight:700;">${escapeHtml(title)}</h2>
        <p style="color:#555;font-size:1em;line-height:1.6;margin:0 0 24px 0;">${escapeHtml(message)}</p>
        <button id="successPopupBtn" style="width:100%;padding:14px;background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;border:none;border-radius:10px;font-size:1.05em;font-weight:700;cursor:pointer;transition:transform 0.2s;">
          Go to Login Page →
        </button>
      </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('successPopupBtn').addEventListener('click', function() {
      modal.remove();
      if (onClose) onClose();
    });

    // Add animation keyframes
    if (!document.getElementById('successPopupStyles')) {
      var style = document.createElement('style');
      style.id = 'successPopupStyles';
      style.textContent = '@keyframes popupSlideIn { from { transform: translateY(-30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }';
      document.head.appendChild(style);
    }
  }

  function escapeHtml(value) {
    return String(value || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizeWorkerType(value) {
    return String(value || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, ' ');
  }

  function titleCase(value) {
    return String(value || '')
      .split(' ')
      .filter(Boolean)
      .map(function (part) {
        return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
      })
      .join(' ');
  }

  function normalizeLocation(value) {
    return String(value || '')
      .trim()
      .toLowerCase();
  }

  // ── Worker Skill Badges ────────────────────────────────────────────────────
  // Returns array of badge objects: { icon, label, style }
  window.getWorkerBadges = function(worker) {
    var badges = [];
    var allBookings = JSON.parse(localStorage.getItem('bharlabBookings') || '[]');
    var allReviews  = JSON.parse(localStorage.getItem('bharlabWorkerReviews') || '[]');

    var completed = allBookings.filter(function(b){
      return String(b.workerPhone) === String(worker.phone) && b.status === 'completed';
    }).length;

    var myReviews = allReviews.filter(function(r){
      return String(r.workerPhone) === String(worker.phone) && r.status === 'approved';
    });
    var avgRating = myReviews.length
      ? myReviews.reduce(function(s,r){ return s + Number(r.rating); }, 0) / myReviews.length
      : 0;

    var joinedDaysAgo = worker.createdAt
      ? Math.floor((Date.now() - new Date(worker.createdAt)) / 86400000)
      : 999;

    // ✅ ID Verified
    if (worker.verificationStatus === 'verified') {
      badges.push({ icon: '✅', label: 'ID Verified', bg: '#dcfce7', color: '#166534', border: '#86efac' });
    }
    // ⭐ Top Rated
    if (myReviews.length >= 3 && avgRating >= 4.5) {
      badges.push({ icon: '⭐', label: 'Top Rated', bg: '#fefce8', color: '#92400e', border: '#fde047' });
    }
    // 🔥 100+ Jobs
    if (completed >= 100) {
      badges.push({ icon: '🔥', label: '100+ Jobs', bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' });
    } else if (completed >= 50) {
      badges.push({ icon: '🔥', label: '50+ Jobs', bg: '#fff7ed', color: '#c2410c', border: '#fed7aa' });
    } else if (completed >= 10) {
      badges.push({ icon: '💼', label: '10+ Jobs', bg: '#eff6ff', color: '#1d4ed8', border: '#93c5fd' });
    }
    // 🆕 New Worker
    if (joinedDaysAgo <= 30 && completed === 0) {
      badges.push({ icon: '🆕', label: 'New Worker', bg: '#f0fdf4', color: '#166534', border: '#bbf7d0' });
    }
    // 💬 Quick Responder (accepts bookings fast — proxy: has accepted bookings)
    var accepted = allBookings.filter(function(b){
      return String(b.workerPhone) === String(worker.phone) && (b.status === 'accepted' || b.status === 'completed');
    }).length;
    if (accepted >= 5) {
      badges.push({ icon: '⚡', label: 'Quick Responder', bg: '#faf5ff', color: '#7c3aed', border: '#c4b5fd' });
    }

    return badges;
  };

  window.renderBadgesHtml = function(worker) {
    var badges = window.getWorkerBadges(worker);
    if (!badges.length) return '';
    return '<div style="display:flex;flex-wrap:wrap;gap:5px;margin:5px 0;">'
      + badges.map(function(b){
          return '<span style="display:inline-flex;align-items:center;gap:3px;padding:3px 9px;border-radius:20px;font-size:0.72em;font-weight:700;background:' + b.bg + ';color:' + b.color + ';border:1px solid ' + b.border + ';">'
            + b.icon + ' ' + b.label + '</span>';
        }).join('')
      + '</div>';
  };

  function getMatchingRegisteredWorkers(workerType, city, pincode) {
    const normalizedRequestedType = normalizeWorkerType(workerType);
    const normalizedRequestedCity = normalizeLocation(city);
    const normalizedRequestedPin = String(pincode || '').trim();

    return getUsers().filter(function (user) {
      if (user.userType !== 'worker') return false;

      const normalizedWorkerType = normalizeWorkerType(user.workerCategory);
      const normalizedWorkerLocation = normalizeLocation(user.location);
      const workerPin = String(user.pincode || '').trim();

      const workerTypeMatches = normalizedWorkerType === normalizedRequestedType
        || normalizedWorkerType.indexOf(normalizedRequestedType) !== -1
        || normalizedRequestedType.indexOf(normalizedWorkerType) !== -1;

      const cityMatches = normalizedWorkerLocation === normalizedRequestedCity
        || normalizedWorkerLocation.indexOf(normalizedRequestedCity) !== -1
        || normalizedRequestedCity.indexOf(normalizedWorkerLocation) !== -1;

      // Pincode match - agar user ne pincode diya hai to strictly match karo
      // Agar worker ka pincode nahi hai to city match pe fallback karo
      const pincodeMatches = !normalizedRequestedPin
        ? true
        : workerPin === normalizedRequestedPin;

      return workerTypeMatches && cityMatches && pincodeMatches;
    });
  }

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    const params = new URLSearchParams(window.location.search);
    const presetUserType = params.get('user_type');
    const currentPath = window.location.pathname.toLowerCase();
    const isWorkerRegisterPage = currentPath.includes('worker-register');
    // user_type hidden field se bhi check karo
    const formUserType = (signupForm.querySelector('[name="user_type"]') || {}).value || '';
    const isWorkerSignupForm = isWorkerRegisterPage || presetUserType === 'worker' || formUserType === 'worker';
    const signupKicker = document.getElementById('signupKicker');
    const signupTitle = document.getElementById('signupTitle');
    const signupDescription = document.getElementById('signupDescription');
    const signupSubmit = document.getElementById('signupSubmit');
    const signupProfileImage = document.getElementById('signupProfileImage');
    const signupDocumentImage = document.getElementById('signupDocumentImage');
    const signupPassword = document.getElementById('signupPassword');
    const signupConfirmPassword = document.getElementById('signupConfirmPassword');
    const signupPhone = document.getElementById('signupPhone');
    const sendOtpButton = document.getElementById('sendOtpButton');

    if (presetUserType === 'worker' || isWorkerRegisterPage) {
      if (signupKicker) signupKicker.textContent = 'Sign Up';
      if (signupTitle) signupTitle.textContent = 'Worker register form';
      if (signupDescription) signupDescription.textContent = 'Kaam dhoondhne wale worker ki details bhar kar BharLab par register karein.';
      if (signupSubmit) signupSubmit.textContent = isWorkerRegisterPage ? 'Register Worker' : 'Worker Register';
    } else {
      if (signupKicker) signupKicker.textContent = 'Sign Up';
      if (signupTitle) signupTitle.textContent = 'Create your account';
      if (signupDescription) signupDescription.textContent = 'Naye user ke liye basic details bhar kar BharLab account banayein.';
      if (signupSubmit) signupSubmit.textContent = 'Sign Up';
    }

    signupForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(signupForm);
      const fullName = String(formData.get('full_name') || '').trim();
      const email = String(formData.get('email') || '').trim().toLowerCase();
      const phone = String(formData.get('phone') || '').trim();
      const age = parseInt(formData.get('age') || '0');
      const location = String(formData.get('location') || '').trim();
      const workerCategory = String(formData.get('worker_category') || '').trim();
      // Multi-select checkboxes se categories collect karo
      const checkedCategories = Array.from(
        signupForm.querySelectorAll('input[name="worker_category_multi"]:checked')
      ).map(function(cb) { return cb.value; });
      const finalWorkerCategory = checkedCategories.length > 0
        ? checkedCategories.join(', ')
        : workerCategory;
      const password = String(formData.get('password') || '');
      const confirmPassword = String(formData.get('confirm_password') || '');
      // userType determine karo — multiple sources se check karo
      const formUserTypeVal = String(formData.get('user_type') || '').trim();
      const userType = (isWorkerSignupForm || formUserTypeVal === 'worker' || presetUserType === 'worker') ? 'worker' : 'member';
      const profileImageFile = signupProfileImage && signupProfileImage.files ? signupProfileImage.files[0] : null;
      const isWorkerSignup = userType === 'worker';

      hideMessage('signupError');
      hideMessage('otpStatus');
      clearAllFieldErrors(signupForm);

      if (!fullName || !phone || !password) {
        if (!fullName) setFieldError(signupForm.querySelector('[name="full_name"]'), '❌ Naam zaroori hai.');
        if (!phone) setFieldError(signupForm.querySelector('[name="phone"]'), '❌ Phone number zaroori hai.');
        if (!password) setFieldError(signupForm.querySelector('[name="password"]'), '❌ Password zaroori hai.');
        showError('signupError', '❌ Saare zaroori fields bhar dein.');
        return;
      }

      // Valid Indian mobile number check (6-9 se shuru hona chahiye)
      if (!/^[6-9]\d{9}$/.test(phone)) {
        setFieldError(signupForm.querySelector('[name="phone"]'), '❌ Valid 10 digit Indian number daalo (6-9 se shuru).');
        showError('signupError', '❌ Valid Indian mobile number daalo (10 digit, 6-9 se shuru).');
        return;
      }

      // Valid email format check
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setFieldError(signupForm.querySelector('[name="email"]'), '❌ Valid email daalo (jaise abc@gmail.com).');
        showError('signupError', '❌ Valid email address daalo (jaise abc@gmail.com).');
        return;
      }

      if (password.length < 6) {
        setFieldError(signupForm.querySelector('[name="password"]'), '❌ Password kam se kam 6 characters ka hona chahiye.');
        showError('signupError', 'Password kam se kam 6 characters ka hona chahiye.');
        return;
      }

      // Worker confirm password check
      if (isWorkerSignup) {
        var confirmPwd = String(formData.get('confirm_password') || '');
        if (!confirmPwd) {
          setFieldError(signupForm.querySelector('[name="confirm_password"]'), '❌ Confirm password daalna zaroori hai.');
          showError('signupError', '❌ Confirm password daalna zaroori hai.');
          return;
        }
        if (password !== confirmPwd) {
          setFieldError(signupForm.querySelector('[name="confirm_password"]'), '❌ Password match nahi kar raha.');
          showError('signupError', '❌ Password aur Confirm Password match nahi kar rahe.');
          return;
        }
      }

      if (!isWorkerSignup && password !== confirmPassword) {
        setFieldError(signupForm.querySelector('[name="confirm_password"]'), '❌ Password match nahi kar raha.');
        showError('signupError', 'Password aur confirm password same hone chahiye.');
        return;
      }

      // Early duplicate check
      const existingForCheck = getUsers();
      if (email && existingForCheck.some(function (u) { return u.email === email; })) {
        setFieldError(signupForm.querySelector('[name="email"]'), '❌ Ye email already registered hai.');
        showError('signupError', '❌ Ye email already registered hai. Please login karein.');
        return;
      }
      if (existingForCheck.some(function (u) { return u.phone === phone; })) {
        setFieldError(signupForm.querySelector('[name="phone"]'), '❌ Ye number already registered hai.');
        showError('signupError', '❌ Ye phone number already registered hai. Ek number se sirf ek account ban sakta hai.');
        return;
      }

      if (isWorkerSignup) {
        if (!location) {
          setFieldError(signupForm.querySelector('[name="location"]'), '❌ City/location zaroori hai.');
          showError('signupError', '❌ Location fill karo.');
          return;
        }
        if (!finalWorkerCategory) {
          showError('signupError', '❌ Kam se kam ek worker category chunein.');
          return;
        }

        if (!age || age < 18 || age > 60) {
          setFieldError(signupForm.querySelector('[name="age"]'), '❌ Age 18 se 60 ke beech honi chahiye.');
          showError('signupError', '❌ Age 18 se 60 saal ke beech honi chahiye.');
          return;
        }

        if (!profileImageFile) {
          setFieldError(signupForm.querySelector('[name="profile_image"]'), '❌ Profile photo upload karna zaroori hai.');
          showError('signupError', 'Worker image upload karna zaroori hai.');
          return;
        }

        // Document validation (optional - agar diya hai to validate karo)
        const docType = String(formData.get('document_type') || '').trim();
        const docNum = String(formData.get('document_number') || '').trim();
        
        // Agar dono diye hain to format validate karo
        if (docType && docNum) {
          if (docType === 'Aadhar Card' && !/^\d{12}$/.test(docNum)) {
            setFieldError(signupForm.querySelector('[name="document_number"]'), '❌ Aadhar 12 digit ka hona chahiye.');
            showError('signupError', '❌ Aadhar Card number 12 digit ka hona chahiye.');
            return;
          }
          if (docType === 'PAN Card' && !/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(docNum.toUpperCase())) {
            setFieldError(signupForm.querySelector('[name="document_number"]'), '❌ PAN format galat hai (jaise ABCDE1234F).');
            showError('signupError', '❌ PAN Card format galat hai (jaise ABCDE1234F).');
            return;
          }
        }
      }

      const referralCode = String(formData.get('referral_code') || '').trim();

      // Employer signup extra validation
      if (!isWorkerSignup) {
        const secQ = String(formData.get('security_question') || '').trim();
        const secA = String(formData.get('security_answer') || '').trim();
        if (!secQ) {
          setFieldError(signupForm.querySelector('[name="security_question"]'), '❌ Security question chunein.');
          showError('signupError', '❌ Security question chunein.');
          return;
        }
        if (!secA) {
          setFieldError(signupForm.querySelector('[name="security_answer"]'), '❌ Security answer daalo.');
          showError('signupError', '❌ Security answer daalo.');
          return;
        }
      }

      completeWorkerRegistration(fullName, email, phone, age, location, finalWorkerCategory, password, profileImageFile, isWorkerSignupForm, String(formData.get('pincode') || '').trim(), String(formData.get('security_question') || ''), String(formData.get('security_answer') || '').trim().toLowerCase(), String(formData.get('document_type') || ''), String(formData.get('document_number') || '').trim(), referralCode, userType);
    });

    function completeWorkerRegistration(fullName, email, phone, age, location, workerCategory, password, profileImageFile, isWorkerRegisterPage, pincode, securityQuestion, securityAnswer, documentType, documentNumber, usedReferralCode, forcedUserType) {
      const existingUsers = getUsers();

      // Email duplicate check - email ho to strict match
      if (email && existingUsers.some(function (user) { return user.email === email; })) {
        showError('signupError', 'Ye email already registered hai. Please login karein.');
        return;
      }

      // Phone duplicate check - har case mein strict
      if (existingUsers.some(function (user) { return user.phone === phone; })) {
        showError('signupError', 'Ye phone number already registered hai. Ek number se sirf ek account ban sakta hai.');
        return;
      }

      const isWorker = isWorkerRegisterPage || (forcedUserType === 'worker');
      const myReferralCode = 'REF' + phone.slice(-4) + Math.floor(100 + Math.random() * 900);
      let initialWallet = 0;
      
      if (usedReferralCode) {
        let referrerIndex = existingUsers.findIndex(function(u) { return u.referralCode && u.referralCode.toUpperCase() === usedReferralCode.toUpperCase(); });
        if (referrerIndex !== -1) {
          existingUsers[referrerIndex].walletBalance = (existingUsers[referrerIndex].walletBalance || 0) + 10;
          initialWallet += 10;
        }
      }

      const user = {
        fullName,
        email,
        phone,
        age: age || '',
        userType: isWorker ? 'worker' : 'member',
        password,
        securityQuestion: securityQuestion || '',
        securityAnswer: securityAnswer || '',
        location: location,
        pincode: pincode || '',
        workerCategory: isWorker ? workerCategory : '',
        profileImageName: isWorker && profileImageFile ? profileImageFile.name : '',
        documentType: documentType || '',
        documentNumber: documentNumber || '',
        referralCode: myReferralCode,
        usedReferralCode: usedReferralCode || '',
        createdAt: new Date().toISOString(),
        jobs: isWorker ? [
          {
            title: `${workerCategory} Job - ${location} Site`,
            location: location,
            pay: 'Rs 1,200/day',
            status: 'New'
          },
          {
            title: `${workerCategory} Job - ${location} Project`,
            location: location,
            pay: 'Rs 1,450/day',
            status: 'Applied'
          }
        ] : [],
        walletDeposit: 0,
        walletBalance: initialWallet,
        lastWithdrawal: ''
      };

      const users = existingUsers.slice();
      users.push(user);

      // Profile image base64 mein save karo
      if (profileImageFile) {
        const reader = new FileReader();
        reader.onload = function(e) {
          user.profileImageBase64 = e.target.result;
          users[users.length - 1] = user;
          saveUsers(users);
        };
        reader.readAsDataURL(profileImageFile);
      }

      // Document image base64 mein save karo
      const signupDocImg = document.getElementById('signupDocumentImage');
      const documentImageFile = signupDocImg && signupDocImg.files && signupDocImg.files[0] ? signupDocImg.files[0] : null;
      if (documentImageFile) {
        const docReader = new FileReader();
        docReader.onload = function(e) {
          user.documentImage = e.target.result;
          users[users.length - 1] = user;
          saveUsers(users);
          setSession(user);
        };
        docReader.readAsDataURL(documentImageFile);
      }

      saveUsers(users);
      setSession(user);

      // Firestore mein bhi save karo (async)
      if (window.DB_saveUser) {
        window.DB_saveUser(user).then(function() {
          console.log('✅ User saved to Firestore:', user.phone);
        });
      }

      // Image files temporarily attach karo Telegram ke liye (localStorage mein save nahi hongi)
      user._profileImageFile = profileImageFile || null;
      user._documentImageFile = documentImageFile || null;

      // Telegram notification bhejo
      sendRegistrationEmail(user);

      if (isWorkerRegisterPage || isWorker) {
        // Success popup dikhao aur phir login page pe bhejo
        showSuccessPopup('✅ Successfully Registered!', 'Aapka worker account ban gaya hai. Ab login karein.', function() {
          goToWorkerHome(user, false); // registration - login page pe bhejo
        });
      } else {
        goToDashboard(user);
      }
    }
  }

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(loginForm);
      const emailOrPhone = String(formData.get('email') || '').trim().toLowerCase();
      const password = String(formData.get('password') || '');
      const currentPath = window.location.pathname.toLowerCase();
      const isWorkerLoginPage = currentPath.endsWith('worker-login.html') || currentPath.includes('worker-login');

      clearAllFieldErrors(loginForm);
      hideMessage('loginError');

      // Field-level validation
      if (!emailOrPhone) {
        setFieldError(loginForm.querySelector('[name="email"]'), '❌ Email ya phone number daalo.');
        showError('loginError', '❌ Email ya phone number daalo.');
        return;
      }
      if (!password) {
        setFieldError(loginForm.querySelector('[name="password"]'), '❌ Password daalo.');
        showError('loginError', '❌ Password daalo.');
        return;
      }

      // Also check login_type hidden field as fallback
      const loginType = String(formData.get('login_type') || '');
      const isWorkerLogin = isWorkerLoginPage || loginType === 'worker';
      
      const user = getUsers().find(function (savedUser) {
        if (savedUser.password !== password) return false;
        if (isWorkerLogin && savedUser.userType !== 'worker') return false;
        // email ya phone se match karo
        var savedEmail = String(savedUser.email || '').trim().toLowerCase();
        var savedPhone = String(savedUser.phone || '').trim();
        return savedEmail === emailOrPhone || savedPhone === emailOrPhone || savedPhone === emailOrPhone.replace(/\D/g,'');
      });

      if (!user) {
        // Check if user exists but password is wrong
        const userExists = getUsers().find(function(savedUser) {
          var savedEmail = String(savedUser.email || '').trim().toLowerCase();
          var savedPhone = String(savedUser.phone || '').trim();
          return savedEmail === emailOrPhone || savedPhone === emailOrPhone || savedPhone === emailOrPhone.replace(/\D/g,'');
        });
        if (userExists) {
          setFieldError(loginForm.querySelector('[name="password"]'), '❌ Password galat hai.');
          showError('loginError', '❌ Password galat hai. Forgot Password se reset karein.');
        } else {
          setFieldError(loginForm.querySelector('[name="email"]'), '❌ Ye account registered nahi hai.');
          showError('loginError', isWorkerLogin
            ? '❌ Worker account nahi mila. Pehle worker register karein.'
            : '❌ Account nahi mila. Pehle sign up karein.');
        }
        return;
      }

      // Main login page pe worker ko block karo
      if (!isWorkerLogin && user.userType === 'worker') {
        setFieldError(loginForm.querySelector('[name="email"]'), '⚠️ Worker account — Worker Login use karein.');
        showError('loginError', '⚠️ Worker account hai. Kripya Worker Login page se login karein.');
        return;
      }

      setSession(user);
      if (isWorkerLogin) {
        goToWorkerHome(user, true); // login - dashboard pe bhejo
        return;
      }

      goToDashboard(user);
    });
  }

  const welcomeName = document.getElementById('welcomeName');
  if (welcomeName) {
    const params = new URLSearchParams(window.location.search);
    const urlName = params.get('name');
    const urlType = params.get('type');
    const session = JSON.parse(localStorage.getItem(sessionKey) || 'null');

    if (urlName) {
      welcomeName.textContent = urlName;
      document.getElementById('welcomeType').textContent = urlType
        ? urlType.charAt(0).toUpperCase() + urlType.slice(1)
        : 'Member';
      return;
    }

    if (!session) {
      window.location.href = 'login.html';
      return;
    }

    welcomeName.textContent = session.fullName || 'User';
    document.getElementById('welcomeType').textContent = session.userType
      ? session.userType.charAt(0).toUpperCase() + session.userType.slice(1)
      : 'Member';
  }

  const logoutLink = document.getElementById('logoutLink');
  if (logoutLink) {
    logoutLink.addEventListener('click', function (event) {
      event.preventDefault();
      localStorage.removeItem(sessionKey);
      window.location.href = 'index.html';
    });
  }

  const authButtons = document.getElementById('authButtons');
  const workerOnlyButton = document.getElementById('workerOnlyButton');
  if (authButtons) {
    const params = new URLSearchParams(window.location.search);
    const urlName = params.get('name');
    const urlType = params.get('type');
    const session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
    const activeUser = urlName
      ? { fullName: urlName, userType: urlType || 'member' }
      : session;

    if (urlName) {
      setSession({
        fullName: urlName,
        email: '',
        userType: urlType || 'member'
      });
    }

    if (activeUser && activeUser.fullName) {
      if (workerOnlyButton) {
        workerOnlyButton.hidden = true;
      }

      authButtons.innerHTML = '';

      const accountDropdown = document.createElement('div');
      accountDropdown.className = 'account-dropdown';

      const welcome = document.createElement('a');
      welcome.className = 'nav-welcome account-dropdown-trigger';
      welcome.href = '#';
      welcome.textContent = `Welcome, ${activeUser.fullName}`;

      const accountMenu = document.createElement('div');
      accountMenu.className = 'account-dropdown-menu';

      const hireWorker = document.createElement('a');
      hireWorker.href = '#hire-worker';
      hireWorker.textContent = '🔍 Hire Worker';

      const profileLink = document.createElement('a');
      profileLink.href = session.userType === 'worker' ? 'worker-dashboard.html' : 'dashboard.html';
      profileLink.textContent = '👤 My Profile';

      const myHiringsLink = document.createElement('a');
      myHiringsLink.href = 'dashboard.html';
      myHiringsLink.textContent = '📋 My Hirings';
      var bookings = JSON.parse(localStorage.getItem('bharlabBookings') || '[]');
      var myCount = bookings.filter(function(b){ return b.employerPhone === session.phone || b.employerName === session.fullName; }).length;
      if (myCount > 0) {
        myHiringsLink.innerHTML = '📋 My Hirings <span style="background:#6c63ff;color:#fff;border-radius:20px;padding:1px 7px;font-size:0.72em;font-weight:700;margin-left:4px;">' + myCount + '</span>';
      }

      const logoutItem = document.createElement('a');
      logoutItem.href = '#';
      logoutItem.className = 'account-logout';
      logoutItem.textContent = 'Logout';
      logoutItem.addEventListener('click', function (event) {
        event.preventDefault();
        localStorage.removeItem(sessionKey);
        window.location.href = 'index.html';
      });

      if (session.userType === 'worker') {
        accountMenu.append(profileLink, logoutItem);
      } else {
        accountMenu.append(hireWorker, profileLink, myHiringsLink, logoutItem);
      }
      accountDropdown.append(welcome, accountMenu);

      authButtons.append(accountDropdown);
    } else if (workerOnlyButton) {
      workerOnlyButton.hidden = false;
    }
  }

  // ── Worker Sub-tasks Data ──────────────────────────────
  var WORKER_SUBTASKS = {
    'electrician': [
      { key: 'basic_electrical', defDay: 300, label: '⚡ Basic Electrical Work', tasks: 'Switch/socket repair, Plug replacement, Bulb/holder fitting, Fan installation/repair, Tube light/LED install', price: '₹100 – ₹300',
        examples: 'Switch toot gaya, Bulb nahi jal raha, Fan band ho gaya, Socket kharab hai' },
      { key: 'home_wiring', defDay: 1500, label: '🏠 Home Wiring & Setup', tasks: 'New house wiring, Old wiring repair, Switchboard setup, Room wiring', price: '₹500 – ₹3000+',
        examples: 'Naye ghar ki wiring, Purani wiring badalni hai, Naya switchboard lagana hai' },
      { key: 'appliance_install', defDay: 800, label: '🔧 Appliance Installation', tasks: 'AC wiring, Geyser installation, Washing machine connection, Water motor connection', price: '₹300 – ₹1500',
        examples: 'AC install karna hai, Geyser lagana hai, Washing machine connection, Water pump lagana' },
      { key: 'fault_repair', defDay: 500, label: '⚡ Fault & Repair Work', tasks: 'Short circuit repair, Light nahi aa rahi (fault check), Fuse/MCB repair, Power fluctuation issue', price: '₹200 – ₹800',
        examples: 'Short circuit ho gaya, Light nahi aa rahi, MCB trip kar raha hai, Bijli fluctuation' },
      { key: 'commercial_elec', defDay: 2500, label: '🏢 Commercial Work', tasks: 'Shop/office wiring, Lighting setup, CCTV wiring, Maintenance', price: '₹500 – ₹5000+',
        examples: 'Dukan ki wiring, Office lighting, CCTV camera wiring, Monthly maintenance' },
      { key: 'advanced_elec', defDay: 5000, label: '🔋 Advanced / Premium Work', tasks: 'Inverter/battery setup, Solar panel wiring, Smart home setup, Earthing work', price: '₹1000 – ₹10000+',
        examples: 'Inverter lagana hai, Solar panel wiring, Smart switch setup, Earthing karna hai' }
    ],
    'plumber': [
      { key: 'basic_plumbing', defDay: 300, label: '🚿 Basic Plumbing', tasks: 'Tap repair/replacement, Pipe leakage fix, Flush tank repair, Washbasin fitting', price: '₹100 – ₹500',
        examples: 'Nal toot gaya, Pipe se paani aa raha, Flush kaam nahi kar raha, Washbasin lagana' },
      { key: 'bathroom_setup', defDay: 1500, label: '🏠 Bathroom Setup', tasks: 'New bathroom fitting, Shower installation, Geyser pipe connection, Commode fitting', price: '₹500 – ₹3000+',
        examples: 'Naya bathroom banana, Shower lagana, Geyser pipe connect, Western toilet fitting' },
      { key: 'pipeline_work', defDay: 2500, label: '🔧 Pipeline Work', tasks: 'New pipeline laying, Old pipe replacement, Underground pipe repair, Water tank connection', price: '₹500 – ₹5000+',
        examples: 'Naya pipe dalna, Purana pipe badalna, Underground leakage, Tank se connection' },
      { key: 'motor_pump', defDay: 1000, label: '🚰 Motor & Pump Work', tasks: 'Water motor installation, Pump repair, Borewell connection, Overhead tank fitting', price: '₹300 – ₹2000',
        examples: 'Motor lagani hai, Pump kharab hai, Borewell se connection, Tanki lagani hai' },
      { key: 'commercial_plumb', defDay: 5000, label: '🏢 Commercial Plumbing', tasks: 'Office/shop plumbing, Drainage setup, Multiple bathroom fitting', price: '₹1000 – ₹10000+',
        examples: 'Office mein plumbing, Drainage system, Hotel bathroom fitting' }
    ],
    'carpenter': [
      { key: 'furniture_repair', defDay: 300, label: '🪚 Furniture Repair', tasks: 'Chair/table repair, Almirah repair, Bed repair, Drawer fix', price: '₹100 – ₹500',
        examples: 'Kursi toot gayi, Almirah ka darwaza, Bed ka paya toot gaya, Drawer nahi khulta' },
      { key: 'door_window', defDay: 800, label: '🚪 Door & Window Work', tasks: 'Door fitting, Window frame repair, Lock fitting, Hinge replacement', price: '₹200 – ₹1500',
        examples: 'Darwaza nahi band hota, Khidki ka frame, Naya lock lagana, Hinge toot gayi' },
      { key: 'new_furniture', defDay: 5000, label: '🛋️ New Furniture Making', tasks: 'Sofa frame, Bed making, Wardrobe, Study table', price: '₹2000 – ₹20000+',
        examples: 'Naya palang banana, Wardrobe banana, Study table, Sofa frame repair' },
      { key: 'interior_wood', defDay: 10000, label: '🏠 Interior Woodwork', tasks: 'False ceiling frame, Partition wall, Kitchen cabinet, Modular furniture', price: '₹3000 – ₹50000+',
        examples: 'False ceiling, Kitchen cabinet, Partition wall, Modular wardrobe' },
      { key: 'construction_carp', defDay: 2000, label: '🏗️ Construction Carpentry', tasks: 'Shuttering work, Roof truss, Door/window frame installation', price: '₹500 – ₹5000+',
        examples: 'Shuttering kaam, Roof ka kaam, Naye darwaze ka frame' }
    ],
    'painter': [
      { key: 'interior_paint', defDay: 2000, label: '🎨 Interior Painting', tasks: 'Room painting, Hall painting, Ceiling painting, Putty work', price: '₹500 – ₹5000+',
        examples: 'Kamra paint karna, Hall painting, Ceiling paint, Putty + paint' },
      { key: 'exterior_paint', defDay: 5000, label: '🏠 Exterior Painting', tasks: 'Outside wall painting, Boundary wall, Waterproofing paint', price: '₹1000 – ₹10000+',
        examples: 'Bahar ki deewar, Boundary wall paint, Waterproof coating' },
      { key: 'polish_texture', defDay: 1500, label: '🖌️ Polish & Texture Work', tasks: 'Wood polish, Wall texture, Designer paint, Stencil work', price: '₹500 – ₹3000+',
        examples: 'Furniture polish, Texture wall, Designer pattern, Stencil design' },
      { key: 'commercial_paint', defDay: 8000, label: '🏢 Commercial Painting', tasks: 'Office/shop painting, Industrial painting, Large area painting', price: '₹2000 – ₹20000+',
        examples: 'Dukan paint, Office painting, Factory/warehouse paint' }
    ],
    'labor': [
      { key: 'construction_labor', defDay: 700, label: '🧱 Construction Labor', tasks: 'Brick laying, Cement mixing, Sand/material loading, Site cleaning', price: '₹400 – ₹800/day',
        examples: 'Eent lagana, Cement banana, Reti/bajri uthana, Site saaf karna' },
      { key: 'demolition_work', defDay: 900, label: '🏗️ Demolition Work', tasks: 'Wall breaking, Floor removal, Old structure demolition', price: '₹500 – ₹1000/day',
        examples: 'Deewar todna, Purana floor hatana, Purana structure todna' },
      { key: 'loading_unloading', defDay: 600, label: '🚛 Loading/Unloading', tasks: 'Material loading, Truck unloading, Warehouse work', price: '₹400 – ₹700/day',
        examples: 'Truck mein saman bharna, Truck se utarna, Godown kaam' },
      { key: 'general_labor', defDay: 500, label: '🌾 General Labor', tasks: 'Digging, Trenching, Leveling, Cleaning', price: '₹350 – ₹600/day',
        examples: 'Khudai karna, Nali banana, Zameen samtal karna, Safai karna' }
    ],
    'contractor': [
      { key: 'home_construction', defDay: 15000, label: '🏠 Home Construction', tasks: 'Full house construction, Room addition, Foundation work, RCC work', price: '₹500 – ₹2000/sqft',
        examples: 'Naya ghar banana, Kamra add karna, Neev ka kaam, Chhath dalna' },
      { key: 'renovation_work', defDay: 10000, label: '🔧 Renovation Work', tasks: 'Kitchen renovation, Bathroom renovation, Full home renovation', price: '₹50000 – ₹500000+',
        examples: 'Kitchen todke banana, Bathroom renovation, Poora ghar naya karna' },
      { key: 'commercial_const', defDay: 20000, label: '🏢 Commercial Construction', tasks: 'Shop/office construction, Warehouse, Industrial shed', price: 'Custom quote',
        examples: 'Dukan banana, Office construction, Godown/shed banana' },
      { key: 'civil_work', defDay: 8000, label: '🛣️ Civil Work', tasks: 'Road work, Drainage, Compound wall, Boundary fencing', price: '₹10000 – ₹100000+',
        examples: 'Rasta banana, Nali/drainage, Compound wall, Boundary fence' }
    ],
    'welder': [
      { key: 'gate_grill', defDay: 1500, label: '🔥 Gate & Grill Work', tasks: 'Main gate making, Window grill, Staircase railing, Balcony grill', price: '₹500 – ₹5000+',
        examples: 'Main gate banana, Khidki ki grill, Seedi ki railing, Balcony grill' },
      { key: 'structural_weld', defDay: 3000, label: '🏗️ Structural Welding', tasks: 'Steel structure, Shed making, Truss welding, Column welding', price: '₹1000 – ₹10000+',
        examples: 'Steel structure, Shed banana, Truss welding, Column ka kaam' },
      { key: 'repair_weld', defDay: 800, label: '🔧 Repair Welding', tasks: 'Broken gate repair, Furniture welding, Pipe welding, Tank repair', price: '₹200 – ₹1500',
        examples: 'Gate toot gaya, Furniture welding, Pipe joint, Tanki repair' }
    ],
    'driver': [
      { key: 'personal_driver', defDay: 1000, label: '🚗 Personal Driver', tasks: 'Daily driving, Airport drop/pickup, Outstation trip', price: '₹500 – ₹1500/day',
        examples: 'Roz office jaana, Airport drop, Bahar sheher jaana' },
      { key: 'commercial_driver', defDay: 1500, label: '🚛 Commercial Driver', tasks: 'Truck driving, Tempo driving, Material transport', price: '₹700 – ₹2000/day',
        examples: 'Truck chalana, Tempo se saman, Material delivery' },
      { key: 'school_driver', defDay: 800, label: '🏫 School/Office Driver', tasks: 'School van, Office cab, Regular route driving', price: '₹8000 – ₹15000/month',
        examples: 'Bachon ko school, Office cab, Regular route' }
    ],
    'cook': [
      { key: 'home_cook', defDay: 400, label: '🍳 Home Cook', tasks: 'Daily cooking, Breakfast/lunch/dinner, Tiffin service', price: '₹5000 – ₹12000/month',
        examples: 'Roz khana banana, Subah/dopahar/raat, Tiffin service' },
      { key: 'event_cook', defDay: 2000, label: '🎉 Event Cooking', tasks: 'Party cooking, Wedding food, Function catering', price: '₹1000 – ₹5000/event',
        examples: 'Party ka khana, Shaadi ka khana, Function catering' },
      { key: 'commercial_cook', defDay: 700, label: '🏢 Commercial Cook', tasks: 'Restaurant cooking, Dhaba, Canteen, Mess cooking', price: '₹10000 – ₹20000/month',
        examples: 'Restaurant mein kaam, Dhaba cook, Canteen/mess' }
    ],
    'helper': [
      { key: 'home_helper', defDay: 300, label: '🏠 Home Helper', tasks: 'Cleaning, Washing, Cooking help, Grocery shopping', price: '₹4000 – ₹8000/month',
        examples: 'Ghar saaf karna, Kapde dhona, Khana banana mein help, Sabzi lana' },
      { key: 'site_helper', defDay: 500, label: '🏗️ Site Helper', tasks: 'Material carrying, Mixing, Cleaning, Assisting workers', price: '₹350 – ₹600/day',
        examples: 'Saman uthana, Cement mix karna, Site saaf, Worker ki help' },
      { key: 'office_helper', defDay: 400, label: '🏢 Office Helper', tasks: 'Peon work, Delivery, Cleaning, Tea/coffee service', price: '₹6000 – ₹10000/month',
        examples: 'Peon kaam, Documents delivery, Office saaf, Chai banana' }
    ],
    'security': [
      { key: 'residential_sec', defDay: 600, label: '🏠 Residential Security', tasks: 'Society guard, Bungalow security, Night watchman', price: '₹8000 – ₹15000/month',
        examples: 'Society guard, Bungalow security, Raat ka chowkidar' },
      { key: 'commercial_sec', defDay: 800, label: '🏢 Commercial Security', tasks: 'Office/shop guard, Mall security, Bank security', price: '₹10000 – ₹18000/month',
        examples: 'Dukan/office guard, Mall security, Bank guard' },
      { key: 'event_sec', defDay: 1000, label: '🎉 Event Security', tasks: 'Party/event security, Crowd management', price: '₹500 – ₹1500/day',
        examples: 'Party security, Event mein crowd control' }
    ],
    'housekeeping': [
      { key: 'daily_cleaning', defDay: 300, label: '🧹 Daily Cleaning', tasks: 'Floor mopping, Dusting, Bathroom cleaning, Kitchen cleaning', price: '₹3000 – ₹7000/month',
        examples: 'Pocha lagana, Dusting, Bathroom saaf, Kitchen saaf' },
      { key: 'office_housekeep', defDay: 600, label: '🏢 Office Housekeeping', tasks: 'Office cleaning, Washroom maintenance, Pantry cleaning', price: '₹7000 – ₹15000/month',
        examples: 'Office saaf karna, Washroom clean, Pantry/kitchen' },
      { key: 'deep_cleaning', defDay: 2000, label: '🧽 Deep Cleaning', tasks: 'Full home deep clean, Sofa/carpet cleaning, AC cleaning', price: '₹1000 – ₹5000/visit',
        examples: 'Poora ghar deep clean, Sofa/carpet wash, AC servicing' }
    ],
    'gardener': [
      { key: 'garden_maint', defDay: 400, label: '🌱 Garden Maintenance', tasks: 'Plant watering, Trimming, Weeding, Fertilizing', price: '₹3000 – ₹8000/month',
        examples: 'Paudhe paani dena, Cutting/trimming, Kharpatwar hatana, Khad dalna' },
      { key: 'landscaping', defDay: 3000, label: '🌳 Landscaping', tasks: 'New garden setup, Tree planting, Lawn making, Pathway', price: '₹5000 – ₹50000+',
        examples: 'Naya garden banana, Ped lagana, Lawn banana, Rasta banana' }
    ]
  };

  // Worker type change → load sub-tasks
  var workerTypeInput = document.querySelector('input[name="worker_type"]');
  var subtaskPrice    = document.getElementById('workSubtaskPrice');
  var subtaskHidden   = document.getElementById('workSubtaskHidden');
  var subtaskDisplay  = document.getElementById('workSubtaskDisplay');
  var subtaskDisplayText = document.getElementById('workSubtaskDisplayText');
  var subtaskDropdown = document.getElementById('workSubtaskDropdown');

  window.toggleSubtaskDropdown = function() {
    if (subtaskDropdown) {
      subtaskDropdown.style.display = subtaskDropdown.style.display === 'none' ? 'block' : 'none';
    }
  };

  // Close dropdown on outside click
  document.addEventListener('click', function(e) {
    if (subtaskDropdown && subtaskDisplay && !subtaskDisplay.contains(e.target) && !subtaskDropdown.contains(e.target)) {
      subtaskDropdown.style.display = 'none';
    }
  });

  function selectSubtask(opt) {
    if (!opt) return;
    var displayPrice = opt._savedPrice || opt.price;
    subtaskHidden.value = opt.tasks;
    subtaskDisplayText.textContent = opt.label + ' — ' + displayPrice;
    subtaskDisplayText.style.color = '#1F2937';
    subtaskDropdown.style.display = 'none';
    subtaskPrice.innerHTML =
      '<span style="color:#f59e0b;font-weight:700;">👉 Price range: ' + displayPrice + '</span>'
      + (opt.examples ? '<br><span style="color:#6c63ff;font-size:0.9em;">📌 Jaise: ' + opt.examples + '</span>' : '');

    // Update problem hint with clickable chips
    var hint = document.getElementById('problemExamplesHint');
    var prob = document.getElementById('problemDetails');
    if (prob && opt.examples) {
      prob.value = ''; // Clear hidden input
      // Reset selected chips display
      var sw = document.getElementById('problemSelectedChips');
      var eh = document.getElementById('problemEmptyHint');
      if (sw) sw.innerHTML = '';
      if (eh) eh.style.display = 'inline';
    }
    // Store examples for autocomplete
    if (window._setProblemExamples) {
      window._setProblemExamples(opt.examples ? opt.examples.split(',').map(function(e){ return e.trim(); }) : []);
    }
    if (hint && opt.examples) {
      var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
      // Find sub.key from opt.label
      var subKey = null;
      var subDefDay = 0;
      Object.keys(WORKER_SUBTASKS).forEach(function(catK) {
        WORKER_SUBTASKS[catK].forEach(function(sub) {
          if (sub.label === opt.label && sub.key) {
            subKey = sub.key;
            subDefDay = sub.defDay || 0;
          }
        });
      });

      var chips = opt.examples.split(',').map(function(ex) {
        var e = ex.trim();
        var exKey  = subKey ? 'ex_' + subKey + '_' + e.replace(/[^a-zA-Z0-9]/g,'_').toLowerCase() : null;
        var minKey = subKey ? 'sub_' + subKey + '_min' : null;
        var itemP  = exKey  && pricing[exKey]  ? parseInt(pricing[exKey])  : 0;
        var subMin = minKey && pricing[minKey] ? parseInt(pricing[minKey]) : 0;
        // Use per-item > sub-min > default
        var price  = itemP > 0 ? itemP : subMin > 0 ? subMin : subDefDay > 0 ? subDefDay : 0;
        var priceTag = price > 0 ? ' <strong style="color:#4b3fa0;">₹' + price + '</strong>' : '';

        return '<span class="prob-chip" data-val="' + e.replace(/"/g,'&quot;') + '" data-price="' + price + '"'
          + ' onclick="toggleProbChip(this)"'
          + ' style="display:inline-block;background:#ede9fe;color:#6c63ff;padding:5px 12px;border-radius:20px;'
          + 'font-size:0.82em;font-weight:600;cursor:pointer;margin:3px 3px 0 0;border:2px solid #c4b5fd;transition:all 0.15s;">'
          + e + priceTag + '</span>';
      }).join('');
      hint.innerHTML = '<span style="font-size:0.78em;color:#888;font-weight:600;display:block;margin-bottom:4px;">💡 Select karo (ek ya zyada):</span>' + chips;
    }
  }

  window.toggleProbChip = function(el) {
    var val = el.getAttribute('data-val');
    var hiddenInput = document.getElementById('problemDetails');
    var selectedWrap = document.getElementById('problemSelectedChips');
    var emptyHint = document.getElementById('problemEmptyHint');
    if (!hiddenInput) return;

    var selected = el.getAttribute('data-selected') === '1';
    if (selected) {
      el.setAttribute('data-selected', '0');
      el.style.background = '#ede9fe';
      el.style.color = '#6c63ff';
      el.style.borderColor = '#c4b5fd';
    } else {
      el.setAttribute('data-selected', '1');
      el.style.background = '#6c63ff';
      el.style.color = '#fff';
      el.style.borderColor = '#4b3fa0';
    }

    // Collect all selected
    var allChips = document.querySelectorAll('.prob-chip[data-selected="1"]');
    var vals = [], total = 0;
    allChips.forEach(function(c){
      vals.push(c.getAttribute('data-val'));
      total += parseInt(c.getAttribute('data-price') || '0');
    });
    hiddenInput.value = vals.join(', ');

    // Update selected display with total
    if (selectedWrap) {
      selectedWrap.innerHTML = vals.map(function(v) {
        return '<span style="background:#6c63ff;color:#fff;padding:4px 12px;border-radius:20px;font-size:0.82em;font-weight:700;">'
          + v + '</span>';
      }).join('');
    }
    if (emptyHint) emptyHint.style.display = vals.length ? 'none' : 'inline';

    // Show total price below chips
    var hint = document.getElementById('problemExamplesHint');
    if (hint && vals.length > 0 && total > 0) {
      var existingLabel = hint.innerHTML.split('<br>')[0];
      hint.innerHTML = existingLabel
        + '<br><span style="color:#166534;font-weight:700;font-size:0.88em;">💰 Total: ₹' + total + '</span>'
        + ' <span style="color:#888;font-size:0.78em;">(' + vals.join(' + ') + ')</span>';
    } else if (hint && vals.length === 0) {
      // Remove total line, keep chips label
      hint.innerHTML = hint.innerHTML.split('<br>')[0];
    }

    // Update real-time price hint
    updateProblemPriceHint(vals);
  };

  function updateProblemPriceHint(vals) {
    var priceEl = document.getElementById('workSubtaskPrice');
    if (!priceEl) return;
    if (!vals || vals.length === 0) return;

    var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
    var totalMin = 0, totalMax = 0, found = false;
    var breakdown = [];

    vals.forEach(function(prob) {
      var probLower = prob.toLowerCase().trim();
      Object.keys(WORKER_SUBTASKS).forEach(function(catK) {
        WORKER_SUBTASKS[catK].forEach(function(sub) {
          var exArr = Array.isArray(sub.examples)
            ? sub.examples
            : (sub.examples ? sub.examples.split(',').map(function(e){ return e.trim(); }) : []);
          exArr.forEach(function(ex) {
            if (ex.trim().toLowerCase() === probLower && sub.key) {
              var exKey  = 'ex_' + sub.key + '_' + ex.replace(/[^a-zA-Z0-9]/g,'_').toLowerCase();
              var minKey = 'sub_' + sub.key + '_min';
              var maxKey = 'sub_' + sub.key + '_max';
              var itemP  = parseInt(pricing[exKey])  || 0;
              var sMin   = parseInt(pricing[minKey]) || 0;
              var sMax   = parseInt(pricing[maxKey]) || 0;
              if (itemP > 0) {
                totalMin += itemP; totalMax += itemP; found = true;
                breakdown.push(prob + ': ₹' + itemP);
              } else if (sMin > 0) {
                totalMin += sMin; totalMax += (sMax || sMin); found = true;
                breakdown.push(prob + ': ₹' + sMin + (sMax && sMax !== sMin ? '–₹' + sMax : ''));
              }
            }
          });
        });
      });
    });

    if (found) {
      var totalStr = totalMin === totalMax ? '₹' + totalMin : '₹' + totalMin + ' – ₹' + totalMax;
      // Get existing price range line
      var existingLines = priceEl.innerHTML.split('<br>');
      var firstLine = existingLines[0] || '';
      priceEl.innerHTML = firstLine
        + '<br><span style="color:#166534;font-weight:700;font-size:0.9em;">💰 Selected kaam ka total: <strong>' + totalStr + '</strong></span>'
        + '<br><span style="color:#888;font-size:0.78em;">' + breakdown.join(' + ') + '</span>';
    }
  }

  window.fillProblem = function(text) {
    // Find chip with this value and toggle it
    var chips = document.querySelectorAll('.prob-chip');
    for (var i = 0; i < chips.length; i++) {
      if (chips[i].getAttribute('data-val') === text) {
        toggleProbChip(chips[i]);
        return;
      }
    }
    // Fallback: add to hidden input directly
    var hiddenInput = document.getElementById('problemDetails');
    if (!hiddenInput) return;
    var cur = hiddenInput.value.trim();
    hiddenInput.value = cur ? cur + ', ' + text : text;
  };

  // Autocomplete for problem textarea
  (function() {
    var prob = document.getElementById('problemDetails');
    if (!prob) return;

    // Create autocomplete dropdown
    var ac = document.createElement('div');
    ac.id = 'problemAutocomplete';
    ac.style.cssText = 'display:none;position:absolute;background:#fff;border:1.5px solid #d1c9f5;border-radius:10px;box-shadow:0 6px 20px rgba(108,99,255,0.13);z-index:9999;max-height:200px;overflow-y:auto;width:100%;';
    var wrap = prob.parentElement;
    wrap.style.position = 'relative';
    wrap.appendChild(ac);

    var _currentExamples = [];

    // Called when subtask selected - store examples
    window._setProblemExamples = function(examples) {
      _currentExamples = examples || [];
    };

    prob.addEventListener('input', function() {
      var val = prob.value;
      // Get last word/phrase after last comma
      var parts = val.split(',');
      var last = parts[parts.length - 1].trim().toLowerCase();

      if (!last || _currentExamples.length === 0) { ac.style.display = 'none'; return; }

      var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
      var matches = _currentExamples.filter(function(e) {
        return e.toLowerCase().includes(last) && !val.toLowerCase().includes(e.toLowerCase());
      });

      if (matches.length === 0) { ac.style.display = 'none'; return; }

      ac.innerHTML = matches.map(function(e) {
        // Find price
        var exKey = null;
        Object.keys(WORKER_SUBTASKS).forEach(function(catK) {
          WORKER_SUBTASKS[catK].forEach(function(sub) {
            if (sub.examples && sub.examples.indexOf(e) !== -1) {
              exKey = 'ex_' + sub.key + '_' + e.replace(/[^a-zA-Z0-9]/g,'_').toLowerCase();
            }
          });
        });
        var price = exKey && pricing[exKey] ? ' — <strong style="color:#6c63ff;">₹' + pricing[exKey] + '</strong>' : '';
        return '<div onclick="fillProblem(\'' + e.replace(/'/g,"\\'") + '\')" '
          + 'style="padding:9px 14px;cursor:pointer;font-size:0.88em;color:#1F2937;border-bottom:1px solid #f0eeff;"'
          + ' onmouseover="this.style.background=\'#f5f3ff\'" onmouseout="this.style.background=\'#fff\'">'
          + e + price + '</div>';
      }).join('');
      ac.style.display = 'block';
    });

    prob.addEventListener('blur', function() {
      setTimeout(function(){ ac.style.display = 'none'; }, 200);
    });
  })();

  if (workerTypeInput && subtaskDropdown) {
    function loadSubtasks(val) {
      var key = val.toLowerCase().trim();
      var found = null;
      // Exact + partial matching for all categories
      var keyMap = {
        'electrician': 'electrician',
        'plumber': 'plumber',
        'carpenter': 'carpenter',
        'painter': 'painter',
        'labor': 'labor',
        'labour': 'labor',
        'contractor': 'contractor',
        'welder': 'welder',
        'driver': 'driver',
        'cook': 'cook',
        'helper': 'helper',
        'security guard': 'security',
        'security': 'security',
        'housekeeping': 'housekeeping',
        'cleaner': 'housekeeping',
        'gardener': 'gardener'
      };
      // First try exact match
      if (keyMap[key]) {
        found = keyMap[key];
      } else {
        // Then partial match
        Object.keys(keyMap).forEach(function(k) {
          if (key.includes(k)) found = keyMap[k];
        });
      }

      // Reset
      subtaskHidden.value = '';
      subtaskDisplayText.textContent = found ? '-- Kaam ki type chunein --' : '-- Koi bhi kaam --';
      subtaskDisplayText.style.color = '#aaa';
      subtaskPrice.innerHTML = '';
      subtaskDropdown.innerHTML = '';

      if (found && WORKER_SUBTASKS[found]) {
        var opts = WORKER_SUBTASKS[found];
        subtaskDropdown.innerHTML = opts.map(function(o, i) {
          // Get saved price range if available
          var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
          var minKey = 'sub_' + (found === 'electrician' ? ['basic_electrical','home_wiring','appliance_install','fault_repair','commercial_elec','advanced_elec'][i]
            : found === 'plumber' ? ['basic_plumbing','bathroom_setup','pipeline_work','motor_pump','commercial_plumb'][i]
            : found === 'carpenter' ? ['furniture_repair','door_window','new_furniture','interior_wood','construction_carp'][i]
            : found === 'painter' ? ['interior_paint','exterior_paint','polish_texture','commercial_paint'][i]
            : found === 'labor' ? ['construction_labor','demolition_work','loading_unloading','general_labor'][i]
            : found === 'contractor' ? ['home_construction','renovation_work','commercial_const','civil_work'][i]
            : found === 'welder' ? ['gate_grill','structural_weld','repair_weld'][i]
            : found === 'driver' ? ['personal_driver','commercial_driver','school_driver'][i]
            : found === 'cook' ? ['home_cook','event_cook','commercial_cook'][i]
            : found === 'helper' ? ['home_helper','site_helper','office_helper'][i]
            : found === 'security' ? ['residential_sec','commercial_sec','event_sec'][i]
            : found === 'housekeeping' ? ['daily_cleaning','office_housekeep','deep_cleaning'][i]
            : found === 'gardener' ? ['garden_maint','landscaping'][i] : '') + '_min';
          var maxKey = minKey.replace('_min','_max');
          var priceDisplay = (pricing[minKey] && pricing[maxKey])
            ? '₹' + pricing[minKey] + ' – ₹' + pricing[maxKey]
            : o.price;

          return '<div class="subtask-opt" data-i="' + i + '" data-key="' + found + '" data-price="' + priceDisplay + '"'
            + ' style="padding:12px 16px;cursor:pointer;border-bottom:1px solid #f0eeff;transition:background 0.15s;"'
            + ' onmouseover="this.style.background=\'#f5f3ff\'" onmouseout="this.style.background=\'#fff\'">'
            + '<div style="font-weight:700;color:#4b3fa0;font-size:0.9em;margin-bottom:3px;">' + o.label + '</div>'
            + '<div style="font-size:0.78em;color:#f59e0b;font-weight:600;margin-bottom:3px;">👉 ' + priceDisplay + '</div>'
            + '<div style="font-size:0.76em;color:#6c63ff;">📌 ' + (o.examples || '') + '</div>'
            + '</div>';
        }).join('');

        subtaskDropdown.querySelectorAll('.subtask-opt').forEach(function(el) {
          el.addEventListener('click', function() {
            var i = parseInt(el.getAttribute('data-i'));
            var k = el.getAttribute('data-key');
            var savedPrice = el.getAttribute('data-price');
            var opt = WORKER_SUBTASKS[k][i];
            opt._savedPrice = savedPrice;
            selectSubtask(opt);
          });
        });
      } else {
        subtaskHidden.value = val + ' - general work';
        subtaskDropdown.innerHTML = '<div style="padding:12px 16px;color:#888;font-size:0.88em;">Is category ke liye kaam ki details type karein.</div>';
      }
    }

    workerTypeInput.addEventListener('input', function(){ loadSubtasks(this.value); });
    workerTypeInput.addEventListener('change', function(){ loadSubtasks(this.value); });
  }

  const searchPanel = document.querySelector('.worker-search');
  if (searchPanel) {

    function runWorkerSearch(skipValidation) {
      const formData = new FormData(searchPanel);
      const workerType = String(formData.get('worker_type') || '').trim();
      const workDetails = String(formData.get('work_details') || '').trim();
      const problemDetails = document.getElementById('problemDetails') ? document.getElementById('problemDetails').value.trim() : '';
      const city = String(formData.get('city') || '').trim();
      const pincode = String(formData.get('pincode') || '').trim();
      const workDate = formData.get('work_date');
      const workTime = formData.get('work_time');
      const result = document.getElementById('searchResult');
      const resultsBox = document.getElementById('workerResults');

      // Login check
      const session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
      if (!session || !session.fullName) {
        if (!skipValidation) showLoginModal();
        return;
      }

      // Problem validation - sirf manual submit pe enforce karo
      if (!skipValidation && !problemDetails) {
        result.hidden = false;
        result.innerHTML = '<span style="color:#e53e3e;font-weight:600;">❌ Kripya problem select karein (neeche chips mein se)</span>';
        return;
      }

      result.hidden = false;
      result.textContent = 'Workers dhoondh rahe hain...';
      resultsBox.hidden = false;
      resultsBox.innerHTML = renderSkeletonCards(3);

      window.setTimeout(function () {
        const registeredMatches = getMatchingRegisteredWorkers(workerType, city, pincode);

        if (registeredMatches.length === 0) {
          var areaLabel = pincode ? escapeHtml(city || 'aapke area') + ' (' + escapeHtml(pincode) + ')' : escapeHtml(city || 'aapke area');
          result.innerHTML = `
            <div class="no-service-msg">
              <span class="no-service-icon">😔</span>
              <strong>Is pincode/city mein abhi koi verified worker nahi mila.</strong>
              <p>Hum jald hi <em>${areaLabel}</em> mein BharLab launch karenge. Tab tak thoda intezaar karein!</p>
            </div>`;
          resultsBox.hidden = true;
          return;
        }

        // Sort by availability: available first, then working, then not_available
        registeredMatches.sort(function(a, b) {
          var aAvail = a.availability || 'available';
          var bAvail = b.availability || 'available';
          var order = { 'available': 1, 'working': 2, 'not_available': 3 };
          return (order[aAvail] || 1) - (order[bAvail] || 1);
        });

        result.textContent = `${registeredMatches.length} verified worker${registeredMatches.length > 1 ? 's' : ''} mil ${registeredMatches.length > 1 ? 'gaye' : 'gaya'} aapki city mein!`;

        // Store for filter re-render
        window._lastResults = registeredMatches;
        window._lastWorkDetails    = workDetails;
        window._lastProblemDetails = problemDetails;
        window._lastCity           = city;
        window._lastPincode        = pincode;
        window._lastLandmark       = String(formData.get('landmark') || '').trim();
        window._lastAddress        = String(formData.get('address') || '').trim();
        window._lastWorkTime       = workTime || '';

        renderWorkerResults(registeredMatches, resultsBox);
        resultsBox.hidden = false;
      }, 700);
    }

    // ── Filter/Sort bar render ──────────────────────────────────────────────
    function renderSkeletonCards(count) {
      var card = '<div class="worker-skeleton-card">'
        + '<div class="sk-base sk-avatar"></div>'
        + '<div>'
        + '<div class="sk-base sk-line-lg"></div>'
        + '<div class="sk-base sk-line-md"></div>'
        + '<div class="sk-base sk-line-sm"></div>'
        + '<div class="sk-actions">'
        + '<div class="sk-base sk-btn"></div>'
        + '<div class="sk-base sk-btn"></div>'
        + '<div class="sk-base sk-btn"></div>'
        + '</div>'
        + '</div>'
        + '<div class="sk-base sk-badge"></div>'
        + '</div>';
      var html = '';
      for (var i = 0; i < count; i++) html += card;
      return html;
    }

    function renderWorkerResults(workers, box) {
      if (!box) box = document.getElementById('workerResults');

      // Get current filter values
      var filterAvail = (document.getElementById('filterAvail') || {}).value || '';
      var filterRating = parseFloat((document.getElementById('filterRating') || {}).value || '0') || 0;
      var sortBy = (document.getElementById('filterSort') || {}).value || 'availability';

      // Apply filters
      var filtered = workers.filter(function(w) {
        if (filterAvail && (w.availability || 'available') !== filterAvail) return false;
        if (filterRating > 0) {
          var allReviews = JSON.parse(localStorage.getItem('bharlabWorkerReviews') || '[]');
          var wRevs = allReviews.filter(function(r){ return r.workerPhone === w.phone && r.status === 'approved'; });
          var avg = wRevs.length ? wRevs.reduce(function(s,r){ return s+r.rating; },0) / wRevs.length : 0;
          if (avg < filterRating) return false;
        }
        return true;
      });

      // Apply sort
      var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
      filtered.sort(function(a, b) {
        if (sortBy === 'rating_desc') {
          var allRevs = JSON.parse(localStorage.getItem('bharlabWorkerReviews') || '[]');
          var getAvg = function(w) {
            var r = allRevs.filter(function(x){ return x.workerPhone === w.phone && x.status === 'approved'; });
            return r.length ? r.reduce(function(s,x){ return s+x.rating; },0)/r.length : 0;
          };
          return getAvg(b) - getAvg(a);
        }
        if (sortBy === 'price_asc') {
          var getRate = function(w) { var c = (w.workerCategory||'').split(',')[0].trim().toLowerCase(); return pricing[c] || 600; };
          return getRate(a) - getRate(b);
        }
        if (sortBy === 'price_desc') {
          var getRate2 = function(w) { var c = (w.workerCategory||'').split(',')[0].trim().toLowerCase(); return pricing[c] || 600; };
          return getRate2(b) - getRate2(a);
        }
        // default: availability
        var order = { available: 1, working: 2, not_available: 3 };
        return (order[a.availability||'available']||1) - (order[b.availability||'available']||1);
      });

      // Filter bar HTML
      var filterBar = '<div id="workerFilterBar" style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:14px;padding:12px 14px;background:#fff;border-radius:14px;border:1.5px solid #e5e7eb;box-shadow:0 1px 6px rgba(0,0,0,0.05);">'
        + '<span style="font-size:0.78em;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:0.05em;flex-shrink:0;">🔽 Filter:</span>'

        // Availability filter
        + '<select id="filterAvail" onchange="window._applyFilters()" style="padding:7px 12px;border-radius:20px;border:1.5px solid #e5e7eb;font-size:0.82em;font-weight:600;background:#f8fafc;outline:none;cursor:pointer;">'
        + '<option value="">🟢 Sab Workers</option>'
        + '<option value="available"' + (filterAvail==='available'?' selected':'') + '>✅ Available</option>'
        + '<option value="working"'   + (filterAvail==='working'  ?' selected':'') + '>⏳ Working</option>'
        + '</select>'

        // Rating filter
        + '<select id="filterRating" onchange="window._applyFilters()" style="padding:7px 12px;border-radius:20px;border:1.5px solid #e5e7eb;font-size:0.82em;font-weight:600;background:#f8fafc;outline:none;cursor:pointer;">'
        + '<option value="0">⭐ Koi bhi Rating</option>'
        + '<option value="4"' + (filterRating>=4?' selected':'') + '>⭐ 4+ Stars</option>'
        + '<option value="3"' + (filterRating>=3&&filterRating<4?' selected':'') + '>⭐ 3+ Stars</option>'
        + '</select>'

        // Sort
        + '<select id="filterSort" onchange="window._applyFilters()" style="padding:7px 12px;border-radius:20px;border:1.5px solid #e5e7eb;font-size:0.82em;font-weight:600;background:#f8fafc;outline:none;cursor:pointer;">'
        + '<option value="availability"'  + (sortBy==='availability' ?' selected':'') + '>📶 Availability</option>'
        + '<option value="rating_desc"'   + (sortBy==='rating_desc'  ?' selected':'') + '>⭐ Best Rating</option>'
        + '<option value="price_asc"'     + (sortBy==='price_asc'    ?' selected':'') + '>💰 Price: Low→High</option>'
        + '<option value="price_desc"'    + (sortBy==='price_desc'   ?' selected':'') + '>💰 Price: High→Low</option>'
        + '</select>'

        // Active filter count badge + reset
        + (filterAvail || filterRating > 0 || sortBy !== 'availability'
          ? '<button onclick="window._resetFilters()" style="padding:6px 14px;border-radius:20px;background:#fee2e2;color:#dc2626;border:none;font-size:0.78em;font-weight:700;cursor:pointer;">✕ Reset</button>'
          : '')

        + '<span style="margin-left:auto;font-size:0.78em;color:#6b7280;font-weight:600;">'
        + filtered.length + ' / ' + workers.length + ' workers</span>'
        + '</div>';

      // No results after filter
      var cardsHtml = '';
      if (filtered.length === 0) {
        cardsHtml = '<div style="text-align:center;padding:32px 16px;background:#fff;border-radius:14px;">'
          + '<div style="font-size:2rem;margin-bottom:8px;">🔍</div>'
          + '<p style="color:#6b7280;font-size:0.9em;">Is filter ke saath koi worker nahi mila.</p>'
          + '<button onclick="window._resetFilters()" style="margin-top:10px;background:#138808;color:#fff;border:none;padding:8px 20px;border-radius:8px;font-weight:700;cursor:pointer;font-size:0.85em;">Filters Hatao</button>'
          + '</div>';
      } else {
        var workerReviews = JSON.parse(localStorage.getItem('bharlabWorkerReviews') || '[]');
        cardsHtml = filtered.map(function(worker) {
          var avatarHtml = worker.profileImageBase64
            ? '<img src="' + worker.profileImageBase64 + '" class="worker-result-photo" alt="' + escapeHtml(worker.fullName) + '">'
            : '<div class="worker-result-avatar">' + escapeHtml((worker.fullName || 'W').charAt(0)) + '</div>';

          var availability = worker.availability || 'available';
          var availBadge = '';
          var hireDisabled = '';
          if (availability === 'available') {
            availBadge = '<span style="display:inline-block;padding:3px 10px;border-radius:12px;font-size:0.75em;font-weight:600;background:#dcfce7;color:#16a34a;margin-left:8px;">✅ Available</span>';
          } else if (availability === 'working') {
            availBadge = '<span style="display:inline-block;padding:3px 10px;border-radius:12px;font-size:0.75em;font-weight:600;background:#fef3c7;color:#d97706;margin-left:8px;">⏳ Working</span>';
            hireDisabled = ' disabled style="opacity:0.5;cursor:not-allowed;"';
          } else {
            availBadge = '<span style="display:inline-block;padding:3px 10px;border-radius:12px;font-size:0.75em;font-weight:600;background:#fee2e2;color:#dc2626;margin-left:8px;">❌ Not Available</span>';
            hireDisabled = ' disabled style="opacity:0.5;cursor:not-allowed;"';
          }

          var wReviews = workerReviews.filter(function(r){ return r.workerPhone === worker.phone && r.status === 'approved'; });
          var avgRating = wReviews.length ? (wReviews.reduce(function(s,r){ return s + r.rating; }, 0) / wReviews.length).toFixed(1) : null;
          var ratingHtml = avgRating
            ? '<span style="color:#f59e0b;font-weight:700;font-size:0.85em;">⭐ ' + avgRating + ' (' + wReviews.length + ' review' + (wReviews.length > 1 ? 's' : '') + ')</span>'
            : '<span style="color:#aaa;font-size:0.82em;">No reviews yet</span>';

          var mainCat = (worker.workerCategory||'').split(',')[0].trim().toLowerCase();
          var dayRate   = pricing[mainCat] || 600;
          var monthRate = dayRate * 26;
          var selectedProblems = window._lastProblemDetails ? window._lastProblemDetails.split(',').map(function(p){ return p.trim(); }).filter(Boolean) : [];
          var priceHtml = '';
          if (selectedProblems.length > 0) {
            var pricingData = JSON.parse(localStorage.getItem('bharlabSubtaskPricing') || '{}');
            var totalMin = 0, totalMax = 0;
            selectedProblems.forEach(function(prob) {
              var key = (worker.workerCategory||'').split(',')[0].trim().toLowerCase() + '_' + prob.toLowerCase().replace(/\s+/g,'_');
              var pd = pricingData[key] || pricingData[prob.toLowerCase().replace(/\s+/g,'_')] || null;
              if (pd) { totalMin += pd.min||0; totalMax += pd.max||0; }
              else { totalMin += dayRate; totalMax += dayRate * 1.5; }
            });
            var priceStr = totalMin === totalMax ? '₹' + totalMin : '₹' + totalMin + ' – ₹' + totalMax;
            priceHtml = '<div style="background:#f0fdf4;border:1.5px solid #bbf7d0;border-radius:10px;padding:6px 12px;margin:4px 0;">'
              + '<span style="color:#166534;font-weight:700;font-size:0.85em;">💰 Est. Cost: ' + priceStr + '</span>'
              + '</div>';
          }
          if (!priceHtml) {
            priceHtml = '<span style="background:#f0fdf4;color:#166634;padding:3px 10px;border-radius:10px;font-size:0.82em;font-weight:700;">💰 ₹' + dayRate + '/day · ₹' + monthRate + '/mo</span>';
          }

          return `<div class="worker-result-card">
              ${avatarHtml}
              <div class="worker-result-info">
                <strong>${escapeHtml(worker.fullName)}${availBadge}</strong>
                <span>${escapeHtml(titleCase(worker.workerCategory)).split(',').slice(0,3).join(', ')}${worker.workerCategory && worker.workerCategory.split(',').length > 3 ? '...' : ''} · ${escapeHtml(worker.location || '')}${worker.age ? ' · 🎂 ' + worker.age + ' saal' : ''}${worker.serviceRadius ? ' · 📍 ' + worker.serviceRadius + ' km radius' : ''}</span>
                ${window.renderBadgesHtml(worker)}
                <div style="margin:4px 0;display:flex;gap:8px;align-items:center;">${ratingHtml} ${priceHtml}</div>
                <div class="worker-result-actions">
                  <a href="tel:${escapeHtml(worker.phone)}" class="worker-call" style="display:inline-flex;align-items:center;gap:5px;text-decoration:none;">📞 Call</a>
                  <a href="https://wa.me/91${escapeHtml(worker.phone.replace(/\D/g,'').slice(-10))}" target="_blank" rel="noopener" class="worker-chat" style="display:inline-flex;align-items:center;gap:5px;text-decoration:none;background:#dcfce7;color:#166534;">💬 WhatsApp</a>
                  <button type="button" class="worker-hire" data-phone="${escapeHtml(worker.phone)}" data-name="${escapeHtml(worker.fullName)}" data-cat="${escapeHtml(worker.workerCategory||'')}"${hireDisabled}>✅ Hire</button>
                  <button type="button" class="worker-review-btn" data-phone="${escapeHtml(worker.phone)}" data-name="${escapeHtml(worker.fullName)}" style="background:#fef3c7;color:#d97706;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-size:0.82em;font-weight:600;">⭐ Review</button>
                  <button type="button" onclick="showReportModal('worker','${escapeHtml(worker.phone)}','${escapeHtml(worker.fullName)}')" style="background:#fee2e2;color:#dc2626;border:none;padding:6px 14px;border-radius:8px;cursor:pointer;font-size:0.82em;font-weight:600;">🚩 Report</button>
                  ${worker.referralCode ? `<a href="worker.html?ref=${escapeHtml(worker.referralCode)}" target="_blank" style="background:#faf5ff;color:#7c3aed;border:1px solid #c4b5fd;padding:6px 14px;border-radius:8px;cursor:pointer;font-size:0.82em;font-weight:600;text-decoration:none;">🔗 Profile</a>` : ''}
                </div>
              </div>
              <div class="worker-result-badge">Verified Worker</div>
            </div>`;
        }).join('');
      }

      box.innerHTML = filterBar + cardsHtml;

      // Re-attach event listeners
      box.querySelectorAll('.worker-hire').forEach(function(btn) {
        btn.addEventListener('click', function() {
          if (btn.disabled) return;
          _pgWorkDetails = window._lastWorkDetails || ''; _pgProblemDetails = window._lastProblemDetails || '';
          _pgCity = window._lastCity || ''; _pgPincode = window._lastPincode || '';
          _pgLandmark = window._lastLandmark || ''; _pgAddress = window._lastAddress || '';
          _pgWorkTime = window._lastWorkTime || '';
          showPaymentModal(btn.getAttribute('data-phone'), btn.getAttribute('data-name'), 'hire', btn.getAttribute('data-cat'));
        });
      });
      box.querySelectorAll('.worker-review-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
          showWorkerReviewModal(btn.getAttribute('data-phone'), btn.getAttribute('data-name'));
        });
      });
    }

    // Filter apply / reset helpers
    window._applyFilters = function() {
      if (!window._lastResults) return;
      renderWorkerResults(window._lastResults, document.getElementById('workerResults'));
    };
    window._resetFilters = function() {
      var fa = document.getElementById('filterAvail');
      var fr = document.getElementById('filterRating');
      var fs = document.getElementById('filterSort');
      if (fa) fa.value = '';
      if (fr) fr.value = '0';
      if (fs) fs.value = 'availability';
      window._applyFilters();
    };

    // Form submit pe full validation ke saath search
    searchPanel.addEventListener('submit', function (event) {
      event.preventDefault();
      runWorkerSearch(false);
    });

    // Pincode 6 digits hote hi auto search (skipValidation = true)
    var livePincodeInput = document.getElementById('searchPincode');
    if (livePincodeInput) {
      livePincodeInput.addEventListener('input', function () {
        var pin = this.value.replace(/\D/g, '').slice(0, 6);
        this.value = pin;
        if (pin.length === 6) {
          runWorkerSearch(true);
        }
      });
    }
  }

  // Payment Modal - Worker Book Karo (Online / Cash)
  function showPaymentModal(workerPhone, workerName, action, workerCat) {
    var existing = document.getElementById('paymentGateModal');
    if (existing) existing.remove();
    _pgMethod = null;

    // Calculate day rate for this worker
    var pricing = JSON.parse(localStorage.getItem('bharlabPricing') || '{}');
    var catKey = (workerCat || '').toLowerCase().split(',')[0].trim();
    var knownKeys = ['labor','helper','contractor','carpenter','electrician','plumber','painter','welder','driver','security','housekeeping','cook','gardener','other'];
    var matchedKey = knownKeys.find(function(k){ return catKey.includes(k); }) || 'other';
    var defaults = {labor:800,helper:700,contractor:1000,carpenter:1200,electrician:1400,plumber:1200,painter:1000,welder:1300,driver:1100,security:900,housekeeping:750,cook:1000,gardener:800,other:800};
    _pgDayRate = pricing[matchedKey] !== undefined ? pricing[matchedKey] : defaults[matchedKey];

    // If problems selected, calculate estimated cost
    var selectedProblems = _pgProblemDetails ? _pgProblemDetails.split(',').map(function(p){ return p.trim(); }).filter(Boolean) : [];
    var estimatedTotal = 0;
    if (selectedProblems.length > 0) {
      selectedProblems.forEach(function(prob) {
        Object.keys(WORKER_SUBTASKS).forEach(function(catK) {
          WORKER_SUBTASKS[catK].forEach(function(sub) {
            var exArr = Array.isArray(sub.examples)
              ? sub.examples
              : (sub.examples ? sub.examples.split(',').map(function(e){ return e.trim(); }) : []);
            exArr.forEach(function(ex) {
              if (ex.trim().toLowerCase() === prob.toLowerCase()) {
                var exKey = 'ex_' + sub.key + '_' + ex.replace(/[^a-zA-Z0-9]/g,'_').toLowerCase();
                var minKey = 'sub_' + sub.key + '_min';
                if (pricing[exKey]) estimatedTotal += parseInt(pricing[exKey]);
                else if (pricing[minKey]) estimatedTotal += parseInt(pricing[minKey]);
              }
            });
          });
        });
      });
    }
    if (estimatedTotal > 0) _pgDayRate = estimatedTotal;

    var modal = document.createElement('div');
    modal.id = 'paymentGateModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:440px;width:95%;text-align:left;padding:0;overflow:hidden;border-radius:20px;">
        <div style="background:linear-gradient(90deg,#4b3fa0,#6c63ff);padding:20px 24px 16px;position:relative;text-align:center;">
          <button class="login-modal-close" id="pgModalClose" style="color:#fff;opacity:0.8;">✕</button>
          <div style="font-size:2rem;margin-bottom:4px;">👷</div>
          <h3 style="color:#fff;font-size:1.1rem;margin-bottom:2px;">${escapeHtml(workerName)}</h3>
          <p style="color:rgba(255,255,255,0.8);font-size:0.82em;">Worker Book Karein</p>
        </div>
        <div style="padding:20px 24px;">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
            <div>
              <label style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:4px;">📅 KAAM KI DATE</label>
              <input type="date" id="pgWorkDate" style="width:100%;padding:8px 10px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.9em;outline:none;box-sizing:border-box;">
            </div>
            <div>
              <label style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:4px;">⏱️ KITNE DIN</label>
              <select id="pgDuration" style="width:100%;padding:8px 10px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.9em;outline:none;box-sizing:border-box;">
                <option value="1">1 Din</option>
                <option value="3">3 Din</option>
                <option value="7">1 Hafta</option>
                <option value="15">15 Din</option>
                <option value="30">1 Mahina</option>
              </select>
            </div>
          </div>
          <label style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:8px;">💳 PAYMENT TARIKA CHUNEIN</label>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px;">
            <div id="pgOptOnline" onclick="pgSelectMethod('online')" style="border:2px solid #d1c9f5;border-radius:12px;padding:14px 10px;cursor:pointer;text-align:center;">
              <div style="font-size:1.5rem;margin-bottom:4px;">📱</div>
              <div style="font-weight:700;color:#4b3fa0;font-size:0.88em;">Online Pay</div>
              <div style="font-size:0.72em;color:#888;margin-top:2px;">UPI / GPay / PhonePe</div>
              <div style="font-size:0.7em;color:#22c55e;font-weight:600;margin-top:4px;">✅ Advance booking</div>
            </div>
            <div id="pgOptCash" onclick="pgSelectMethod('cash')" style="border:2px solid #d1c9f5;border-radius:12px;padding:14px 10px;cursor:pointer;text-align:center;">
              <div style="font-size:1.5rem;margin-bottom:4px;">💵</div>
              <div style="font-weight:700;color:#4b3fa0;font-size:0.88em;">Cash on Hand</div>
              <div style="font-size:0.72em;color:#888;margin-top:2px;">Worker ko seedha do</div>
              <div style="font-size:0.7em;color:#f59e0b;font-weight:600;margin-top:4px;">⚡ Turant contact</div>
            </div>
          </div>
          <div id="pgOnlineSection" style="display:none;margin-bottom:14px;">
            <label style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:6px;">💰 ADVANCE AMOUNT</label>
            <div style="display:flex;gap:8px;margin-bottom:8px;">
              <button onclick="pgSelectAmt(499,this)" class="pg-amt-btn" style="flex:1;padding:7px 4px;border-radius:20px;border:2px solid #6c63ff;background:#fff;color:#6c63ff;font-weight:700;cursor:pointer;font-size:0.82em;">₹499</button>
              <button onclick="pgSelectAmt(999,this)" class="pg-amt-btn" style="flex:1;padding:7px 4px;border-radius:20px;border:2px solid #6c63ff;background:#fff;color:#6c63ff;font-weight:700;cursor:pointer;font-size:0.82em;">₹999</button>
              <button onclick="pgSelectAmt(1999,this)" class="pg-amt-btn" style="flex:1;padding:7px 4px;border-radius:20px;border:2px solid #6c63ff;background:#fff;color:#6c63ff;font-weight:700;cursor:pointer;font-size:0.82em;">₹1999</button>
            </div>
            <input type="number" id="pgCustomAmt" placeholder="Ya custom amount..." min="1"
              style="width:100%;padding:9px 12px;border-radius:10px;border:1.5px solid #d1c9f5;font-size:0.95em;box-sizing:border-box;outline:none;text-align:center;">
          </div>
          <!-- Wallet Discount -->
          <div id="pgWalletSection" style="display:none;margin-bottom:14px;">
            <div style="background:linear-gradient(135deg,#f0fdf4,#dcfce7);border:1.5px solid #86efac;border-radius:12px;padding:12px 16px;">
              <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="font-size:1.2rem;">💰</span>
                  <div>
                    <div style="font-size:0.8em;font-weight:700;color:#166534;">Wallet Balance</div>
                    <div style="font-size:1rem;font-weight:800;color:#16a34a;" id="pgWalletBal">₹0</div>
                  </div>
                </div>
                <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
                  <div style="position:relative;width:44px;height:24px;">
                    <input type="checkbox" id="pgUseWallet" onchange="pgCalcTotal()" style="opacity:0;width:0;height:0;position:absolute;">
                    <span id="pgWalletToggle" style="position:absolute;inset:0;background:#d1d5db;border-radius:20px;transition:0.2s;cursor:pointer;" onclick="document.getElementById('pgUseWallet').click();"></span>
                    <span id="pgWalletKnob" style="position:absolute;left:2px;top:2px;width:20px;height:20px;background:#fff;border-radius:50%;transition:0.2s;pointer-events:none;box-shadow:0 1px 4px rgba(0,0,0,0.2);"></span>
                  </div>
                  <span style="font-size:0.82em;font-weight:600;color:#166534;">Use Wallet</span>
                </label>
              </div>
              <div id="pgWalletApplied" style="display:none;margin-top:8px;padding:6px 10px;background:#fff;border-radius:8px;font-size:0.82em;color:#166534;font-weight:600;border:1px solid #86efac;">
                ✅ <span id="pgWalletDiscount">₹0</span> wallet se deduct hoga
              </div>
            </div>
          </div>

          <!-- Total Summary -->
          <div id="pgTotalBox" style="display:none;background:linear-gradient(135deg,#f5f3ff,#ede9fe);border:2px solid #c4b5fd;border-radius:12px;padding:12px 16px;margin-bottom:14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:0.8em;color:#7e22ce;font-weight:600;">📅 Duration</span>
              <span id="pgTotalDays" style="font-size:0.85em;font-weight:700;color:#4b3fa0;">—</span>
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:0.8em;color:#7e22ce;font-weight:600;">💰 Daily Rate</span>
              <span id="pgDailyRate" style="font-size:0.85em;font-weight:700;color:#4b3fa0;">—</span>
            </div>
            <div id="pgWalletRow" style="display:none;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <span style="font-size:0.8em;color:#16a34a;font-weight:600;">💳 Wallet Discount</span>
              <span id="pgWalletDeductAmt" style="font-size:0.85em;font-weight:700;color:#16a34a;">-₹0</span>
            </div>
            <div style="border-top:1px solid #c4b5fd;margin:8px 0;"></div>
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:0.9em;color:#6c63ff;font-weight:700;">💵 TOTAL AMOUNT</span>
              <span id="pgTotalAmt" style="font-size:1.2rem;font-weight:800;color:#4b3fa0;">—</span>
            </div>
          </div>

          <button id="pgConfirmBtn" onclick="pgConfirm('${escapeHtml(workerPhone)}','${escapeHtml(workerName)}')"
            style="width:100%;padding:13px;background:linear-gradient(90deg,#6c63ff,#a78bfa);color:#fff;border:none;border-radius:12px;font-size:1em;font-weight:700;cursor:pointer;opacity:0.45;pointer-events:none;">
            ⬆️ Pehle payment tarika chunein
          </button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    var today = new Date().toISOString().split('T')[0];
    document.getElementById('pgWorkDate').value = today;
    document.getElementById('pgWorkDate').min   = today;
    document.getElementById('pgModalClose').addEventListener('click', function(){ modal.remove(); });
    modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });

    // Auto-calculate total when duration changes
    document.getElementById('pgDuration').addEventListener('change', pgCalcTotal);
  }

  var _pgMethod = null;
  var _pgDayRate = 0;
  var _pgWorkDetails = '';
  var _pgProblemDetails = '';
  var _pgCity = '';
  var _pgPincode = '';
  var _pgLandmark = '';
  var _pgAddress = '';
  var _pgWorkTime = '';

  window.pgCalcTotal = function() {
    var dur = parseInt(document.getElementById('pgDuration').value) || 1;
    var total = _pgDayRate * dur;
    var durLabel = dur === 1 ? '1 Din' : dur === 7 ? '1 Hafta' : dur === 30 ? '1 Mahina' : dur + ' Din';

    // Wallet toggle
    var useWallet = document.getElementById('pgUseWallet') && document.getElementById('pgUseWallet').checked;
    var session = JSON.parse(localStorage.getItem('bharlabSession') || '{}');
    var allUsers = JSON.parse(localStorage.getItem('bharlabUsers') || '[]');
    var userIndex = allUsers.findIndex(function(u){ return u.phone === session.phone || u.email === session.email; });
    var walletBal = userIndex !== -1 ? (allUsers[userIndex].walletBalance || 0) : 0;
    var discount = useWallet ? Math.min(total, walletBal) : 0;
    var finalTotal = total - discount;

    // Update toggle visual
    var toggle = document.getElementById('pgWalletToggle');
    var knob = document.getElementById('pgWalletKnob');
    if (toggle && knob) {
      toggle.style.background = useWallet ? '#22c55e' : '#d1d5db';
      knob.style.left = useWallet ? '22px' : '2px';
    }

    // Wallet applied row
    var appliedEl = document.getElementById('pgWalletApplied');
    var discountEl = document.getElementById('pgWalletDiscount');
    var walletRow = document.getElementById('pgWalletRow');
    var walletDeductEl = document.getElementById('pgWalletDeductAmt');
    if (appliedEl) appliedEl.style.display = (useWallet && discount > 0) ? 'block' : 'none';
    if (discountEl) discountEl.textContent = '₹' + discount;
    if (walletRow) walletRow.style.display = (useWallet && discount > 0) ? 'flex' : 'none';
    if (walletDeductEl) walletDeductEl.textContent = '-₹' + discount;

    var totalBox = document.getElementById('pgTotalBox');
    if (totalBox) {
      totalBox.style.display = 'block';
      document.getElementById('pgTotalDays').textContent = durLabel;
      document.getElementById('pgDailyRate').textContent = '₹' + _pgDayRate + '/day';
      document.getElementById('pgTotalAmt').textContent  = '₹' + finalTotal.toLocaleString('en-IN');
    }
    // Auto-fill advance amount with final total
    var amtEl = document.getElementById('pgCustomAmt');
    if (amtEl) amtEl.value = finalTotal;
  };

  window.pgSelectMethod = function(method) {
    _pgMethod = method;
    var oEl = document.getElementById('pgOptOnline');
    var cEl = document.getElementById('pgOptCash');
    var sec = document.getElementById('pgOnlineSection');
    var walletSec = document.getElementById('pgWalletSection');
    var btn = document.getElementById('pgConfirmBtn');

    if (method === 'online') {
      oEl.style.cssText += ';border:2px solid #6c63ff;background:#f5f3ff;';
      cEl.style.cssText += ';border:2px solid #d1c9f5;background:#fff;';
      sec.style.display = 'block';

      // Show wallet section if balance > 0
      var session = JSON.parse(localStorage.getItem('bharlabSession') || '{}');
      var allUsers = JSON.parse(localStorage.getItem('bharlabUsers') || '[]');
      var userIndex = allUsers.findIndex(function(u){ return u.phone === session.phone || u.email === session.email; });
      var walletBal = userIndex !== -1 ? (allUsers[userIndex].walletBalance || 0) : 0;
      if (walletSec) {
        walletSec.style.display = walletBal > 0 ? 'block' : 'none';
        var walletBalEl = document.getElementById('pgWalletBal');
        if (walletBalEl) walletBalEl.textContent = '₹' + walletBal;
      }

      btn.textContent = '📱 Pay Online & Worker Book Karo';
    } else {
      cEl.style.cssText += ';border:2px solid #22c55e;background:#f0fdf4;';
      oEl.style.cssText += ';border:2px solid #d1c9f5;background:#fff;';
      sec.style.display = 'none';
      if (walletSec) walletSec.style.display = 'none';
      btn.textContent = '💵 Cash Deal — Contact Dekho';
    }
    btn.style.opacity = '1'; btn.style.pointerEvents = 'auto';
    pgCalcTotal();
  };

  window.pgSelectAmt = function(amt, btn) {
    document.getElementById('pgCustomAmt').value = amt;
    document.querySelectorAll('.pg-amt-btn').forEach(function(b){ b.style.background='#fff'; b.style.color='#6c63ff'; });
    btn.style.background = '#6c63ff'; btn.style.color = '#fff';
  };

  window.pgConfirm = function(phone, name) {
    var date     = document.getElementById('pgWorkDate').value;
    var duration = document.getElementById('pgDuration').value;
    var modal    = document.getElementById('paymentGateModal');
    if (_pgMethod === 'online') {
      var rawAmt = (document.getElementById('pgCustomAmt') && document.getElementById('pgCustomAmt').value) || '499';
      if (isNaN(rawAmt) || Number(rawAmt) < 1) { alert('Valid amount daalo.'); return; }
      var amt = Number(rawAmt);

      var useWallet = document.getElementById('pgUseWallet') && document.getElementById('pgUseWallet').checked;
      var session = JSON.parse(localStorage.getItem('bharlabSession') || '{}');
      var allUsers = JSON.parse(localStorage.getItem('bharlabUsers') || '[]');
      var userIndex = allUsers.findIndex(function(u){ return u.phone === session.phone || u.email === session.email; });
      var walletBal = userIndex !== -1 ? (allUsers[userIndex].walletBalance || 0) : 0;

      // Original total before wallet
      var dur = parseInt(duration) || 1;
      var originalTotal = _pgDayRate * dur;
      var discount = useWallet ? Math.min(originalTotal, walletBal) : 0;
      var finalAmt = originalTotal - discount;

      if (modal) modal.remove();

      // Deduct wallet immediately if used
      if (discount > 0 && userIndex !== -1) {
        allUsers[userIndex].walletBalance = walletBal - discount;
        saveUsers(allUsers);
      }

      if (finalAmt <= 0) {
        // Fully paid by wallet
        var payDetails = { utr: 'WALLET-' + Date.now(), upiName: 'Wallet Balance', txnId: 'WALLET' };
        pgSaveBooking(phone, name, date, duration, 'online', originalTotal, payDetails);
        pgShowContact(phone, name, date, duration, 'online', originalTotal);
        var doneModal = document.createElement('div');
        doneModal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
        doneModal.innerHTML = '<div style="background:#fff;border-radius:20px;max-width:340px;width:100%;padding:28px 24px;text-align:center;">'
          + '<div style="font-size:2.5rem;margin-bottom:10px;">✅</div>'
          + '<h3 style="color:#16a34a;margin-bottom:8px;">Booking Confirmed!</h3>'
          + '<p style="color:#888;font-size:0.88em;margin-bottom:16px;">Wallet se <strong style="color:#16a34a;">₹' + discount + '</strong> deduct ho gaye.<br>Booking complete ho gayi!</p>'
          + '<button onclick="this.closest(\'div\').parentElement.remove()" style="width:100%;padding:12px;background:linear-gradient(90deg,#16a34a,#22c55e);color:#fff;border:none;border-radius:10px;font-size:1em;font-weight:700;cursor:pointer;">OK</button>'
          + '</div>';
        document.body.appendChild(doneModal);
      } else {
        if (discount > 0) {
          // Show info that wallet was partially used
          setTimeout(function(){
            var info = document.createElement('div');
            info.style.cssText = 'position:fixed;top:20px;left:50%;transform:translateX(-50%);background:#16a34a;color:#fff;padding:10px 20px;border-radius:10px;font-size:0.88em;font-weight:700;z-index:99999;box-shadow:0 4px 16px rgba(0,0,0,0.2);';
            info.textContent = '💰 Wallet se ₹' + discount + ' deduct! Bacha hua ₹' + finalAmt + ' pay karein.';
            document.body.appendChild(info);
            setTimeout(function(){ info.remove(); }, 4000);
          }, 300);
        }
        pgShowPaymentScanner(phone, name, date, duration, finalAmt, discount, originalTotal, userIndex);
      }
    } else {
      if (modal) modal.remove();
      pgSaveBooking(phone, name, date, duration, 'cash', 0, {});
      pgShowContact(phone, name, date, duration, 'cash', 0);
    }
  };

  function pgSaveBooking(phone, name, date, duration, method, amt, payDetails) {
    var bookings = JSON.parse(localStorage.getItem('bharlabBookings') || '[]');
    var session  = JSON.parse(localStorage.getItem('bharlabSession') || 'null');
    var empPhone = '';
    if (session && session.phone) {
      empPhone = session.phone;
    } else if (session && session.fullName) {
      var users = JSON.parse(localStorage.getItem('bharlabUsers') || '[]');
      var eu = users.find(function(u){ return u.fullName === session.fullName; });
      if (eu) empPhone = eu.phone || '';
    }

    // Save address to user profile for future auto-fill
    if (session && session.phone) {
      var users = getUsers();
      var userIndex = users.findIndex(function(u){ return u.phone === session.phone; });
      if (userIndex !== -1) {
        users[userIndex].savedCity = _pgCity || users[userIndex].savedCity || '';
        users[userIndex].savedPincode = _pgPincode || users[userIndex].savedPincode || '';
        users[userIndex].savedLandmark = _pgLandmark || users[userIndex].savedLandmark || '';
        users[userIndex].savedAddress = _pgAddress || users[userIndex].savedAddress || '';
        saveUsers(users);
        // Update session
        session.savedCity = users[userIndex].savedCity;
        session.savedPincode = users[userIndex].savedPincode;
        session.savedLandmark = users[userIndex].savedLandmark;
        session.savedAddress = users[userIndex].savedAddress;
        setSession(session);
      }
    }

    bookings.unshift({
      id: Date.now(), workerPhone: phone, workerName: name,
      employerName: session ? session.fullName : 'Guest',
      employerPhone: empPhone,
      workDate: date, duration: duration,
      paymentMethod: method, advanceAmt: amt,
      workDetails: _pgWorkDetails || '',
      problemDetails: _pgProblemDetails || '',
      city: _pgCity || '',
      pincode: _pgPincode || '',
      landmark: _pgLandmark || '',
      address: _pgAddress || '',
      workTime: _pgWorkTime || '',
      utr: payDetails && payDetails.utr ? payDetails.utr : '',
      upiName: payDetails && payDetails.upiName ? payDetails.upiName : '',
      txnId: payDetails && payDetails.txnId ? payDetails.txnId : '',
      payImg: payDetails && payDetails.payImg ? payDetails.payImg : '',
      workerReferralCode: (function(){ var wu = JSON.parse(localStorage.getItem('bharlabUsers')||'[]').find(function(u){ return u.phone === phone; }); return wu ? (wu.referralCode||'') : ''; })(),
      status: 'pending', createdAt: new Date().toISOString()
    });
    localStorage.setItem('bharlabBookings', JSON.stringify(bookings));

    // Firestore mein bhi save karo (async)
    if (window.DB_saveBooking) {
      window.DB_saveBooking(bookings[0]);
    }

    // Worker ko notification create karo
    createWorkerNotification(bookings[0]);

    // Telegram notification
    sendBookingTelegram(bookings[0]);

    // WhatsApp message worker ko bhejo (free)
    sendWhatsAppToWorker(bookings[0]);
  }

  function sendBookingTelegram(b) {
    var BOT_TOKEN = '8603124227:AAFOLVy6DfzwYoUX45C7reg4Ogxi22e9PVU';
    var CHAT_ID   = '1757827312';
    var method    = b.paymentMethod === 'online' ? '📱 Online ₹' + (b.advanceAmt||0) : '💵 Cash on Hand';
    
    var msg = '🔔 *New Worker Booking - BharLab*\n\n'
      + '━━━━━━━━━━━━━━━━━━━━\n'
      + '🆔 *Booking ID:* #' + String(b.id).slice(-6) + '\n'
      + '━━━━━━━━━━━━━━━━━━━━\n\n'
      + '👤 *EMPLOYER DETAILS*\n'
      + '• Name: ' + (b.employerName||'—') + '\n'
      + '• Phone: ' + (b.employerPhone||'—') + '\n\n'
      + '👷 *WORKER DETAILS*\n'
      + '• Name: ' + (b.workerName||'—') + '\n'
      + '• Phone: ' + (b.workerPhone||'—') + '\n\n'
      + '� *LOCATION DETAILS*\n'
      + '• City: ' + (b.city||'—') + '\n'
      + '• Pincode: ' + (b.pincode||'—') + '\n'
      + (b.landmark ? '• Landmark: ' + b.landmark + '\n' : '')
      + (b.address ? '• Full Address: ' + b.address + '\n' : '') + '\n'
      + '📅 *WORK DETAILS*\n'
      + '• Date: ' + (b.workDate||'—') + '\n'
      + (b.workTime ? '• Time: ' + b.workTime + '\n' : '')
      + '• Duration: ' + (b.duration == 1 ? '1 Din' : b.duration == 7 ? '1 Hafta' : b.duration == 30 ? '1 Mahina' : (b.duration||'—') + ' Din') + '\n'
      + (b.workDetails ? '• Kaam: ' + b.workDetails + '\n' : '')
      + (b.problemDetails ? '• Problem: ' + b.problemDetails + '\n' : '') + '\n'
      + '💳 *PAYMENT DETAILS*\n'
      + '• Method: ' + method + '\n'
      + (b.utr ? '• UTR: ' + b.utr + '\n' : '')
      + (b.upiName ? '• UPI Name: ' + b.upiName + '\n' : '')
      + (b.txnId ? '• Transaction ID: ' + b.txnId + '\n' : '') + '\n'
      + '🕐 *Booking Time:* ' + new Date(b.createdAt).toLocaleString('en-IN');

    fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendMessage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT_ID, text: msg, parse_mode: 'Markdown' })
    }).catch(function(){});

    // Send payment screenshot if available
    if (b.payImg && b.paymentMethod === 'online') {
      // Convert base64 to blob and send
      try {
        var arr = b.payImg.split(',');
        var mime = arr[0].match(/:(.*?);/)[1];
        var bstr = atob(arr[1]);
        var n = bstr.length;
        var u8arr = new Uint8Array(n);
        while(n--) u8arr[n] = bstr.charCodeAt(n);
        var blob = new Blob([u8arr], {type: mime});
        var fd = new FormData();
        fd.append('chat_id', CHAT_ID);
        fd.append('photo', blob, 'payment.jpg');
        fd.append('caption', '💳 Payment Screenshot - Booking #' + String(b.id).slice(-6) + ' · UTR: ' + (b.utr||'—') + ' · ₹' + (b.advanceAmt||0));
        fetch('https://api.telegram.org/bot' + BOT_TOKEN + '/sendPhoto', { method: 'POST', body: fd }).catch(function(){});
      } catch(e) {}
    }
  }

  function sendWhatsAppToWorker(b) {
    var workerPhone = String(b.workerPhone || '').replace(/\D/g, '').slice(-10);
    if (!workerPhone || workerPhone.length < 10) return;

    var empName   = b.employerName || 'Employer';
    var empPhone  = b.employerPhone || '';
    var workDate  = b.workDate
      ? new Date(b.workDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
      : '—';
    var duration  = b.duration == 1 ? '1 Din' : b.duration == 7 ? '1 Hafta (7 Din)' : b.duration == 30 ? '1 Mahina (30 Din)' : (b.duration || 1) + ' Din';
    var method    = b.paymentMethod === 'online' ? 'Online (UPI) ₹' + (b.advanceAmt || 0) + ' advance' : 'Cash on Hand';
    var city      = b.city ? '\n📍 City: ' + b.city : '';
    var address   = b.address ? '\n🏠 Address: ' + b.address : '';
    var workInfo  = b.workDetails ? '\n🔧 Kaam: ' + b.workDetails : '';

    var msg = '🎉 *BharLab - Aapko Hire Kiya Gaya!*\n\n'
      + '👤 *Employer:* ' + empName + '\n'
      + (empPhone ? '📞 *Contact:* ' + empPhone + '\n' : '')
      + '\n📅 *Kaam Ki Date:* ' + workDate
      + '\n⏱️ *Duration:* ' + duration
      + '\n💳 *Payment:* ' + method
      + city + address + workInfo
      + '\n\n✅ BharLab app mein login karke Accept ya Reject karein.\n'
      + '🔗 bharlab.in/worker-login.html';

    var waUrl = 'https://wa.me/91' + workerPhone + '?text=' + encodeURIComponent(msg);

    // Small delay taaki booking confirmation pehle dikhe
    setTimeout(function () {
      window.open(waUrl, '_blank');
    }, 1500);
  }

  function createWorkerNotification(booking) {
    var notifications = JSON.parse(localStorage.getItem('bharlabNotifications') || '[]');
    var session = JSON.parse(localStorage.getItem('bharlabSession') || 'null');
    var empName = session ? session.fullName : (booking.employerName || 'Employer');
    var workDate = booking.workDate ? new Date(booking.workDate).toLocaleDateString('en-IN', {day:'numeric',month:'short',year:'numeric'}) : '—';
    notifications.unshift({
      id: booking.id,
      bookingId: booking.id,
      workerPhone: booking.workerPhone,
      type: 'new_booking',
      title: '🎉 Aapko Hire Kiya Gaya!',
      message: empName + ' ne aapko ' + workDate + ' ke liye hire kiya hai. Accept ya Reject karein.',
      employerName: empName,
      employerPhone: booking.employerPhone || '',
      workDate: booking.workDate,
      duration: booking.duration,
      paymentMethod: booking.paymentMethod,
      advanceAmt: booking.advanceAmt || 0,
      read: false,
      createdAt: new Date().toISOString()
    });
    localStorage.setItem('bharlabNotifications', JSON.stringify(notifications));

    // Firestore mein bhi save karo (async)
    if (window.DB_saveNotification) {
      window.DB_saveNotification(notifications[0]);
    }
  }

  function pgShowPaymentScanner(phone, name, date, duration, amt, discount, originalAmt, userIndex) {
    var existing = document.getElementById('pgScannerModal');
    if (existing) existing.remove();
    var upi = 'himanshusaini6002@barodampay';
    var upiUrl = 'upi://pay?pa=' + upi + '&pn=BharLab&am=' + amt + '&cu=INR&tn=BharLab+Worker+Booking';
    var qrUrl  = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(upiUrl);
    var isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);

    var modal = document.createElement('div');
    modal.id = 'pgScannerModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:440px;width:95%;padding:0;overflow:hidden;border-radius:20px;text-align:center;">

        <!-- Step 1: Pay -->
        <div style="background:linear-gradient(135deg,#4b3fa0,#6c63ff);padding:20px 24px 16px;">
          <div style="color:rgba(255,255,255,0.7);font-size:0.75em;font-weight:700;margin-bottom:4px;">STEP 1 — PAYMENT KAREIN</div>
          <div style="color:#fff;font-size:1.8rem;font-weight:800;">₹${amt}</div>
          <div style="color:rgba(255,255,255,0.8);font-size:0.82em;">Worker Booking Advance</div>
        </div>

        <div style="padding:20px 24px;">
          <!-- QR Code -->
          <div style="background:#f8f7ff;border-radius:14px;padding:16px;margin-bottom:14px;display:inline-block;">
            <img src="${qrUrl}" style="width:180px;height:180px;border-radius:10px;display:block;" alt="QR Code">
            <div style="font-size:0.78em;color:#888;margin-top:8px;">📱 Phone se scan karein</div>
          </div>

          <div style="background:#ede9fe;border-radius:10px;padding:10px 14px;margin-bottom:14px;font-size:0.85em;">
            <div style="color:#888;font-size:0.75em;font-weight:600;margin-bottom:2px;">UPI ID</div>
            <div style="color:#4b3fa0;font-weight:700;">${upi}</div>
          </div>

          ${isMobile ? `<a href="${upiUrl}" style="display:block;width:100%;padding:11px;background:linear-gradient(90deg,#6c63ff,#a78bfa);color:#fff;border-radius:10px;font-weight:700;text-decoration:none;margin-bottom:12px;box-sizing:border-box;">📱 UPI App Se Pay Karein</a>` : ''}

          <div style="border-top:1px solid #f0eeff;padding-top:14px;margin-top:4px;">
            <div style="color:#4b3fa0;font-size:0.82em;font-weight:700;margin-bottom:12px;">STEP 2 — PAYMENT DETAILS BHAREIN</div>

            <label style="display:block;margin-bottom:10px;text-align:left;">
              <span style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:3px;">📋 UTR / Reference Number *</span>
              <input type="text" id="pgUTR" placeholder="12 digit UTR number (e.g. 123456789012)" maxlength="30"
                style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.9em;box-sizing:border-box;outline:none;">
            </label>

            <label style="display:block;margin-bottom:10px;text-align:left;">
              <span style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:3px;">👤 UPI Account Name *</span>
              <input type="text" id="pgUpiName" placeholder="Jis naam se payment ki (e.g. Himanshu Saini)" maxlength="60"
                style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.9em;box-sizing:border-box;outline:none;">
            </label>

            <label style="display:block;margin-bottom:10px;text-align:left;">
              <span style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:3px;">🔢 Transaction ID <span style="font-weight:400;">(optional)</span></span>
              <input type="text" id="pgTxnId" placeholder="Transaction ID ya Order ID"
                style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.9em;box-sizing:border-box;outline:none;">
            </label>

            <label style="display:block;margin-bottom:14px;text-align:left;">
              <span style="font-size:0.75em;color:#888;font-weight:600;display:block;margin-bottom:3px;">📸 Payment Screenshot *</span>
              <input type="file" id="pgPayImg" accept="image/*"
                style="width:100%;font-size:0.85em;padding:6px 0;">
            </label>

            <p id="pgScannerMsg" style="font-size:0.82em;color:#e53e3e;margin-bottom:8px;text-align:left;"></p>

            <button id="pgSubmitScan" style="width:100%;padding:12px;background:linear-gradient(90deg,#22c55e,#16a34a);color:#fff;border:none;border-radius:10px;font-size:1em;font-weight:700;cursor:pointer;margin-bottom:8px;">
              ✅ Payment Submit Karo — Booking Confirm
            </button>
            <button onclick="document.getElementById('pgScannerModal').remove()" style="width:100%;padding:9px;background:#f8f7ff;color:#888;border:1.5px solid #e5e7eb;border-radius:10px;font-size:0.85em;cursor:pointer;">
              Cancel
            </button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById('pgSubmitScan').addEventListener('click', function() {
      var utr    = document.getElementById('pgUTR').value.trim();
      var upiName = document.getElementById('pgUpiName').value.trim();
      var txnId  = document.getElementById('pgTxnId').value.trim();
      var imgFile = document.getElementById('pgPayImg').files[0];
      var msg    = document.getElementById('pgScannerMsg');

      if (!utr) { msg.textContent = '❌ UTR/Reference number zaroori hai.'; return; }
      if (!upiName) { msg.textContent = '❌ UPI account name zaroori hai.'; return; }
      if (!imgFile) { msg.textContent = '❌ Payment screenshot zaroori hai.'; return; }

      msg.textContent = 'Processing...'; msg.style.color = '#888';
      var reader = new FileReader();
      reader.onload = function(e) {
        modal.remove();
        if (discount && discount > 0 && userIndex !== undefined && userIndex !== -1) {
          var allUsers = JSON.parse(localStorage.getItem('bharlabUsers') || '[]');
          if (allUsers[userIndex]) {
            allUsers[userIndex].walletBalance -= discount;
            saveUsers(allUsers);
          }
        }
        var payDetails = { utr: utr, upiName: upiName, txnId: txnId, payImg: e.target.result };
        pgSaveBooking(phone, name, date, duration, 'online', originalAmt || amt, payDetails);
        // Show pending approval message
        pgShowPendingApproval(phone, name, date, duration, originalAmt || amt);
      };
      reader.readAsDataURL(imgFile);
    });
  }

  function pgShowPendingApproval(phone, name, date, duration, amt) {
    var existing = document.getElementById('pgPendingModal');
    if (existing) existing.remove();
    var modal = document.createElement('div');
    modal.id = 'pgPendingModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:380px;width:95%;text-align:center;">
        <div style="font-size:2.5rem;margin-bottom:10px;">⏳</div>
        <h3 style="color:#4b3fa0;margin-bottom:8px;">Payment Verification Pending</h3>
        <p style="color:#888;font-size:0.88em;margin-bottom:16px;">
          Aapki payment details admin ke paas bhej di gayi hain.<br>
          <strong style="color:#6c63ff;">Approval ke baad worker ka contact milega.</strong>
        </p>
        <div style="background:#fef3c7;border-radius:12px;padding:14px;margin-bottom:16px;">
          <div style="font-size:0.78em;color:#92400e;font-weight:600;margin-bottom:4px;">BOOKING SUMMARY</div>
          <div style="font-size:0.9em;color:#1F2937;font-weight:700;">${escapeHtml(name)} · ${date} · ${duration} din</div>
          <div style="font-size:0.85em;color:#d97706;font-weight:700;margin-top:4px;">₹${amt} — Verification Pending</div>
        </div>
        <div style="background:#f0fdf4;border-radius:10px;padding:10px;margin-bottom:14px;font-size:0.82em;color:#166534;">
          ✅ Payment details save ho gayi hain.<br>Admin jald hi verify karega.
        </div>
        <button onclick="document.getElementById('pgPendingModal').remove()" style="width:100%;padding:12px;background:linear-gradient(90deg,#6c63ff,#a78bfa);color:#fff;border:none;border-radius:10px;font-size:1em;font-weight:700;cursor:pointer;">
          OK, Samajh Gaya
        </button>
      </div>`;
    document.body.appendChild(modal);
  }

  function pgCollectPaymentDetails(phone, name, date, duration, amt) {
    var existing = document.getElementById('pgPayDetailsModal');
    if (existing) existing.remove();
    var modal = document.createElement('div');
    modal.id = 'pgPayDetailsModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:420px;width:95%;text-align:left;padding:0;overflow:hidden;border-radius:20px;">
        <div style="background:linear-gradient(90deg,#6c63ff,#a78bfa);padding:18px 24px;text-align:center;">
          <div style="font-size:1.8rem;margin-bottom:4px;">💳</div>
          <h3 style="color:#fff;margin-bottom:2px;">Payment Details Bharein</h3>
          <p style="color:rgba(255,255,255,0.8);font-size:0.82em;">Booking confirm karne ke liye payment details submit karein</p>
        </div>
        <div style="padding:20px 24px;">
          <label style="display:block;margin-bottom:12px;">
            <span style="font-size:0.78em;color:#888;font-weight:600;display:block;margin-bottom:4px;">📋 UTR / Reference Number *</span>
            <input type="text" id="pgUTR" placeholder="12 digit UTR number" maxlength="30"
              style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.95em;box-sizing:border-box;outline:none;">
          </label>
          <label style="display:block;margin-bottom:12px;">
            <span style="font-size:0.78em;color:#888;font-weight:600;display:block;margin-bottom:4px;">🔢 Transaction ID (optional)</span>
            <input type="text" id="pgTxnId" placeholder="Transaction ID"
              style="width:100%;padding:9px 12px;border-radius:8px;border:1.5px solid #d1c9f5;font-size:0.95em;box-sizing:border-box;outline:none;">
          </label>
          <label style="display:block;margin-bottom:16px;">
            <span style="font-size:0.78em;color:#888;font-weight:600;display:block;margin-bottom:4px;">📸 Payment Screenshot (optional)</span>
            <input type="file" id="pgPayImg" accept="image/*"
              style="width:100%;font-size:0.88em;padding:6px 0;">
          </label>
          <p id="pgPayDetailsMsg" style="font-size:0.82em;color:#e53e3e;margin-bottom:8px;"></p>
          <button id="pgSubmitPayDetails" style="width:100%;padding:12px;background:linear-gradient(90deg,#6c63ff,#a78bfa);color:#fff;border:none;border-radius:10px;font-size:1em;font-weight:700;cursor:pointer;margin-bottom:8px;">
            ✅ Submit & Booking Confirm Karo
          </button>
          <button onclick="pgSkipPayDetails('${escapeHtml(phone)}','${escapeHtml(name)}','${date}','${duration}',${amt})"
            style="width:100%;padding:9px;background:#f8f7ff;color:#6c63ff;border:1.5px solid #d1c9f5;border-radius:10px;font-size:0.88em;font-weight:600;cursor:pointer;">
            Skip & Confirm (bina details ke)
          </button>
        </div>
      </div>`;
    document.body.appendChild(modal);
    modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });

    document.getElementById('pgSubmitPayDetails').addEventListener('click', function() {
      var utr   = document.getElementById('pgUTR').value.trim();
      var txnId = document.getElementById('pgTxnId').value.trim();
      var imgFile = document.getElementById('pgPayImg').files[0];
      var msg = document.getElementById('pgPayDetailsMsg');

      if (!utr) { msg.textContent = 'UTR/Reference number zaroori hai.'; return; }

      if (imgFile) {
        var reader = new FileReader();
        reader.onload = function(e) {
          modal.remove();
          pgSaveBooking(phone, name, date, duration, 'online', amt, { utr: utr, txnId: txnId, payImg: e.target.result });
          pgShowContact(phone, name, date, duration, 'online', amt);
        };
        reader.readAsDataURL(imgFile);
      } else {
        modal.remove();
        pgSaveBooking(phone, name, date, duration, 'online', amt, { utr: utr, txnId: txnId, payImg: '' });
        pgShowContact(phone, name, date, duration, 'online', amt);
      }
    });
  }

  window.pgSkipPayDetails = function(phone, name, date, duration, amt) {
    var m = document.getElementById('pgPayDetailsModal');
    if (m) m.remove();
    pgSaveBooking(phone, name, date, duration, 'online', amt, {});
    pgShowContact(phone, name, date, duration, 'online', amt);
  };

  function pgShowContact(phone, name, date, duration, method, amt) {
    var existing = document.getElementById('pgContactModal');
    if (existing) existing.remove();
    var badge = method === 'online'
      ? '<span style="background:#ede9fe;color:#6c63ff;padding:3px 12px;border-radius:10px;font-size:0.8em;font-weight:700;">📱 Online Paid ₹' + amt + '</span>'
      : '<span style="background:#fef3c7;color:#d97706;padding:3px 12px;border-radius:10px;font-size:0.8em;font-weight:700;">💵 Cash on Hand</span>';
    var modal = document.createElement('div');
    modal.id = 'pgContactModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:380px;width:95%;text-align:center;">
        <button class="login-modal-close" id="pgContactClose">✕</button>
        <div style="font-size:2.2rem;margin-bottom:6px;">✅</div>
        <h3 style="margin-bottom:4px;">Booking Confirmed!</h3>
        <p style="color:#888;font-size:0.83em;margin-bottom:10px;">${escapeHtml(name||'')} · ${date} · ${duration} din</p>
        ${badge}
        <div style="background:#f0fdf4;border:2px solid #22c55e;border-radius:12px;padding:16px;margin:14px 0;">
          <p style="font-size:0.78em;color:#888;margin-bottom:4px;">Worker ka Phone Number</p>
          <p style="font-size:1.6rem;font-weight:700;color:#166534;letter-spacing:2px;">${escapeHtml(phone)}</p>
        </div>
        <a href="tel:${escapeHtml(phone)}" style="display:block;width:100%;padding:12px;background:linear-gradient(90deg,#22c55e,#16a34a);color:#fff;border-radius:10px;font-size:1em;font-weight:700;text-decoration:none;box-sizing:border-box;margin-bottom:8px;">
          📞 Abhi Call Karein
        </a>
        <p style="font-size:0.72em;color:#bbb;">Booking ID: #${String(Date.now()).slice(-6)}</p>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById('pgContactClose').addEventListener('click', function(){ modal.remove(); });
    modal.addEventListener('click', function(e){ if(e.target===modal) modal.remove(); });
  }

  // Donate Modal - Call button ke baad dikhao
  function showDonateModal(phone) {
    if (document.getElementById('donateModal')) document.getElementById('donateModal').remove();
    var modal = document.createElement('div');
    modal.id = 'donateModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box donate-modal-box">
        <button class="login-modal-close" id="donateModalClose">✕</button>
        <div class="login-modal-icon">💛</div>
        <h3>BharLab ko Support Karo!</h3>
        <p>Kya aap is free platform ko support karna chahenge? Aapka ek chhota sa donation bahut madad karta hai.</p>
        <div class="donate-modal-amounts">
          <button onclick="donateModalSelect(51,this)">₹51</button>
          <button onclick="donateModalSelect(101,this)">₹101</button>
          <button onclick="donateModalSelect(251,this)">₹251</button>
        </div>
        <div class="donate-modal-custom">
          <input type="number" id="donateModalInput" placeholder="Ya apni amount daalo..." min="1">
        </div>
        <div class="login-modal-actions" style="margin-top:14px">
          <button onclick="donateModalPay()" class="login-modal-btn primary" id="donateModalPayBtn">💳 Donate Now</button>
          <a href="tel:${phone}" class="login-modal-btn secondary" id="donateSkipBtn">Skip & Call</a>
        </div>
      </div>`;
    document.body.appendChild(modal);

    document.getElementById('donateModalClose').addEventListener('click', function() {
      modal.remove();
      window.location.href = 'tel:' + phone;
    });
    modal.addEventListener('click', function(e) {
      if (e.target === modal) { modal.remove(); window.location.href = 'tel:' + phone; }
    });
  }

  window.donateModalSelect = function(amt, btn) {
    document.getElementById('donateModalInput').value = amt;
    document.querySelectorAll('.donate-modal-amounts button').forEach(function(b) { b.classList.remove('selected'); });
    btn.classList.add('selected');
  };

  window.donateModalPay = function() {
    var amt = document.getElementById('donateModalInput').value || '51';
    if (isNaN(amt) || Number(amt) < 1) { alert('Valid amount daalo.'); return; }
    var upiUrl = 'upi://pay?pa=himanshusaini6002@barodampay&pn=BharLab&am=' + amt + '&cu=INR&tn=BharLab+Donation';
    
    // Mobile check
    var isMobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
    if (isMobile) {
      window.location.href = upiUrl;
    } else {
      // Desktop par intent links try karo
      var gpay = 'intent://pay?pa=himanshusaini6002@barodampay&pn=BharLab&am=' + amt + '&cu=INR&tn=BharLab+Donation#Intent;scheme=upi;package=com.google.android.apps.nbu.paisa.user;end';
      // Desktop pe QR modal dikhao
      showUpiQrModal(amt);
    }
  };

  window.showUpiQrModal = function(amt) {
    var existing = document.getElementById('upiQrModal');
    if (existing) existing.remove();
    var qrUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent('upi://pay?pa=himanshusaini6002@barodampay&pn=BharLab&am=' + amt + '&cu=INR&tn=BharLab+Donation');
    var m = document.createElement('div');
    m.id = 'upiQrModal';
    m.className = 'login-modal-overlay';
    m.innerHTML = `
      <div class="login-modal-box" style="text-align:center">
        <button class="login-modal-close" id="upiQrClose">✕</button>
        <div class="login-modal-icon">📱</div>
        <h3>UPI se Pay Karo</h3>
        <p>Phone se QR scan karo ya UPI ID use karo</p>
        <img src="${qrUrl}" style="width:180px;height:180px;border-radius:12px;margin:12px auto;display:block;border:1px solid #e2e8f0">
        <p style="font-size:13px;color:#64748b;margin-top:8px">Amount: <strong>₹${amt}</strong></p>
        <p style="font-size:14px;font-weight:700;color:#1e293b;margin-top:4px">himanshusaini6002@barodampay</p>
        <a href="upi://pay?pa=himanshusaini6002@barodampay&pn=BharLab&am=${amt}&cu=INR" class="login-modal-btn primary" style="display:block;margin-top:14px">Open UPI App</a>
      </div>`;
    document.body.appendChild(m);
    document.getElementById('upiQrClose').addEventListener('click', function() { m.remove(); });
    m.addEventListener('click', function(e) { if (e.target === m) m.remove(); });
  };

  // Worker Review Modal
  function showWorkerReviewModal(workerPhone, workerName) {
    var existing = document.getElementById('workerReviewModal');
    if (existing) existing.remove();

    var modal = document.createElement('div');
    modal.id = 'workerReviewModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box" style="max-width:420px;width:95%;">
        <button class="login-modal-close" id="wrModalClose">✕</button>
        <div class="login-modal-icon">⭐</div>
        <h3 style="margin-bottom:4px;">Worker ko Review Karein</h3>
        <p style="color:#888;font-size:0.88em;margin-bottom:16px;">${escapeHtml(workerName)}</p>

        <div style="display:flex;align-items:center;gap:8px;justify-content:center;margin-bottom:14px;">
          <span style="font-size:0.9em;color:#555;">Rating:</span>
          <div id="wrStarPicker" style="display:flex;gap:4px;font-size:1.8em;cursor:pointer;color:#d1d5db;">
            <span data-val="1">★</span><span data-val="2">★</span><span data-val="3">★</span><span data-val="4">★</span><span data-val="5">★</span>
          </div>
        </div>
        <input type="hidden" id="wrRating" value="0">

        <textarea id="wrText" placeholder="Is worker ke baare mein apna experience likhein... *" rows="3" maxlength="500"
          style="width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #d1c9f5;font-size:0.9em;resize:vertical;box-sizing:border-box;margin-bottom:12px;outline:none;"></textarea>

        <button id="wrSubmitBtn" style="width:100%;padding:11px;background:linear-gradient(90deg,#f59e0b,#fbbf24);color:#fff;border:none;border-radius:10px;font-size:1em;font-weight:700;cursor:pointer;">⭐ Review Submit Karein</button>
        <p id="wrMsg" style="margin-top:10px;font-size:0.85em;text-align:center;"></p>
      </div>`;
    document.body.appendChild(modal);

    // Star picker
    var stars = modal.querySelectorAll('#wrStarPicker span');
    var ratingInput = modal.querySelector('#wrRating');
    function highlightWrStars(val) {
      stars.forEach(function(s) {
        s.style.color = parseInt(s.dataset.val) <= val ? '#f59e0b' : '#d1d5db';
      });
    }
    stars.forEach(function(s) {
      s.addEventListener('mouseover', function() { highlightWrStars(parseInt(s.dataset.val)); });
      s.addEventListener('mouseout', function() { highlightWrStars(parseInt(ratingInput.value)); });
      s.addEventListener('click', function() {
        ratingInput.value = s.dataset.val;
        highlightWrStars(parseInt(s.dataset.val));
      });
    });

    // Submit
    modal.querySelector('#wrSubmitBtn').addEventListener('click', function() {
      var rating = parseInt(ratingInput.value);
      var text = modal.querySelector('#wrText').value.trim();
      var msg = modal.querySelector('#wrMsg');
      if (!rating) { msg.textContent = 'Kripya rating select karein.'; msg.style.color = '#e53e3e'; return; }
      if (text.length < 5) { msg.textContent = 'Review thoda lamba likhein.'; msg.style.color = '#e53e3e'; return; }

      var session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
      var reviewerName = session ? session.fullName : 'Anonymous';

      var reviews = JSON.parse(localStorage.getItem('bharlabWorkerReviews') || '[]');
      reviews.unshift({
        id: Date.now(),
        workerPhone: workerPhone,
        workerName: workerName,
        reviewerName: reviewerName,
        rating: rating,
        review_text: text,
        status: 'pending',
        created_at: new Date().toISOString()
      });
      localStorage.setItem('bharlabWorkerReviews', JSON.stringify(reviews));

      msg.textContent = 'Review submit ho gaya! Admin approval ke baad show hoga. Shukriya 🙏';
      msg.style.color = '#16a34a';
      modal.querySelector('#wrSubmitBtn').disabled = true;
      setTimeout(function() { modal.remove(); }, 2000);
    });

    modal.querySelector('#wrModalClose').addEventListener('click', function() { modal.remove(); });
    modal.addEventListener('click', function(e) { if (e.target === modal) modal.remove(); });
  }

  // Login modal
  function showLoginModal() {
    if (document.getElementById('loginModal')) return;
    const modal = document.createElement('div');
    modal.id = 'loginModal';
    modal.className = 'login-modal-overlay';
    modal.innerHTML = `
      <div class="login-modal-box">
        <button class="login-modal-close" id="loginModalClose">✕</button>
        <div class="login-modal-icon">🔒</div>
        <h3>Pehle Login Karein</h3>
        <p>Workers dekhne ke liye aapko BharLab account mein login karna hoga.</p>
        <div class="login-modal-actions">
          <a href="login.html" class="login-modal-btn primary">Login</a>
          <a href="signup.html" class="login-modal-btn secondary">Create Account</a>
        </div>
      </div>`;
    document.body.appendChild(modal);
    document.getElementById('loginModalClose').addEventListener('click', function () {
      modal.remove();
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) modal.remove();
    });
  }

  const bulkForm = document.querySelector('.bulk-form');
  if (bulkForm) {
    bulkForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const formData = new FormData(bulkForm);
      const type = formData.get('bulk_type');
      const count = formData.get('worker_count');
      const city = formData.get('bulk_city');
      const startDate = formData.get('start_date');
      const duration = formData.get('duration');
      const shift = formData.get('shift');
      const result = document.getElementById('bulkResult');
      result.textContent = `${type} ke liye ${city} mein ${count} workers ki bulk request ${startDate} se ${duration} (${shift}) ke liye ready hai. BharLab team verified workers shortlist karegi.`;
      result.hidden = false;
    });
  }

  const eventForm = document.querySelector('.event-form');
  if (eventForm) {
    eventForm.addEventListener('submit', function (event) {
      event.preventDefault();
      const formData = new FormData(eventForm);
      const eventType = formData.get('event_type');
      const staffType = formData.get('staff_type');
      const staffCount = formData.get('staff_count');
      const city = formData.get('event_city');
      const venue = formData.get('event_venue');
      const eventDate = formData.get('event_date');
      const eventTime = formData.get('event_time');
      const budget = formData.get('event_budget');
      const result = document.getElementById('eventResult');
      result.textContent = `${eventType} ke liye ${city} mein ${staffCount} ${staffType} staff ${eventDate} ${eventTime} ko ${venue} par required hai. Budget: ${budget}. BharLab team matching event staff shortlist karegi.`;
      result.hidden = false;
    });
  }

}());

  // Auto-fill saved address on page load
  (function autoFillSavedAddress() {
    var session = JSON.parse(localStorage.getItem('bharlabSession') || 'null');
    if (!session || !session.phone) return;

    var cityInput = document.getElementById('searchCity');
    var pincodeInput = document.getElementById('searchPincode');
    var landmarkInput = document.querySelector('input[name="landmark"]');
    var addressInput = document.getElementById('searchAddress');

    if (cityInput && session.savedCity && !cityInput.value) {
      cityInput.value = session.savedCity;
    }
    if (pincodeInput && session.savedPincode && !pincodeInput.value) {
      pincodeInput.value = session.savedPincode;
    }
    if (landmarkInput && session.savedLandmark && !landmarkInput.value) {
      landmarkInput.value = session.savedLandmark;
    }
    if (addressInput && session.savedAddress && !addressInput.value) {
      addressInput.value = session.savedAddress;
    }
  })();

  // ==========================================
  // REAL-TIME CHAT FEATURE
  // ==========================================
  window.openChat = function(bookingId, otherPartyPhone, otherPartyName, userRole) {
    var session = JSON.parse(localStorage.getItem('bharlabSession') || '{}');
    var myPhone = session.phone || '';
    if (!myPhone) return;

    var existing = document.getElementById('chatModal');
    if (existing) existing.remove();

    var modal = document.createElement('div');
    modal.id = 'chatModal';
    modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:10000;display:flex;align-items:center;justify-content:center;padding:12px;backdrop-filter:blur(3px);';

    modal.innerHTML = '<div style="background:#fff;width:100%;max-width:450px;height:85vh;border-radius:16px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 10px 40px rgba(0,0,0,0.2);">'
        + '<!-- Header -->'
        + '<div style="background:linear-gradient(135deg,#6c63ff,#4b3fa0);color:#fff;padding:14px 20px;display:flex;align-items:center;justify-content:space-between;">'
          + '<div style="display:flex;align-items:center;gap:12px;">'
            + '<div style="width:40px;height:40px;background:#fff;color:#6c63ff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:bold;font-size:1.2em;">'
              + String(otherPartyName || 'U').charAt(0).toUpperCase()
            + '</div>'
            + '<div>'
              + '<div style="font-weight:700;font-size:1.1em;">' + escapeHtml(otherPartyName || 'User') + '</div>'
              + '<div style="font-size:0.75em;opacity:0.8;">' + (userRole === 'employer' ? 'Worker' : 'Employer') + '</div>'
            + '</div>'
          + '</div>'
          + '<button onclick="document.getElementById(&quot;chatModal&quot;).remove()" style="background:rgba(255,255,255,0.2);border:none;color:#fff;width:32px;height:32px;border-radius:50%;cursor:pointer;font-weight:bold;">✕</button>'
        + '</div>'
        + '<!-- Messages Area -->'
        + '<div id="chatMessagesBox" style="flex:1;padding:16px;background:#f8f9fa;overflow-y:auto;display:flex;flex-direction:column;gap:12px;">'
        + '</div>'
        + '<!-- Input Area -->'
        + '<div style="padding:14px;background:#fff;border-top:1px solid #e5e7eb;display:flex;gap:10px;align-items:center;">'
          + '<input type="text" id="chatInput" placeholder="Type a message..." style="flex:1;padding:12px 16px;border-radius:24px;border:1.5px solid #d1c9f5;outline:none;font-size:0.95em;">'
          + '<button id="chatSendBtn" style="background:linear-gradient(135deg,#6c63ff,#4b3fa0);color:#fff;border:none;width:45px;height:45px;border-radius:50%;cursor:pointer;display:flex;align-items:center;justify-content:center;">'
            + '<span style="font-size:1.2em;">➤</span>'
          + '</button>'
        + '</div>'
      + '</div>';

    document.body.appendChild(modal);

    function escapeHtml(unsafe) {
      return (unsafe||'').toString().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
    }

    var msgBox = document.getElementById('chatMessagesBox');
    var input = document.getElementById('chatInput');
    var sendBtn = document.getElementById('chatSendBtn');

    function renderMessages() {
      var chats = JSON.parse(localStorage.getItem('bharlabChats') || '[]');
      var myChats = chats.filter(function(c) { return String(c.bookingId) === String(bookingId); });
      
      if (myChats.length === 0) {
        msgBox.innerHTML = '<div style="text-align:center;color:#aaa;font-size:0.85em;margin-top:20px;">No messages yet. Say hi! 👋</div>';
        return;
      }

      msgBox.innerHTML = myChats.map(function(c) {
        var isMe = c.senderPhone === myPhone;
        var time = new Date(c.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
        return '<div style="display:flex;flex-direction:column;align-items:' + (isMe ? 'flex-end' : 'flex-start') + ';">'
            + '<div style="max-width:80%;padding:10px 14px;border-radius:14px;font-size:0.95em;line-height:1.4;'
              + (isMe 
                ? 'background:linear-gradient(135deg,#6c63ff,#4b3fa0);color:#fff;border-bottom-right-radius:4px;' 
                : 'background:#fff;color:#1F2937;border:1.5px solid #e5e7eb;border-bottom-left-radius:4px;') + '">'
              + escapeHtml(c.text)
            + '</div>'
            + '<div style="font-size:0.65em;color:#888;margin-top:4px;margin-' + (isMe ? 'right' : 'left') + ':4px;">' + time + '</div>'
          + '</div>';
      }).join('');
      
      msgBox.scrollTop = msgBox.scrollHeight;
    }

    renderMessages();

    function sendMessage() {
      var text = input.value.trim();
      if (!text) return;
      
      var chats = JSON.parse(localStorage.getItem('bharlabChats') || '[]');
      chats.push({
        id: Date.now(),
        bookingId: bookingId,
        senderPhone: myPhone,
        senderType: userRole,
        text: text,
        timestamp: new Date().toISOString()
      });
      localStorage.setItem('bharlabChats', JSON.stringify(chats));
      
      input.value = '';
      renderMessages();
    }

    sendBtn.addEventListener('click', sendMessage);
    input.addEventListener('keypress', function(e) { if (e.key === 'Enter') sendMessage(); });

    // Store listener so we can remove it later if modal is closed (clean up)
    window._chatStorageListener = function(e) {
      if (e.key === 'bharlabChats' && document.getElementById('chatModal')) {
        renderMessages();
      }
    };
    window.addEventListener('storage', window._chatStorageListener);
  };

// ─── REPORT / BLOCK SYSTEM ────────────────────────────────────────────────────

window.showReportModal = function(reportedType, reportedPhone, reportedName) {
  var existing = document.getElementById('reportModal');
  if (existing) existing.remove();

  var session = JSON.parse(localStorage.getItem('bharlabSession') || 'null');
  var reporterName = session ? session.fullName : 'Anonymous';
  var reporterPhone = session ? session.phone : '';

  var reasons = [
    'Fraud / Dhoka diya',
    'Abusive / Galat behaviour',
    'Kaam nahi kiya / Nahi aaya',
    'Payment nahi ki',
    'Fake profile',
    'Harassment',
    'Other'
  ];

  var modal = document.createElement('div');
  modal.id = 'reportModal';
  modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.65);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px;';
  modal.innerHTML = `
    <div style="background:#fff;border-radius:20px;max-width:420px;width:100%;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,0.25);">
      <div style="background:linear-gradient(135deg,#dc2626,#ef4444);padding:20px 24px;text-align:center;">
        <div style="font-size:2rem;margin-bottom:4px;">🚩</div>
        <h3 style="color:#fff;margin:0 0 2px;">Report Karein</h3>
        <p style="color:rgba(255,255,255,0.85);font-size:0.82em;margin:0;">${escapeHtml(reportedName)} ko report kar rahe hain</p>
      </div>
      <div style="padding:20px 24px;">
        <div style="margin-bottom:14px;">
          <label style="display:block;font-size:0.78em;font-weight:700;color:#6b7280;margin-bottom:6px;text-transform:uppercase;">Reason Chunein *</label>
          <select id="reportReason" style="width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #e5e7eb;font-size:0.9em;outline:none;">
            <option value="">-- Reason select karein --</option>
            ${reasons.map(function(r){ return '<option value="' + r + '">' + r + '</option>'; }).join('')}
          </select>
        </div>
        <div style="margin-bottom:16px;">
          <label style="display:block;font-size:0.78em;font-weight:700;color:#6b7280;margin-bottom:6px;text-transform:uppercase;">Details (optional)</label>
          <textarea id="reportDetails" rows="3" placeholder="Kya hua? Thoda detail mein batao..." style="width:100%;padding:10px 12px;border-radius:10px;border:1.5px solid #e5e7eb;font-size:0.88em;resize:none;outline:none;box-sizing:border-box;"></textarea>
        </div>
        <p id="reportMsg" style="font-size:0.82em;color:#dc2626;margin-bottom:10px;display:none;"></p>
        <div style="display:flex;gap:10px;">
          <button onclick="document.getElementById('reportModal').remove()" style="flex:1;padding:11px;background:#f3f4f6;color:#555;border:none;border-radius:10px;font-size:0.9em;cursor:pointer;font-weight:600;">Raho Rehne Do</button>
          <button onclick="submitReport('${escapeHtml(reportedType)}','${escapeHtml(reportedPhone)}','${escapeHtml(reportedName)}')" style="flex:1;padding:11px;background:linear-gradient(90deg,#dc2626,#ef4444);color:#fff;border:none;border-radius:10px;font-size:0.9em;font-weight:700;cursor:pointer;">🚩 Report Bhejo</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(modal);
};

window.submitReport = function(reportedType, reportedPhone, reportedName) {
  var reason = document.getElementById('reportReason').value;
  var details = document.getElementById('reportDetails').value.trim();
  var msgEl = document.getElementById('reportMsg');

  if (!reason) {
    msgEl.textContent = 'Pehle reason chunein.';
    msgEl.style.display = 'block';
    return;
  }

  var session = JSON.parse(localStorage.getItem('bharlabSession') || 'null');
  var reports = JSON.parse(localStorage.getItem('bharlabReports') || '[]');

  reports.unshift({
    id: Date.now(),
    reportedType: reportedType,
    reportedPhone: reportedPhone,
    reportedName: reportedName,
    reporterName: session ? session.fullName : 'Anonymous',
    reporterPhone: session ? session.phone : '',
    reason: reason,
    details: details,
    status: 'pending',
    createdAt: new Date().toISOString()
  });
  localStorage.setItem('bharlabReports', JSON.stringify(reports));

  document.getElementById('reportModal').remove();

  // Simple thank you toast
  var toast = document.createElement('div');
  toast.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);background:#1F2937;color:#fff;padding:12px 22px;border-radius:12px;font-size:0.88em;font-weight:600;z-index:99999;box-shadow:0 4px 20px rgba(0,0,0,0.2);';
  toast.textContent = '✅ Report submit ho gaya. Admin review karega.';
  document.body.appendChild(toast);
  setTimeout(function(){ if(toast.parentNode) toast.remove(); }, 3500);
};
