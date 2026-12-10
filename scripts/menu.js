const menuButton = document.getElementById("menu-button");
const navMenu = document.getElementById("main-nav");

menuButton.addEventListener("click", function () {
  navMenu.classList.toggle("show");

  const isOpen = navMenu.classList.contains("show");
  menuButton.setAttribute("aria-expanded", isOpen);
});

document.addEventListener("keydown", function (event) {
  if (
    event.key === "Escape" &&
    navMenu.classList.contains("show") &&
    menuButton.getClientRects().length > 0
  ) {
    navMenu.classList.remove("show");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.focus();
  }
});
