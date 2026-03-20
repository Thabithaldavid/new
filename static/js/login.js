function togglePassword() {
  const pwd = document.getElementById("pwd");
  const btn = event.target;
  
  if (pwd.type === "password") {
    pwd.type = "text";
    btn.textContent = "👁‍🗨";
  } else {
    pwd.type = "password";
    btn.textContent = "👁";
  }
}

function login() {
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("pwd").value.trim();

  if (!username || !password) {
    alert("⚠️ Please enter both username and password");
    return;
  }

  // Get role from URL path
  const role = location.pathname.split('/')[2];

  // Send login request to backend
  fetch('/api/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    // ensure cookies / session are handled reliably
    credentials: 'include',
    body: JSON.stringify({
      username: username,
      password: password,
      role: role
    })
  })
  .then(response => response.json())
  .then(data => {
    if (data.success) {
      alert("✅ Login Successful\nWelcome to New Marketing");
      window.location.href = data.redirect_url;
    } else {
      alert("❌ Login Failed\n" + data.error);
    }
  })
  .catch(error => {
    console.error('Error:', error);
    alert("❌ An error occurred during login");
  });
}
