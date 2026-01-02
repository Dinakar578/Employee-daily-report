// public/js/app.js
(async function(){
  // helper to post JSON
  async function postJSON(url, data) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type':'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  }

  // registration form
  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const res = await postJSON('/api/register', { name, email, password });
      const m = document.getElementById('message');
      if (res.success) {
        m.style.color = 'green';
        m.innerText = 'Registered! You can login now.';
        setTimeout(()=> location.href = '/login.html', 1200);
      } else {
        m.style.color = 'red';
        m.innerText = res.error || 'Error';
      }
    });
  }

  // login form (employee)
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const res = await postJSON('/api/login', { email, password });
      const m = document.getElementById('message');
      if (res.success && res.role === 'employee') {
        window.location = '/dashboard.html';
      } else if (res.success && res.role === 'admin') {
        window.location = '/admin-dashboard.html';
      } else {
        m.style.color = 'red';
        m.innerText = res.error || 'Invalid credentials';
      }
    });
  }

  // admin login
  const adminLoginForm = document.getElementById('adminLoginForm');
  if (adminLoginForm) {
    adminLoginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const res = await postJSON('/api/admin/login', { email, password });
      const m = document.getElementById('message');
      if (res.success) {
        window.location = '/admin-dashboard.html';
      } else {
        m.style.color = 'red';
        m.innerText = res.error || 'Invalid admin credentials';
      }
    });
  }

  // session check (set welcome text)
  async function setSessionWelcome() {
    try {
      const r = await fetch('/api/session');
      const j = await r.json();
      if (j.loggedIn && j.name) {
        const w = document.getElementById('welcome');
        if (w) w.innerText = `Welcome, ${j.name}`;
      }
    } catch(e) { /* ignore */ }
  }
  setSessionWelcome();

  // Dashboard: submit report
  const reportForm = document.getElementById('reportForm');
  if (reportForm) {
    reportForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = document.getElementById('rdate').value;
      const workSummary = document.getElementById('workSummary').value.trim();
      const res = await postJSON('/api/reports', { date, workSummary });
      if (res.success) {
        const msg = document.getElementById('reportMessage');
        msg.style.color = "green";
        msg.innerText = "✅ Report submitted successfully!";
        loadMyReports();
        reportForm.reset();
      } else {
        const msg = document.getElementById('reportMessage');
        msg.style.color = "red";
        msg.innerText = res.error || "❌ Error submitting report";
      }
    });

    // ✅ FIXED: Correctly handle backend response (array of reports)
    async function loadMyReports() {
      try {
        const r = await fetch('/api/reports/mine', { credentials: 'include' });
        const j = await r.json();
        const container = document.getElementById('reportsList');
        if (!container) return;
        container.innerHTML = '';

        if (!Array.isArray(j)) {
          container.innerText = 'Could not load';
          return;
        }

        if (j.length === 0) {
          container.innerText = 'No reports yet';
          return;
        }

        j.forEach(rep => {
          const d = document.createElement('div');
          d.className = 'report';
          d.innerHTML = `<strong>${(new Date(rep.date)).toLocaleDateString()}</strong>
                         <p>${rep.workSummary}</p>`;
          container.appendChild(d);
        });
      } catch (e) {
        document.getElementById('reportsList').innerText = 'Error loading reports';
      }
    }

    loadMyReports();
  }

  // Admin dashboard: show all reports
  const allReportsDiv = document.getElementById('allReports');
  if (allReportsDiv) {
    async function loadAllReports() {
      const r = await fetch('/api/admin/reports');
      const j = await r.json();
      allReportsDiv.innerHTML = '';
      if (!j.success) {
        allReportsDiv.innerText = j.error || 'Could not load';
        return;
      }
      if (j.reports.length === 0) {
        allReportsDiv.innerText = 'No reports yet';
        return;
      }
      j.reports.forEach(rep => {
        const d = document.createElement('div');
        d.className = 'report';
        const empName = rep.employee? rep.employee.name : rep.employeeName || 'Unknown';
        const empEmail = rep.employee? rep.employee.email : '';
        d.innerHTML = `<strong>${empName} (${empEmail}) — ${(new Date(rep.date)).toLocaleDateString()}</strong>
                       <p>${rep.workSummary}</p>
                       <p style="font-size:12px;color:#666">Submitted: ${(new Date(rep.createdAt)).toLocaleString()}</p>`;
        allReportsDiv.appendChild(d);
      });
    }
    loadAllReports();

    // download CSV
    const downloadBtn = document.getElementById('downloadCsv');
    if (downloadBtn) {
      downloadBtn.addEventListener('click', () => {
        window.location = '/api/admin/reports.csv';
      });
    }
  }

  // logout button (for any dashboard that has logoutBtn)
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await postJSON('/api/logout', {});
      window.location = '/login.html';
    });
  }

})();
