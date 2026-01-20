document.addEventListener("click", function (e) {
  const target = e.target.closest(".btn, button");
  if (!target) return;

  const ripple = document.createElement("span");
  ripple.className = "ripple";

  const rect = target.getBoundingClientRect();
  ripple.style.left = e.clientX - rect.left + "px";
  ripple.style.top = e.clientY - rect.top + "px";

  target.appendChild(ripple);

  setTimeout(() => ripple.remove(), 600);
});
document.querySelectorAll(".count").forEach(el => {
  let target = +el.innerText;
  let count = 0;
  let speed = target / 60;

  function update() {
    count += speed;
    if (count < target) {
      el.innerText = Math.floor(count);
      requestAnimationFrame(update);
    } else {
      el.innerText = target;
    }
  }
  update();
});
