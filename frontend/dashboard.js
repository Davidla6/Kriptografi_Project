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
});