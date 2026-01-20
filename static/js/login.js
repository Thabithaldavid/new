function toggle(){
  const p = document.getElementById("pwd");
  p.type = p.type === "password" ? "text" : "password";
}

function login(){
  alert("✅ Login Successful\nWelcome to New Marketing");
  if(location.pathname.includes("worker"))
    location.href="/worker/dashboard";
  else
    location.href="/owner/dashboard";
}
