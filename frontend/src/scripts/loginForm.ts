const loginForm = document.querySelector('form');
const apiUrl = import.meta.env.PUBLIC_API_URL;

loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(loginForm);
    const data = Object.fromEntries(formData);
    console.log(data);

    const response = await fetch(`${apiUrl}/auth/login`, {
        method: 'POST',
        body: JSON.stringify(data),
    });

    if (response.ok) {
        const data = await response.json();
        console.log(data);
    } else {
        console.error('Error:', response.statusText);
    }
});

