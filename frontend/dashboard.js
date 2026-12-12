'use strict';

document.addEventListener('DOMContentLoaded', async () => {
    const welcomeText = document.getElementById('welcomeText');
    const userEmailBadge = document.getElementById('userEmail');
    const detailName = document.getElementById('detailName');
    const detailEmail = document.getElementById('detailEmail');
    const logoutBtn = document.getElementById('logoutBtn');
    const themeToggle = document.getElementById('themeToggle');

    // 1. Cek Sesi Aktif ke GET /api/session
    try {
        const response = await fetch('/api/session', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: {
                'Accept': 'application/json'
            }
        });

        const result = await response.json();

        // Jika tidak ada sesi aktif, kembalikan ke halaman login
        if (!response.ok || !result.success || !result.user) {
            window.location.href = '/';
            return;
        }

        const user = result.user;
        welcomeText.textContent = `Halo, ${user.name}!`;
        userEmailBadge.textContent = user.email || '-';
        detailName.textContent = user.name || '-';
        detailEmail.textContent = user.email || '-';

    } catch (error) {
        console.error('Gagal memeriksa sesi:', error);
        window.location.href = '/';
    }

    // 2. Fungsi Logout ke POST /api/logout
    logoutBtn.addEventListener('click', async () => {
        logoutBtn.disabled = true;
        try {
            const response = await fetch('/api/logout', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({})
            });

            const result = await response.json();

            if (response.ok && result.success) {
                window.location.href = '/';
            } else {
                alert(result.message || 'Gagal logout.');
                logoutBtn.disabled = false;
            }
        } catch (error) {
            console.error('Gagal logout:', error);
            logoutBtn.disabled = false;
        }
    });

    // 3. Toggle Dark / Light Mode
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-mode');
    }

    themeToggle.addEventListener('click', () => {
        document.body.classList.toggle('dark-mode');
        const isDark = document.body.classList.contains('dark-mode');
        localStorage.setItem('theme', isDark ? 'dark' : 'light');
    });

    // 4. Navigasi Menu Sidebar
    const menuItems = document.querySelectorAll('.menu-item[data-view]');
    const viewSections = document.querySelectorAll('.view-section');

    function switchView(viewName) {
        menuItems.forEach((item) => {
            item.classList.toggle('active', item.dataset.view === viewName);
        });

        viewSections.forEach((section) => {
            section.classList.toggle('hidden', section.id !== `view-${viewName}`);
        });

        stopLogPolling();

        if (viewName === 'security') {
            loadHashInfo();
        } else if (viewName === 'activity') {
            loadActivityLogs();
            startLogPolling();
        }
    }

    menuItems.forEach((item) => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchView(item.dataset.view);
        });
    });

    // 5. Helper Feedback & API Request
    function showFeedback(element, message, isSuccess) {
        element.textContent = message;
        element.classList.remove('hidden', 'success', 'error');
        element.classList.add(isSuccess ? 'success' : 'error');
    }

    async function postJson(url, payload) {
        const response = await fetch(url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: {
                'Accept': 'application/json',
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });
        const result = await response.json();
        return { response, result };
    }

    // 6. Muat Metadata Hash Akun (GET /api/hash-info)
    async function loadHashInfo() {
        const hashAlgo = document.getElementById('hashAlgo');
        const hashParams = document.getElementById('hashParams');
        const hashLengths = document.getElementById('hashLengths');
        const hashHeader = document.getElementById('hashHeader');
        const hashSaltPreview = document.getElementById('hashSaltPreview');
        const hashMasked = document.getElementById('hashMasked');
        const hashUpdatedAt = document.getElementById('hashUpdatedAt');

        try {
            const response = await fetch('/api/hash-info', {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: { 'Accept': 'application/json' }
            });
            const result = await response.json();

            if (!response.ok || !result.success || !result.hash_info) {
                return;
            }

            const info = result.hash_info;
            hashAlgo.textContent = info.algorithm || '-';
            hashParams.textContent = info.params && info.params.n
                ? `N=${info.params.n}, r=${info.params.r}, p=${info.params.p}`
                : '-';
            hashLengths.textContent = `${info.salt_length} / ${info.digest_length} char`;
            hashHeader.textContent = info.method_header || '-';
            hashSaltPreview.textContent = info.salt_preview || '-';
            hashMasked.textContent = info.masked_hash || '-';
            hashUpdatedAt.textContent = info.updated_at
                ? new Date(info.updated_at).toLocaleString('id-ID')
                : '-';
        } catch (error) {
            console.error('Gagal memuat metadata hash:', error);
        }
    }

    // 7. Uji Verifikasi Password (POST /api/verify-password)
    const verifyForm = document.getElementById('verifyPasswordForm');
    const verifyInput = document.getElementById('verifyInput');
    const toggleVerifyPassword = document.getElementById('toggleVerifyPassword');
    const verifyResult = document.getElementById('verifyResult');

    toggleVerifyPassword.addEventListener('click', () => {
        const isHidden = verifyInput.type === 'password';
        verifyInput.type = isHidden ? 'text' : 'password';
        toggleVerifyPassword.setAttribute('aria-pressed', String(isHidden));
        toggleVerifyPassword.setAttribute(
            'aria-label',
            isHidden ? 'Sembunyikan password' : 'Tampilkan password'
        );
        toggleVerifyPassword.title = isHidden ? 'Sembunyikan password' : 'Lihat password';
        toggleVerifyPassword.innerHTML = isHidden
            ? '<svg class="eye-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"></path><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>'
            : '<svg class="eye-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    });

    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const password = document.getElementById('verifyInput').value;
        try {
            const { response, result } = await postJson('/api/verify-password', { password });
            if (!response.ok || !result.success) {
                showFeedback(verifyResult, result.message || 'Gagal memverifikasi.', false);
                return;
            }
            const msg = `${result.message} (Waktu komputasi: ${result.elapsed_ms} ms)`;
            showFeedback(verifyResult, msg, Boolean(result.valid));
        } catch (error) {
            showFeedback(verifyResult, 'Terjadi kesalahan jaringan.', false);
        }
    });

    // 8. Simulasi Hash Scrypt vs SHA-256 (POST /api/hash-demo)
    const hashDemoForm = document.getElementById('hashDemoForm');
    const demoResult = document.getElementById('demoResult');

    hashDemoForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const sample = document.getElementById('demoInput').value;
        try {
            const { response, result } = await postJson('/api/hash-demo', { sample });
            if (!response.ok || !result.success) {
                return;
            }
            document.getElementById('demoScryptHash').textContent = result.scrypt_hash;
            document.getElementById('demoScryptTime').textContent = `${result.scrypt_ms} ms`;
            document.getElementById('demoShaHash').textContent = result.sha256_hash;
            document.getElementById('demoShaTime').textContent = `${result.sha256_ms} ms`;
            demoResult.classList.remove('hidden');
        } catch (error) {
            console.error('Gagal membuat simulasi hash:', error);
        }
    });

    // 9. Ganti Password & Re-Hash (POST /api/change-password)
    const changePasswordForm = document.getElementById('changePasswordForm');
    const changePassResult = document.getElementById('changePassResult');

    changePasswordForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const current_password = document.getElementById('currentPassword').value;
        const new_password = document.getElementById('newPassword').value;
        const confirm_password = document.getElementById('confirmNewPassword').value;

        try {
            const { response, result } = await postJson('/api/change-password', {
                current_password,
                new_password,
                confirm_password
            });
            showFeedback(
                changePassResult,
                result.message || 'Gagal memperbarui password.',
                Boolean(response.ok && result.success)
            );
            if (response.ok && result.success) {
                changePasswordForm.reset();
                loadHashInfo();
            }
        } catch (error) {
            showFeedback(changePassResult, 'Terjadi kesalahan jaringan.', false);
        }
    });

    // 10. Log Aktivitas & Monitoring Serangan (GET /api/activity-logs)
    const logFilterSelect = document.getElementById('logFilterSelect');
    const logAutoRefresh = document.getElementById('logAutoRefresh');
    const refreshLogsBtn = document.getElementById('refreshLogsBtn');
    const activityLogBody = document.getElementById('activityLogBody');
    const logTotalCount = document.getElementById('logTotalCount');
    const logWarningCount = document.getElementById('logWarningCount');
    const logAlertCount = document.getElementById('logAlertCount');
    let logPollTimer = null;

    function createCell(text, className) {
        const td = document.createElement('td');
        if (className) td.className = className;
        td.textContent = text;
        return td;
    }

    async function loadActivityLogs() {
        const filter = logFilterSelect.value || 'all';
        try {
            const response = await fetch(`/api/activity-logs?filter=${encodeURIComponent(filter)}&limit=50`, {
                method: 'GET',
                credentials: 'same-origin',
                cache: 'no-store',
                headers: { 'Accept': 'application/json' }
            });
            const result = await response.json();

            if (!response.ok || !result.success) {
                return;
            }

            const stats = result.stats || {};
            logTotalCount.textContent = stats.total ?? 0;
            logWarningCount.textContent = stats.warnings ?? 0;
            logAlertCount.textContent = stats.alerts ?? 0;

            activityLogBody.innerHTML = '';
            const logs = result.logs || [];

            if (logs.length === 0) {
                const tr = document.createElement('tr');
                const td = document.createElement('td');
                td.colSpan = 6;
                td.className = 'empty-log';
                td.textContent = 'Belum ada log aktivitas untuk filter ini.';
                tr.appendChild(td);
                activityLogBody.appendChild(tr);
                return;
            }

            logs.forEach((item) => {
                const tr = document.createElement('tr');

                const timeText = item.created_at
                    ? new Date(item.created_at).toLocaleString('id-ID')
                    : '-';
                tr.appendChild(createCell(timeText));

                const sevTd = document.createElement('td');
                const badge = document.createElement('span');
                const sev = (item.severity || 'INFO').toLowerCase();
                badge.className = `severity-badge severity-${sev}`;
                badge.textContent = item.severity || 'INFO';
                sevTd.appendChild(badge);
                tr.appendChild(sevTd);

                tr.appendChild(createCell(item.event_type || '-', 'mono'));
                tr.appendChild(createCell(item.actor_email || '-'));
                tr.appendChild(createCell(item.ip_address || '-', 'mono'));
                tr.appendChild(createCell(item.details || '-'));

                activityLogBody.appendChild(tr);
            });
        } catch (error) {
            console.error('Gagal memuat log aktivitas:', error);
        }
    }

    function startLogPolling() {
        stopLogPolling();
        if (logAutoRefresh.checked) {
            logPollTimer = setInterval(loadActivityLogs, 5000);
        }
    }

    function stopLogPolling() {
        if (logPollTimer) {
            clearInterval(logPollTimer);
            logPollTimer = null;
        }
    }

    logFilterSelect.addEventListener('change', loadActivityLogs);
    refreshLogsBtn.addEventListener('click', loadActivityLogs);
    logAutoRefresh.addEventListener('change', () => {
        if (logAutoRefresh.checked) {
            loadActivityLogs();
            startLogPolling();
        } else {
            stopLogPolling();
        }
    });
});