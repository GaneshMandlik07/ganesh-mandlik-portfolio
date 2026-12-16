// Typing effect
const words = ["web development 🌐", "data analytics 📊", "building projects 🛠️", "learning new tech 🚀"];
let w = 0, c = 0, del = false;
const el = document.getElementById("typed");
function type() {
  const word = words[w];
  el.textContent = word.slice(0, c);
  if (!del && c === word.length) { del = true; return setTimeout(type, 1400); }
  if (del && c === 0) { del = false; w = (w + 1) % words.length; }
  c += del ? -1 : 1;
  setTimeout(type, del ? 40 : 80);
}
type();

// Scroll reveal
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("show"); io.unobserve(e.target); }
}), { threshold: 0.1 });
document.querySelectorAll(".reveal").forEach(s => io.observe(s));

// Mobile menu
const btn = document.querySelector(".menu-btn"), list = document.querySelector(".nav-list");
btn.addEventListener("click", () => {
  const open = list.classList.toggle("open");
  btn.setAttribute("aria-expanded", open);
});
list.addEventListener("click", e => { if (e.target.tagName === "A") list.classList.remove("open"); });

// FAQ accordion
document.querySelectorAll(".faq-q").forEach(q => {
  q.addEventListener("click", () => {
    const item = q.parentElement;
    const isOpen = item.classList.contains("open");
    document.querySelectorAll(".faq-item").forEach(i => i.classList.remove("open"));
    if (!isOpen) item.classList.add("open");
  });
});

// Animate skill bars when visible
const skillObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll(".skill-level span").forEach(bar => {
        const width = bar.style.width;
        bar.style.width = "0";
        requestAnimationFrame(() => { bar.style.width = width; });
      });
      skillObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.3 });
document.querySelectorAll(".skill-card").forEach(card => skillObserver.observe(card));
