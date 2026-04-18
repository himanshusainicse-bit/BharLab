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
    localStorage.setItem(sessionKey, JSON.stringify(user));
  }

  function goToDashboard(user) {
    const params = new URLSearchParams({
      name: user.fullName,
      type: user.userType
    });
    window.location.assign(`index.html?${params.toString()}`);
  }

  function goToWorkerHome() {
    window.location.assign('worker-home.html');
  }

  function showError(id, message) {
    const errorBox = document.getElementById(id);
    if (!errorBox) return;
    errorBox.textContent = message;
    errorBox.hidden = false;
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

  function getMatchingRegisteredWorkers(workerType) {
    const normalizedRequestedType = normalizeWorkerType(workerType);
    return getUsers().filter(function (user) {
      return user.userType === 'worker' && normalizeWorkerType(user.workerCategory) === normalizedRequestedType;
    });
  }

  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    const params = new URLSearchParams(window.location.search);
    const presetUserType = params.get('user_type');
    const isWorkerRegisterPage = window.location.pathname.toLowerCase().endsWith('worker-register.html');
    const signupKicker = document.getElementById('signupKicker');
    const signupTitle = document.getElementById('signupTitle');
    const signupDescription = document.getElementById('signupDescription');
    const signupSubmit = document.getElementById('signupSubmit');
    const signupProfileImage = document.getElementById('signupProfileImage');
    const signupDocumentImage = document.getElementById('signupDocumentImage');
    const signupPassword = document.getElementById('signupPassword');

    if (presetUserType === 'worker' || isWorkerRegisterPage) {
      if (signupKicker) signupKicker.textContent = 'Worker Register';
      if (signupTitle) signupTitle.textContent = 'Worker register form';
      if (signupDescription) signupDescription.textContent = 'Yahaan se kaam dhoondhne wale worker ka account turant register karein.';
      if (signupSubmit) signupSubmit.textContent = isWorkerRegisterPage ? 'Register Worker' : 'Worker Register';
    }

    signupForm.addEventListener('submit', function (event) {
      event.preventDefault();

      const formData = new FormData(signupForm);
      const fullName = String(formData.get('full_name') || '').trim();
      const email = String(formData.get('email') || '').trim().toLowerCase();
      const phone = String(formData.get('phone') || '').trim();
      const aadhaarNumber = String(formData.get('aadhaar_number') || '').trim();
      const workerCategory = String(formData.get('worker_category') || '').trim();
      const password = String(formData.get('password') || '');
      const userType = 'worker';
      const profileImageFile = signupProfileImage && signupProfileImage.files ? signupProfileImage.files[0] : null;
      const documentImageFile = signupDocumentImage && signupDocumentImage.files ? signupDocumentImage.files[0] : null;

      if (!fullName || !email || !phone || !aadhaarNumber || !workerCategory || !password) {
        showError('signupError', 'Please fill all fields.');
        return;
      }

      if (!/^\d{12}$/.test(aadhaarNumber)) {
        showError('signupError', 'Aadhar card number 12 digits ka hona chahiye.');
        return;
      }

      if (!profileImageFile) {
        showError('signupError', 'Worker image upload karna zaroori hai.');
        return;
      }

      if (!documentImageFile) {
        showError('signupError', 'Document image upload karna zaroori hai.');
        return;
      }

      if (password.length < 6) {
        showError('signupError', 'Password kam se kam 6 characters ka hona chahiye.');
        return;
      }

      const users = getUsers();
      if (users.some(function (user) { return user.email === email; })) {
        showError('signupError', 'This email is already registered. Please login.');
        return;
      }

      const user = {
        fullName,
        email,
        phone,
        aadhaarNumber,
        workerCategory,
        profileImageName: profileImageFile.name,
        documentImageName: documentImageFile.name,
        jobs: [
          {
            title: `${workerCategory} Job - Jaipur Site`,
            location: 'Jaipur',
            pay: 'Rs 1,200/day',
            status: 'New'
          },
          {
            title: `${workerCategory} Job - Gurgaon Project`,
            location: 'Gurgaon',
            pay: 'Rs 1,450/day',
            status: 'Applied'
          }
        ],
        walletDeposit: 2500,
        walletBalance: 2500,
        lastWithdrawal: '',
        userType,
        password
      };
      users.push(user);
      saveUsers(users);
      setSession(user);
      if (isWorkerRegisterPage) {
        goToWorkerHome();
      } else {
        goToDashboard(user);
      }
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

  const workerHomeName = document.getElementById('workerHomeName');
  if (workerHomeName) {
    const session = JSON.parse(localStorage.getItem(sessionKey) || 'null');
    if (!session || session.userType !== 'worker') {
      window.location.href = 'worker-register.html';
      return;
    }

    const workerTypeText = session.workerCategory || 'Worker';
    const jobs = Array.isArray(session.jobs) ? session.jobs : [];
    const walletDeposit = Number(session.walletDeposit || 0);
    const walletBalance = Number(session.walletBalance || 0);
    const lastWithdrawal = session.lastWithdrawal || 'Not yet';

    workerHomeName.textContent = session.fullName || 'Worker';
    document.getElementById('workerHomeType').textContent = workerTypeText;
    document.getElementById('workerHomeDeposit').textContent = `Rs ${walletDeposit}`;
    document.getElementById('workerHomeProfileName').textContent = session.fullName || 'Worker';
    document.getElementById('workerHomeProfileRole').textContent = workerTypeText;
    document.getElementById('workerHomePhone').textContent = session.phone || '-';
    document.getElementById('workerHomeEmail').textContent = session.email || '-';
    document.getElementById('workerHomeAadhaar').textContent = session.aadhaarNumber || '-';
    document.getElementById('workerHomeJobsCount').textContent = String(jobs.length);
    document.getElementById('workerHomeWalletTotal').textContent = `Rs ${walletDeposit}`;
    document.getElementById('workerHomeWalletAvailable').textContent = `Rs ${walletBalance}`;
    document.getElementById('workerHomeLastWithdrawal').textContent = lastWithdrawal;
    document.getElementById('workerHomeInitial').textContent = (session.fullName || 'W').charAt(0).toUpperCase();

    const jobsList = document.getElementById('workerHomeJobsList');
    jobsList.innerHTML = '';
    if (jobs.length === 0) {
      const emptyState = document.createElement('p');
      emptyState.className = 'worker-panel-copy';
      emptyState.textContent = 'Abhi tak koi job assign nahi hui hai.';
      jobsList.append(emptyState);
    } else {
      jobs.forEach(function (job) {
        const jobCard = document.createElement('div');
        jobCard.className = 'worker-job-card';
        jobCard.innerHTML = `<strong>${job.title}</strong><span>${job.location}</span><p>${job.pay}</p><em>${job.status}</em>`;
        jobsList.append(jobCard);
      });
    }

    const withdrawButtons = [document.getElementById('withdrawButton'), document.getElementById('withdrawActionButton')];
    const withdrawMessage = document.getElementById('withdrawMessage');

    withdrawButtons.forEach(function (button) {
      if (!button) return;
      button.addEventListener('click', function () {
        const latestSession = JSON.parse(localStorage.getItem(sessionKey) || 'null');
        const availableBalance = Number(latestSession && latestSession.walletBalance ? latestSession.walletBalance : 0);

        if (availableBalance <= 0) {
          if (withdrawMessage) {
            withdrawMessage.hidden = false;
            withdrawMessage.textContent = 'Abhi withdrawal ke liye balance available nahi hai.';
          }
          return;
        }

        const updatedSession = Object.assign({}, latestSession, {
          walletBalance: 0,
          lastWithdrawal: `Rs ${availableBalance} requested`
        });
        localStorage.setItem(sessionKey, JSON.stringify(updatedSession));

        const users = getUsers().map(function (savedUser) {
          return savedUser.email === updatedSession.email ? Object.assign({}, savedUser, updatedSession) : savedUser;
        });
        saveUsers(users);

        document.getElementById('workerHomeWalletAvailable').textContent = 'Rs 0';
        document.getElementById('workerHomeLastWithdrawal').textContent = `Rs ${availableBalance} requested`;
        if (withdrawMessage) {
          withdrawMessage.hidden = false;
          withdrawMessage.textContent = `Withdrawal request bhej di gayi hai: Rs ${availableBalance}.`;
        }
      });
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
      hireWorker.textContent = 'Hire Worker';

      const bulkHiring = document.createElement('a');
      bulkHiring.href = '#bulk-hiring';
      bulkHiring.textContent = 'Bulk Hiring';

      const eventStaff = document.createElement('a');
      eventStaff.href = '#event-staffing';
      eventStaff.textContent = 'Event Staff';

      const logoutItem = document.createElement('a');
      logoutItem.href = '#';
      logoutItem.className = 'account-logout';
      logoutItem.textContent = 'Logout';
      logoutItem.addEventListener('click', function (event) {
        event.preventDefault();
        localStorage.removeItem(sessionKey);
        window.location.href = 'index.html';
      });

      accountMenu.append(hireWorker, bulkHiring, eventStaff, logoutItem);
      accountDropdown.append(welcome, accountMenu);

      authButtons.append(accountDropdown);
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
      const resultsBox = document.getElementById('workerResults');
      result.textContent = `Matching ho rahi hai aapki details ke hisaab se: ${workerType}, ${city} (${pincode}), ${workDate} ${workTime}.`;
      result.hidden = false;
      resultsBox.hidden = true;
      resultsBox.innerHTML = '';

      const registeredMatches = getMatchingRegisteredWorkers(workerType);
      const registeredCards = registeredMatches.map(function (worker, index) {
        return {
          name: worker.fullName,
          details: `${titleCase(worker.workerCategory)} | Registered worker | ${worker.phone || 'Phone on request'}`,
          badge: index === 0 ? 'Verified Registered Worker' : 'Registered Match'
        };
      });

      const fallbackCards = [
        {
          name: `${workerType} Rajesh`,
          details: `${city} · 1.8 km away · 4.8 rating`,
          badge: 'Verified & Available'
        },
        {
          name: `${workerType} Imran`,
          details: `${city} · Same day support · Budget fit: ${budget}`,
          badge: urgency === 'Today' ? 'Urgent Match' : 'Top Match'
        },
        {
          name: `${workerType} Suresh Team`,
          details: `Requirement: ${workDetails.slice(0, 48)}${workDetails.length > 48 ? '...' : ''}`,
          badge: `${urgency} Hiring`
        }
      ];

      const cards = registeredCards.length > 0
        ? registeredCards.concat(fallbackCards).slice(0, 6)
        : fallbackCards;

      window.setTimeout(function () {
        result.textContent = registeredMatches.length > 0
          ? `${cards.length} matching workers mil gaye hain, jisme ${registeredMatches.length} registered worker bhi include hai.`
          : `${cards.length} matching verified workers mil gaye hain. Aapke requirement ke hisaab se shortlist ready hai.`;
        resultsBox.innerHTML = cards.map(function (card) {
          return `
            <div class="worker-result-card">
              <div class="worker-result-avatar">${escapeHtml(card.name.charAt(0))}</div>
              <div class="worker-result-info">
                <strong>${escapeHtml(card.name)}</strong>
                <span>${escapeHtml(card.details)}</span>
                <div class="worker-result-actions">
                  <button type="button" class="worker-call">Call</button>
                  <button type="button" class="worker-chat">Chat</button>
                  <button type="button" class="worker-hire">Hire</button>
                </div>
              </div>
              <div class="worker-result-badge">${escapeHtml(card.badge)}</div>
            </div>
          `;
        }).join('');
        resultsBox.hidden = false;
      }, 900);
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

  const howItWorksSection = document.querySelector('.cta-section');
  const aboutSection = document.querySelector('.about');
  if (howItWorksSection && aboutSection) {
    howItWorksSection.after(aboutSection);
  }

}());
