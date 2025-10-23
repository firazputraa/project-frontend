const style = require ("../styles/input.css");

document.addEventListener("DOMContentLoaded", () => {
  // --- KONFIGURASI ---
  const ML_API_URL = "http://localhost:5001";
  const USER_API_URL = "http://localhost:5000";

  // --- ELEMEN UI ---
  const mainContent = document.getElementById("main-content");
  const recommendationSection = document.getElementById(
    "recommendation-section"
  );
  const recommendationContent = document.getElementById(
    "recommendation-content"
  );
  const authLinks = document.getElementById("auth-links");
  const userInfo = document.getElementById("user-info");
  const welcomeMsg = document.getElementById("welcome-msg");

  // --- ELEMEN MODAL ---
  const modalBackdrop = document.getElementById("modal-backdrop");
  const modalTitle = document.getElementById("modal-title");
  const authForm = document.getElementById("auth-form");
  const usernameInput = document.getElementById("username");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const modalError = document.getElementById("modal-error");
  const modalSubmitBtn = document.getElementById("modal-submit-btn");

  let isRegisterMode = false;

  // --- FUNGSI UTAMA ---
  const checkLoginStatus = () => {
    const token = localStorage.getItem("authToken");
    const user = localStorage.getItem("user");
    if (token && user) {
      authLinks.classList.add("hidden");
      userInfo.classList.remove("hidden");
      welcomeMsg.textContent = `Selamat datang, ${JSON.parse(user).username}!`;
    } else {
      authLinks.classList.remove("hidden");
      userInfo.classList.add("hidden");
    }
  };

  const fetchAndDisplayWisata = async () => {
    try {
      const response = await fetch(`${ML_API_URL}/wisata`);
      const allWisata = await response.json();
      mainContent.innerHTML = "";
      allWisata.forEach((item) =>
        mainContent.appendChild(createWisataCard(item))
      );
    } catch (error) {
      mainContent.innerHTML =
        '<p style="color:red; text-align:center;">Gagal memuat data wisata. Pastikan server ML (Flask) berjalan.</p>';
    }
  };

  const createWisataCard = (item) => {
    const card = document.createElement("div");
    card.className = "bg-white rounded-lg shadow-md overflow-hidden relative";
    const token = localStorage.getItem("authToken");
    const likeButton = token
      ? `<button class="like-btn absolute top-2 right-2 text-3xl text-red-500 bg-white bg-opacity-70 rounded-full w-10 h-10 flex items-center justify-center hover:scale-110 transition-transform">♡</button>`
      : "";
    card.innerHTML = `
            ${likeButton}
            <img src="${
              item.imageUrl || "https://via.placeholder.com/150"
            }" alt="${item.title}" class="w-full h-48 object-cover">
            <div class="p-4">
                <h3 class="font-bold text-xl mb-2 text-gray-800">${
                  item.title
                } (Skor: ${item.totalScore})</h3>
                <p class="text-gray-600 text-sm mb-2"><strong>Alamat:</strong> ${
                  item.address
                }</p>
                <p class="text-gray-700 text-base">${item.description}</p>
            </div>
        `;
    if (token) {
      const likeButtonElement = card.querySelector(".like-btn");
      likeButtonElement.dataset.title = item.title;
      likeButtonElement.addEventListener("click", handleLike);
    }
    return card;
  };

  const handleLike = async (event) => {
    const title = event.target.dataset.title;
    const token = localStorage.getItem("authToken");
    try {
      await fetch(`${USER_API_URL}/like`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ wisata_title: title }),
      });

      const recResponse = await fetch(
        `${ML_API_URL}/recommend?title=${encodeURIComponent(title)}`
      );
      const recommendations = await recResponse.json();

      recommendationContent.innerHTML = "";
      recommendations.forEach((item) =>
        recommendationContent.appendChild(createWisataCard(item))
      );
      recommendationSection.classList.remove("hidden");
      window.scrollTo({
        top: recommendationSection.offsetTop,
        behavior: "smooth",
      });
    } catch (error) {
      alert("Gagal memproses permintaan. Pastikan kedua server berjalan.");
    }
  };

  // --- FUNGSI MODAL ---
  const showModal = (register = false) => {
    isRegisterMode = register;
    modalTitle.textContent = isRegisterMode ? "Register" : "Login";
    usernameInput.style.display = isRegisterMode ? "block" : "none";
    usernameInput.required = isRegisterMode;
    modalSubmitBtn.textContent = isRegisterMode ? "Register" : "Login";
    authForm.reset();
    modalError.textContent = "";
    modalBackdrop.classList.remove("hidden");
  };
  const hideModal = () => modalBackdrop.classList.add("hidden");

  // --- EVENT LISTENERS ---
  document
    .getElementById("login-btn")
    .addEventListener("click", () => showModal(false));
  document
    .getElementById("register-btn")
    .addEventListener("click", () => showModal(true));
  document
    .getElementById("close-modal-btn")
    .addEventListener("click", hideModal);
  document.getElementById("logout-btn").addEventListener("click", () => {
    localStorage.removeItem("authToken");
    localStorage.removeItem("user");
    window.location.reload();
  });

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const url = isRegisterMode
      ? `${USER_API_URL}/register`
      : `${USER_API_URL}/login`;
    const body = { email: emailInput.value, password: passwordInput.value };
    if (isRegisterMode) body.username = usernameInput.value;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      if (isRegisterMode) {
        alert("Registrasi berhasil! Silakan login.");
        showModal(false);
      } else {
        localStorage.setItem("authToken", data.token);
        const userPayload = JSON.parse(atob(data.token.split(".")[1]));
        localStorage.setItem(
          "user",
          JSON.stringify({
            username: userPayload.username,
            email: userPayload.email,
          })
        );
        hideModal();
        checkLoginStatus();
        fetchAndDisplayWisata();
      }
    } catch (error) {
      modalError.textContent = error.message;
    }
  });

  // --- INISIALISASI APLIKASI ---
  checkLoginStatus();
  fetchAndDisplayWisata();
});
