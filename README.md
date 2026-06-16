# BigQuery Release Pulse ⚡

A premium, dark-themed dashboard that fetches, parses, and formats the official **Google Cloud BigQuery Release Notes** in real time, with an integrated composer to customize and share specific updates directly to X (formerly Twitter).

![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)
![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-000000?style=for-the-badge&logo=flask&logoColor=white)

---

## 🌟 Features

*   **Granular Release Parser**: Parses the official Atom feed and splits daily updates (which often group multiple topics) into discrete, category-tagged cards (e.g., Features, Issues, Deprecations).
*   **Live Dashboard Stats**: Dynamically updates counters showing total notes, features, and issues currently loaded.
*   **Search & Filtering**: Instant, client-side keyword search alongside filter pills (Features, Issues, Deprecations, Others) and sorting controls (Newest/Oldest first).
*   **Refresh with Loading Feedback**: Re-query the feed on-demand bypassing server cache. Includes a custom-designed double-gradient spinning loader.
*   **Interactive X/Twitter Composer**:
    *   One-click popup modal pre-populating the tweet with a clean summary, details link, and tags.
    *   Strict character count validator with color-coded safety indicators (yellow at 260+, red at 280+).
    *   Quick-add hashtags to append terms instantly.
    *   Redirects to Twitter Web Intent in a new tab.
*   **Premium Visuals**: Sleek obsidian dark-mode interface complete with moving ambient glowing orbs, glassmorphic cards using `backdrop-filter`, and CSS grid responsiveness.

---

## 📁 Project Structure

```text
├── templates/
│   └── index.html      # Main HTML interface structure and modals
├── static/
│   ├── css/
│   │   └── style.css   # Dark-mode styling, glassmorphism, and animations
│   └── js/
│       └── app.js      # Fetch controller, local cache, filters, and composer
├── app.py              # Flask server, feed XML fetcher, and memory caching
├── .gitignore          # Excludes build caches, env folders, and IDE settings
└── README.md           # Project documentation (this file)
```

---

## 🚀 Getting Started

### Prerequisites

*   Python 3.10+
*   Pip (Python package installer)

### Setup & Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/Icarz/BigQuery_test_google.git
    cd BigQuery_test_google
    ```

2.  **Install dependencies**:
    This project utilizes the Flask framework and requests/BeautifulSoup libraries:
    ```bash
    pip install Flask requests beautifulsoup4
    ```

3.  **Start the development server**:
    ```bash
    python app.py
    ```

4.  **Access the Dashboard**:
    Open your browser and navigate to:
    ```text
    http://127.0.0.1:5000
    ```

---

## 🛠️ Built With

*   **Backend**: [Python Flask](https://flask.palletsprojects.com/)
*   **HTML Parsing**: [BeautifulSoup 4](https://www.crummy.com/software/BeautifulSoup/) & `xml.etree.ElementTree`
*   **Frontend**: Vanilla HTML5, Vanilla JavaScript (ES6+), CSS Grid/Flexbox
*   **Icons**: [FontAwesome](https://fontawesome.com/)
*   **Fonts**: Outfit & Inter (via Google Fonts)

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
