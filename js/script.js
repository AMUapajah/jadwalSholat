document.addEventListener("DOMContentLoaded", () => {
  // === ELEMEN DOM ===
  const locationDisplay = document.getElementById("lokasi");
  const dateDisplay = document.getElementById("tanggal-hari-ini");
  const clockDisplay = document.getElementById("live-clock");

  const prayerTimeElements = {
    subuh: document.getElementById("subuh"),
    dzuhur: document.getElementById("dzuhur"),
    ashar: document.getElementById("ashar"),
    maghrib: document.getElementById("maghrib"),
    isya: document.getElementById("isya"),
  };

  const nextPrayerNameEl = document.getElementById("next-prayer-name");
  const countdownTimerEl = document.getElementById("countdown-timer");

  const searchInput = document.getElementById("search-input");
  const searchButton = document.getElementById("search-button");
  const detectLocationButton = document.getElementById(
    "detect-location-button"
  );
  const searchResultsContainer = document.getElementById("search-results");

  const prayerCards = document.querySelectorAll(".card");
  // Tambahkan elemen untuk menampilkan pesan (asumsi ada ID ini di HTML)
  const messageDisplay = document.getElementById("app-message-display");

  // Kelas CSS yang digunakan untuk visualisasi hasil pencarian
  const VISUAL_CLASSES = [
    "border-gray-300",
    "border",
    "shadow-lg",
    "bg-white",
    "max-h-60",
    "overflow-y-auto",
    "z-10",
    "absolute",
    "w-full",
  ];

  // === VARIABEL GLOBAL ===
  let countdownInterval;
  const KEMENAG_API_BASE_URL = "https://api.myquran.com/v2";
  const DEFAULT_CITY_ID = "1301"; // Kota Jakarta
  const DEFAULT_CITY_NAME = "Kota Jakarta";

  // === FUNGSI UTILITAS ===

  /**
   * Menggantikan alert() dengan cara yang lebih aman untuk menampilkan pesan.
   * @param {string} message - Pesan yang akan ditampilkan.
   */
  function displayMessage(message) {
    if (messageDisplay) {
      // Logika untuk menampilkan pesan di UI (misalnya, modal atau toast)
      messageDisplay.textContent = message;
      messageDisplay.style.display = "block";
      setTimeout(() => {
        messageDisplay.style.display = "none";
      }, 5000);
    } else {
      // Fallback aman jika elemen messageDisplay tidak ada
      console.warn(
        `Pesan Aplikasi: ${message}. Pastikan elemen #app-message-display tersedia.`
      );
    }
  }

  // === FUNGSI UTAMA ===

  /**
   * Memulai jam digital yang berjalan setiap detik.
   */
  function startLiveClock() {
    setInterval(() => {
      const now = new Date();
      clockDisplay.textContent = now.toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    }, 1000);
  }

  /**
   * Menampilkan tanggal hari ini dalam format Bahasa Indonesia.
   */
  function displayCurrentDate() {
    const now = new Date();
    const options = {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    };
    dateDisplay.textContent = now.toLocaleDateString("id-ID", options);
  }

  /**
   * Fungsi utama untuk mengambil jadwal sholat berdasarkan ID kota.
   * @param {string} cityId
   * @param {string} cityName
   */
  async function getPrayerTimes(cityId, cityName) {
    locationDisplay.textContent = "Memuat..."; // Feedback saat memuat
    try {
      const date = new Date();
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");

      const response = await fetch(
        `${KEMENAG_API_BASE_URL}/sholat/jadwal/${cityId}/${year}/${month}/${day}`
      );
      if (!response.ok) throw new Error("Gagal mengambil data jadwal sholat.");

      const result = await response.json();

      if (result.status && result.data && result.data.jadwal) {
        const prayerData = result.data.jadwal;
        updateUIPrayerTimes(prayerData, cityName);
        startCountdown(prayerData);

        // Membersihkan hasil pencarian dan kelas visual setelah berhasil memuat jadwal
        if (searchResultsContainer) {
          searchResultsContainer.innerHTML = "";
          searchResultsContainer.classList.remove(...VISUAL_CLASSES);
        }
        if (searchInput) searchInput.value = "";
      } else {
        throw new Error("Format data tidak sesuai.");
      }
    } catch (error) {
      console.error("Error fetching prayer times:", error);
      displayMessage("Tidak dapat memuat jadwal sholat. Silakan coba lagi.");
      locationDisplay.textContent = "Gagal Memuat";
    }
  }

  /**
   * Memperbarui antarmuka pengguna (UI) dengan jadwal sholat yang diterima.
   * @param {object} prayerData
   * @param {string} cityName
   */
  function updateUIPrayerTimes(prayerData, cityName) {
    locationDisplay.textContent = cityName;
    prayerTimeElements.subuh.textContent = prayerData.subuh;
    prayerTimeElements.dzuhur.textContent = prayerData.dzuhur;
    prayerTimeElements.ashar.textContent = prayerData.ashar;
    prayerTimeElements.maghrib.textContent = prayerData.maghrib;
    prayerTimeElements.isya.textContent = prayerData.isya;
  }

  /**
   * Memulai hitung mundur ke waktu sholat berikutnya.
   * @param {object} prayerData -
   */
  function startCountdown(prayerData) {
    if (countdownInterval) clearInterval(countdownInterval);

    const prayerSchedule = [
      { name: "Subuh", time: prayerData.subuh },
      { name: "Dzuhur", time: prayerData.dzuhur },
      { name: "Ashar", time: prayerData.ashar },
      { name: "Maghrib", time: prayerData.maghrib },
      { name: "Isya", time: prayerData.isya },
    ];

    countdownInterval = setInterval(() => {
      const now = new Date();
      let nextPrayer = null;

      for (const prayer of prayerSchedule) {
        const [hour, minute] = prayer.time.split(":");
        const prayerTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          hour,
          minute
        );

        if (prayerTime > now) {
          nextPrayer = { name: prayer.name, time: prayerTime };
          break;
        }
      }

      if (!nextPrayer) {
        // Jika sudah melewati Isya, hitung mundur ke Subuh hari berikutnya
        const [hour, minute] = prayerSchedule[0].time.split(":");
        const nextDayPrayerTime = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() + 1, // Hari berikutnya
          hour,
          minute
        );
        nextPrayer = { name: prayerSchedule[0].name, time: nextDayPrayerTime };
      }

      updateCountdownDisplay(nextPrayer);
      highlightNextPrayerCard(nextPrayer.name);
    }, 1000);
  }

  /**
   * Memperbarui tampilan hitung mundur.
   * @param {object} nextPrayer
   */
  function updateCountdownDisplay(nextPrayer) {
    const now = new Date();
    const diff = nextPrayer.time - now;

    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    nextPrayerNameEl.textContent = nextPrayer.name;
    countdownTimerEl.textContent = `${String(hours).padStart(2, "0")}:${String(
      minutes
    ).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  /**
   * Memberi sorotan pada kartu waktu sholat berikutnya.
   * @param {string} nextPrayerName
   */
  function highlightNextPrayerCard(nextPrayerName) {
    // Hapus sorotan dari semua kartu terlebih dahulu
    prayerCards.forEach((card) => {
      card.classList.remove("next-prayer-highlight");
      card.classList.remove("text-green-500", "font-bold", "bg-green-100"); // Hapus kelas styling yang mungkin ada
    });

    // Tambahkan sorotan ke kartu berikutnya
    const targetCard = Array.from(prayerCards).find(
      (card) => card.getAttribute("data-prayer") === nextPrayerName
    );

    if (targetCard) {
      // Menggunakan kelas styling yang terinspirasi dari gambar yang Anda berikan
      // Pastikan kelas 'next-prayer-highlight' telah didefinisikan dengan baik di CSS Anda.
      targetCard.classList.add(
        "next-prayer-highlight",
        "bg-green-500",
        "text-white"
      );
    }
  }

  /**
   * Mencari kota berdasarkan kata kunci dari input pengguna.
   */
  async function searchCity() {
    if (!searchInput || !searchResultsContainer) {
      console.error(
        "SEARCH ERROR: searchInput atau searchResultsContainer tidak ditemukan. Periksa ID HTML."
      );
      displayMessage(
        "Fungsi pencarian tidak dapat digunakan. Periksa ID HTML."
      );
      return;
    }

    const query = searchInput.value.trim();
    searchResultsContainer.innerHTML = ""; // Bersihkan hasil sebelumnya
    searchResultsContainer.classList.remove(...VISUAL_CLASSES); // Hapus kelas visual

    if (query.length < 3) {
      displayMessage("Masukkan minimal 3 karakter untuk mencari kota.");
      return;
    }

    const apiUrl = `${KEMENAG_API_BASE_URL}/sholat/kota/cari/${query}`;
    console.log(`[DEBUG] Mencari: ${query}. API URL: ${apiUrl}`); // LOG: URL yang dipanggil

    try {
      const response = await fetch(apiUrl);
      if (!response.ok) {
        console.error(`[DEBUG] API Error: Status ${response.status}`);
        throw new Error("Gagal mengambil data dari API.");
      }

      const result = await response.json();

      console.log("[DEBUG] Data API Diterima:", result); // LOG: Data yang diterima

      if (result.status && result.data) {
        displaySearchResults(result.data);
      } else {
        // Jika status ok (200) tapi data kosong
        console.warn(
          "[DEBUG] API berhasil, tapi data.status atau data.data kosong."
        );
        displaySearchResults([]); // Panggil dengan array kosong untuk menampilkan "Kota tidak ditemukan"
      }
    } catch (error) {
      console.error("Error searching city:", error);
      displayMessage(
        "Gagal mencari kota. Periksa koneksi Anda dan Konsol Browser (F12) untuk detail."
      );
    }
  }

  /**
   * @param {Array} cities
   */
  function displaySearchResults(cities) {
    console.log("[DEBUG] Hasil data kota untuk ditampilkan:", cities); // LOG: Data sebelum ditampilkan

    searchResultsContainer.innerHTML = "";
    searchResultsContainer.classList.remove(...VISUAL_CLASSES); // Pastikan kelas visual bersih sebelum diterapkan

    if (!cities || cities.length === 0) {
      // Menangani kasus tidak ada hasil
      const notFound = document.createElement("div");
      notFound.classList.add(
        "result-item",
        "text-red-500",
        "p-2",
        "text-center"
      );
      notFound.textContent = "Kota tidak ditemukan.";
      searchResultsContainer.appendChild(notFound);

      // Tambahkan kelas border minimal untuk pesan "tidak ditemukan"
      searchResultsContainer.classList.add(
        "border-gray-300",
        "border",
        "bg-white",
        "z-10"
      );
      return;
    }

    // Terapkan kelas untuk menata hasil pencarian sebagai dropdown/list
    searchResultsContainer.classList.add(...VISUAL_CLASSES);

    cities.forEach((city) => {
      const item = document.createElement("div");
      // Menambahkan padding vertikal yang lebih sedikit untuk tampilan list
      item.classList.add(
        "result-item",
        "cursor-pointer",
        "hover:bg-blue-100",
        "py-2",
        "px-3",
        "text-sm",
        "border-b"
      );
      item.textContent = city.lokasi;
      item.addEventListener("click", () => {
        getPrayerTimes(city.id, city.lokasi);
        // Penting: Bersihkan visualisasi setelah memilih kota
        searchResultsContainer.classList.remove(...VISUAL_CLASSES);
      });
      searchResultsContainer.appendChild(item);
    });

    // DEBUG: Beri tahu jika hasil sudah berhasil dimasukkan ke container
    console.log(
      `[DEBUG] Berhasil menampilkan ${cities.length} hasil pencarian.`
    );
  }

  /**
   * Menggunakan Geolocation API untuk mendapatkan lokasi pengguna saat ini.
   */
  function useCurrentLocation() {
    if ("geolocation" in navigator) {
      locationDisplay.textContent = "Mendeteksi lokasi...";
      if (detectLocationButton) detectLocationButton.disabled = true; // Nonaktifkan tombol saat proses

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;

          try {
            // Reverse Geocoding menggunakan OpenStreetMap Nominatim
            const response = await fetch(
              `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`
            );
            const data = await response.json();

            // Mencoba mendapatkan nama kota atau kabupaten
            const cityOrState =
              data.address.city ||
              data.address.town ||
              data.address.village ||
              data.address.state;

            const city = cityOrState ? cityOrState.split(" ")[0] : "Indonesia"; // Ambil kata pertama untuk pencarian Kemenag

            // Mencari ID kota Kemenag berdasarkan nama kota/daerah yang ditemukan
            const searchResponse = await fetch(
              `${KEMENAG_API_BASE_URL}/sholat/kota/cari/${city}`
            );
            const searchData = await searchResponse.json();

            if (searchData.data && searchData.data.length > 0) {
              // Mengambil kota yang paling sesuai (biasanya yang pertama)
              const cityId = searchData.data[0].id;
              const cityName = searchData.data[0].lokasi;
              getPrayerTimes(cityId, cityName);
            } else {
              getPrayerTimes(DEFAULT_CITY_ID, DEFAULT_CITY_NAME);
              displayMessage(
                "Tidak dapat menemukan kota Anda di database Kemenag, menampilkan jadwal untuk Jakarta."
              );
            }
          } catch (error) {
            console.error(
              "Error with reverse geocoding or city search:",
              error
            );
            getPrayerTimes(DEFAULT_CITY_ID, DEFAULT_CITY_NAME);
            displayMessage(
              "Gagal mendapatkan nama lokasi, menampilkan jadwal untuk Jakarta."
            );
          } finally {
            if (detectLocationButton) detectLocationButton.disabled = false; // Aktifkan kembali tombol
          }
        },
        (error) => {
          console.error("Geolocation error:", error);
          getPrayerTimes(DEFAULT_CITY_ID, DEFAULT_CITY_NAME);
          displayMessage(
            "Gagal mengakses lokasi. Pastikan Anda mengizinkan akses lokasi. Menampilkan jadwal untuk Jakarta."
          );
          if (detectLocationButton) detectLocationButton.disabled = false; // Aktifkan kembali tombol
        }
      );
    } else {
      displayMessage(
        "Browser Anda tidak mendukung Geolocation. Menampilkan jadwal untuk Jakarta."
      );
      getPrayerTimes(DEFAULT_CITY_ID, DEFAULT_CITY_NAME);
    }
  }

  // === EVENT LISTENERS ===
  // Cek apakah elemen ada sebelum menambahkan listener
  if (searchButton) {
    searchButton.addEventListener("click", searchCity);
  } else {
    console.error("Elemen searchButton tidak ditemukan!");
  }

  if (searchInput) {
    searchInput.addEventListener("keyup", (event) => {
      if (event.key === "Enter") {
        searchCity();
      }
    });
  } else {
    console.error("Elemen searchInput tidak ditemukan!");
  }

  if (detectLocationButton) {
    detectLocationButton.addEventListener("click", useCurrentLocation);
  } else {
    console.error("Elemen detectLocationButton tidak ditemukan!");
  }

  // === INISIALISASI APLIKASI ===
  function initialize() {
    if (!clockDisplay) {
      console.error("DOM Initialization Failed: clockDisplay not found.");
      return; // Hentikan inisialisasi jika elemen penting hilang
    }

    // PERIKSA KRITIS: Pastikan elemen pencarian utama ada
    if (!searchInput || !searchButton || !searchResultsContainer) {
      console.error(
        "PERIKSA HTML ANDA: Elemen DOM penting untuk pencarian (search-input, search-button, atau search-results) hilang. Pencarian tidak akan berfungsi."
      );
    }

    startLiveClock();
    displayCurrentDate();
    // Gunakan lokasi default atau coba lokasi saat ini pada saat inisialisasi
    useCurrentLocation();
  }

  initialize();
});
