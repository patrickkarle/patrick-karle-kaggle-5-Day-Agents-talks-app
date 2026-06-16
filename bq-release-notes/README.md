# BigQuery Release Notes Dashboard & Tweet Composer

A sleek, modern web application built using Python Flask, vanilla HTML5, CSS3, and JavaScript. The app fetches the real-time Google Cloud BigQuery release notes XML feed, groups the updates, displays them in a gorgeous card format with automatic categorization badges (Features, Issues, Changes, Deprecations), and enables drafting and sharing tweets to X (formerly Twitter) in one click.

## Features

- **Automated Feed Aggregator:** Connects directly to Google Cloud's official BigQuery Atom XML feed.
- **Client-Side Parser:** Native XML and HTML parsing splits release date entries into individual, readable item cards.
- **Category Badge Classification:** Color-codes updates based on type (e.g. `Feature`, `Issue`, `Change`, `Deprecation`).
- **Interactive Tweet Composer:**
  - Select any update card to instantly auto-draft a structured tweet.
  - Live preview mirroring X (Twitter)'s actual UI.
  - Real-time character counter showing limits and warnings.
  - Customizable formatting toggles (hashtags and back-links).
  - Quick-copy to clipboard button.
  - Direct "Post on X" link using standard Twitter Web Intent.
- **Resilient Fallback Mode:** In case of internet dropouts or Google service restrictions, the application gracefully loads mock local data and displays an offline status badge.
- **Premium Styling:** Dark theme, glassmorphism panel backdrops, custom scrollbars, and fluid hover animations.

## How to Run the App

1. Ensure you have Python 3 installed.
2. Install dependencies (Flask & Requests are required, and usually pre-installed):
   ```bash
   pip install flask requests
   ```
3. Run the Flask application:
   ```bash
   python app.py
   ```
4. Open your browser and navigate to:
   [http://127.0.0.1:5000](http://127.0.0.1:5000)

## Directory Structure

- [app.py](file:///D:/agy-cli-projects/app.py) - Flask application server and feed scraper
- [templates/index.html](file:///D:/agy-cli-projects/templates/index.html) - Main layout template
- [static/css/style.css](file:///D:/agy-cli-projects/static/css/style.css) - Premium CSS design tokens, loaders, and responsive layout
- [static/js/app.js](file:///D:/agy-cli-projects/static/js/app.js) - Native Feed parser, active tweet state builder, character validations, and sharing triggers
