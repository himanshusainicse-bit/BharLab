(function () {
  const usersKey = 'bharlabUsers';
  const sessionKey = 'bharlabSession';

  function getUsers() {
    return JSON.parse(localStorage.getItem(usersKey) || '[]');
  }

  function saveUsers(users) {
    localStorage.setItem(usersKey, JSON.stringify(users));
  }

  function setSession(user) {
    localStorage.setItem(sessionKey, JSON.stringify({
      fullName: user.fullName,
      email: user.email,
      userType: user.userType
    }));
  }

  function goToDashboard(user) {
    const params = new URLSearchParams({
      name: user.fullName,
      type: user.userType
    });
    window.location.assign(`index.html?${params.toString()}`);
  }

  function showError(id, message) {
    const errorBox = document.getElementById(id);
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(signupForm);
      const fullName = String(formData.get('full_name') || '').trim();
      const email = String(formData.get('email') || '').trim().toLowerCase();
      const phone = String(formData.get('phone') || '').trim();
      const userType = String(formData.get('user_type') || '').trim();
      const password = String(formData.get('password') || '');
      const confirmPassword = String(formData.get('confirm_password') || '');

      if (!fullName || !email || !phone || !userType || !password || !confirmPassword) {
        showError('signupError', 'Please fill all fields.');
        return;
      }

      if (password.length < 6) {
        showError('signupError', 'Password must be at least 6 characters.');
        return;
      }

      if (password !== confirmPassword) {
        showError('signupError', 'Passwords do not match.');
        return;
      }

      const users = getUsers();
      if (users.some(function (user) { return user.email === email; })) {
        showError('signupError', 'This email is already registered. Please login.');
        return;
      }

      const user = { fullName, email, phone, userType, password };
      users.push(user);
      saveUsers(users);
      setSession(user);
      goToDashboard(user);
    });
  }

  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(loginForm);
      const email = String(formData.get('email') || '').trim().toLowerCase();
      const password = String(formData.get('password') || '');
      const user = getUsers().find(function (savedUser) {
        return savedUser.email === email && savedUser.password === password;
      });

      if (!user) {
        showError('loginError', 'Invalid email or password. Pehle sign up karein.');
        return;
      }

      setSession(user);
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
      authButtons.innerHTML = '';

      const welcome = document.createElement('span');
      welcome.className = 'nav-welcome';
      welcome.textContent = `Welcome, ${activeUser.fullName}`;

      const dashboard = document.createElement('a');
      dashboard.className = 'login';
      dashboard.href = `dashboard.html?name=${encodeURIComponent(activeUser.fullName)}&type=${encodeURIComponent(activeUser.userType || 'member')}`;
      dashboard.textContent = 'Dashboard';

      const logout = document.createElement('a');
      logout.className = 'signup';
      logout.href = '#';
      logout.textContent = 'Logout';
      logout.addEventListener('click', function (event) {
        event.preventDefault();
        localStorage.removeItem(sessionKey);
        window.location.href = 'index.html';
      });

      authButtons.append(welcome, dashboard, logout);
    }
  }

  const searchPanel = document.querySelector('.worker-search');
  if (searchPanel) {
    searchPanel.addEventListener('submit', function (event) {
      event.preventDefault();
      const formData = new FormData(searchPanel);
      const workerType = String(formData.get('worker_type') || '').trim();
      const workDetails = String(formData.get('work_details') || '').trim();
      const city = formData.get('city');
      const pincode = formData.get('pincode');
      const workDate = formData.get('work_date');
      const workTime = formData.get('work_time');
      const budget = formData.get('budget');
      const urgency = formData.get('urgency');
      const result = document.getElementById('searchResult');
      result.textContent = `${workerType} ke verified workers ${city} (${pincode}) mein ${workDate} ${workTime} ke liye search ho rahe hain. Requirement: ${workDetails}. Budget: ${budget}. Type: ${urgency}.`;
      result.hidden = false;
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

  const howItWorksSection = document.querySelector('.cta-section');
  const aboutSection = document.querySelector('.about');
  if (howItWorksSection && aboutSection) {
    howItWorksSection.after(aboutSection);
  }

  const launchSection = document.querySelector('.launch');
  if (launchSection) {
    document.body.append(launchSection);
  }
}());
