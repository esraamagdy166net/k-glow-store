const form = document.getElementById('contactForm');
const nameEl = document.getElementById('cName');
const mailEl = document.getElementById('cMail');
const msgEl = document.getElementById('cMsg');
const count = document.getElementById('cCount');

msgEl.addEventListener('input', function () {
    count.textContent = msgEl.value.length;
});

function setError(input, errId, message) {
    document.getElementById(errId).textContent = message;
    input.classList.toggle('invalid', message !== '');
}

form.addEventListener('submit', function (e) {
    e.preventDefault();

    const name = nameEl.value.trim();
    const mail = mailEl.value.trim();
    const msg = msgEl.value.trim();
    let ok = true;

    if (name.length < 2) {
        setError(nameEl, 'errName', 'Please enter your name.');
        ok = false;
    } else {
        setError(nameEl, 'errName', '');
    }

    const mailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!mailPattern.test(mail)) {
        setError(mailEl, 'errMail', 'Please enter a valid email.');
        ok = false;
    } else {
        setError(mailEl, 'errMail', '');
    }

    if (msg.length < 10) {
        setError(msgEl, 'errMsg', 'Your message must be at least 10 characters.');
        ok = false;
    } else {
        setError(msgEl, 'errMsg', '');
    }

    if (!ok) return;

    form.reset();
    count.textContent = '0';
    toast(t('sent'));
});
