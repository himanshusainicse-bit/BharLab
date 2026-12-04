# BharLab -- Labour Hiring & Worker Management Platform

```{=html}
<p align="center">
```
`<img src="images/logo.png" alt="BharLab logo" width="110">`{=html}
```{=html}
</p>
```
```{=html}
<p align="center">
```
`<strong>`{=html}Har Haath Ko Kaam · Har Ghar Tak
Sammaan`</strong>`{=html}`<br>`{=html} A platform to connect people who
need local services with workers looking for work.
```{=html}
</p>
```

------------------------------------------------------------------------

## About the Project

**BharLab** is a web-based labour hiring platform. It is designed to
help employers/customers find workers for household, repair, and other
local service requirements, while giving workers a digital place to
register, manage their work profile, and receive hiring requests.

The project includes separate experiences for employers, workers, and
administrators. Its interface and content are primarily written for
Indian users, with Hindi/Hinglish wording and INR-oriented service
flows.

## Problem Statement

Finding a suitable local worker can depend on personal references and
repeated phone calls. Customers may find it difficult to discover
workers, compare profile information, and manage hiring requests. At the
same time, local workers may lack a simple digital channel to present
their skills and find work.

BharLab aims to organize this process through a single platform for
worker discovery, hiring requests, worker profiles, and booking
management.

## Main Modules & Implemented Interface

### 1. Public Website

-   Landing page introducing BharLab and its hiring service.
-   Worker search / hiring requirement form interface.
-   Service and worker information.
-   How-it-works and about sections.
-   Founder, customer reviews, FAQ, and contact pages.
-   Terms, privacy, refund, replacement, and support policy pages.

### 2. Employer / Customer

-   Sign-up and login pages.
-   Customer dashboard.
-   Past hiring / booking views.
-   Profile information and notifications.
-   Booking-related actions and interface elements for cancellation,
    refund requests, receipts, and re-hiring.

### 3. Worker

-   Worker registration and login pages.
-   Public worker profile page.
-   Worker dashboard.
-   Booking / hiring request views.
-   Availability and service-radius controls in the dashboard interface.
-   Earnings and wallet-related sections.
-   Reviews, portfolio, documents, and withdrawal-request sections.

### 4. Admin

-   Admin panel interface.
-   Booking overview.
-   Payment approval and worker payment history sections.
-   Worker withdrawal and refund request sections.
-   User reports.
-   City admin management.
-   Labour category pricing and admin settings.

> **Implementation note:** The repository contains these pages and
> flows. Actual availability of each operation depends on its connected
> backend, Firebase configuration, PHP/MySQL setup, and service
> credentials. Do not treat a visible interface as proof that a live
> payment, SMS, or production workflow is fully configured.

## Technology Stack

The repository contains the following technologies and integrations:

  -----------------------------------------------------------------------
  Area                                Technologies / Files
  ----------------------------------- -----------------------------------
  Frontend                            HTML5, CSS3, JavaScript

  Styling                             Custom CSS (`style/style.css`,
                                      `style/policy.css`)

  Client-side data layer              JavaScript, browser `localStorage`

  Cloud database                      Firebase Firestore (`firestore.js`,
                                      `db.js`)

  Authentication integration          Firebase Authentication SDK
                                      references and custom `auth.js`

  PHP backend                         PHP pages and handlers
                                      (`login.php`, `signup.php`,
                                      `dashboard.php`, etc.)

  Relational database                 MySQL (`database.sql`,
                                      `config.php`)

  OTP service                         Node.js, Express, CORS, dotenv,
                                      Fast2SMS integration
                                      (`otp-server.js`)

  Progressive Web App                 Web App Manifest, Service Worker,
                                      offline/PWA scripts

  Hosting configuration               Netlify configuration
                                      (`netlify.toml`)

  Version control                     Git and GitHub
  -----------------------------------------------------------------------

The repository includes more than one backend/data approach
(Firebase/Firestore and PHP/MySQL). Configure and use the path that
matches the pages and flows you intend to run; do not assume that every
backend path is automatically active together.

## Repository Structure

``` text
BharLab-main/
├── images/                 # Logo and image assets
├── style/
│   ├── style.css           # Main website styling
│   └── policy.css          # Policy page styling
├── index.html              # Main landing page
├── login.html              # Customer login interface
├── signup.html             # Customer registration interface
├── worker-register.html    # Worker registration interface
├── worker-login.html       # Worker login interface
├── worker.html              # Public worker profile
├── worker-dashboard.html   # Worker dashboard
├── dashboard.html           # Customer dashboard
├── admin.html               # Admin panel
├── contact.html             # Contact page
├── faq.html                 # Frequently asked questions
├── founder.html             # Founder page
├── auth.js                  # Authentication-related client logic
├── db.js                    # Firestore / localStorage data layer
├── firestore.js             # Firestore service functions
├── firebase-config.js       # Firebase project configuration
├── otp-server.js            # Express OTP server
├── database.sql             # MySQL database schema
├── config.php               # PHP database configuration
├── manifest.json            # PWA manifest
├── sw.js                    # Service worker
├── offline.js               # Offline-related functionality
├── pwa.js                   # PWA registration / behavior
├── netlify.toml             # Netlify configuration
├── FIREBASE_SETUP.md        # Firebase setup notes
└── README.md
```

## Getting Started

### Prerequisites

Install or prepare the tools required for the part of the project you
want to run:

-   A modern web browser.
-   VS Code or another code editor.
-   A local web server (for example, the VS Code Live Server extension)
    for the static frontend and browser ES modules.
-   Node.js and npm if you want to run the OTP service.
-   PHP and MySQL if you want to run the PHP/MySQL pages.
-   A Firebase project if you want to use the Firestore and Firebase
    Authentication integrations.

### 1. Download the project

``` bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd BharLab-main
```

Or download the repository ZIP and extract it.

### 2. Install Node dependencies

The repository's `package.json` declares these dependencies: `cors`,
`dotenv`, `express`, `firebase`, and `mongodb`.

``` bash
npm install
```

The current `package.json` does not define a `start` or `dev` script.
The OTP server can be started directly:

``` bash
node otp-server.js
```

It listens on port `3001`.

### 3. Run the frontend

Open the project folder in VS Code and start a local development server
from the project root. For example, with the Live Server extension, open
`index.html` using **Open with Live Server**.

Using a local web server is recommended instead of opening the HTML file
directly, because the project uses JavaScript modules and
service-worker/PWA features.

### 4. Configure Firebase / Firestore

The project contains `firebase-config.js`, `db.js`, and `firestore.js`.

1.  Create or open your Firebase project in the Firebase Console.
2.  Enable the Firebase products required by the pages you are testing,
    including Firestore and Authentication where applicable.
3.  Check `firebase-config.js` and use the configuration for your own
    Firebase project.
4.  Review Firestore security rules before using real user data.
5.  Add your local and deployed domains to Firebase Authentication's
    authorized domains when required.

See `FIREBASE_SETUP.md` for the repository's Firebase setup notes.

**Important:** Never commit service-account credentials, private keys,
SMS provider secrets, database passwords, or other server-side secrets.
A Firebase web configuration is used by browser applications, but access
must still be protected with appropriate Firebase Security Rules and
domain restrictions.

### 5. Configure the PHP / MySQL path (if using it)

The repository also contains PHP handlers and a MySQL schema.

1.  Install and start a PHP/MySQL local environment such as XAMPP.
2.  Place the project in the web server's document directory.
3.  Review the database connection settings in `config.php`.
4.  Import `database.sql` into MySQL, or use the database/table
    initialization present in `config.php`.
5.  Open the project through the local PHP server URL.

Example local URL (your folder name or port may differ):

``` text
http://localhost/BharLab-main/
```

Do not expose database credentials or real identity documents in a
public repository.

### 6. Configure the OTP service (optional)

`otp-server.js` uses Express, CORS, dotenv, and the Fast2SMS API.

Create a `.env` file in the project root:

``` env
FAST2SMS_API_KEY=your_fast2sms_api_key
```

Then run:

``` bash
node otp-server.js
```

The server provides: - `POST /send-otp` - `POST /verify-otp`

The OTP is stored in server memory and expires after five minutes. This
implementation is suitable for development/testing only; production use
needs stronger protections such as rate limiting, secure secret
management, and a persistent/managed OTP mechanism.

## Progressive Web App (PWA)

The repository includes: - `manifest.json` for app name, display
settings, icons, and shortcuts. - `sw.js` for service-worker behavior. -
`offline.js` and `pwa.js` for offline/PWA-related client behavior.

Test PWA installation and offline behavior over localhost or HTTPS.
Browser support and service-worker caching behavior may vary.

## Important Security & Deployment Checklist

Before making the repository public or deploying it for real users:

-   Remove `node_modules/` from Git tracking; install dependencies using
    `npm install`.
-   Keep `.env` and all private credentials out of GitHub.
-   Review `firebase-config.js` and Firebase Security Rules; restrict
    API key usage where appropriate.
-   Review `config.php` and ensure database credentials are not
    committed.
-   Do not store plain-text passwords or expose Aadhaar numbers,
    identity documents, phone numbers, or other personal information.
-   Protect admin routes and verify authorization on the server, not
    only in frontend JavaScript.
-   Add validation, rate limiting, and abuse protection to
    authentication and OTP endpoints.
-   Verify payment, refund, booking, and worker verification flows
    before describing them as production-ready.
-   Configure HTTPS and production hosting for all services; static
    hosting alone does not execute PHP.

## Future Scope

Potential improvements for future versions include: - Reliable live
location-based worker discovery. - Worker identity and skill
verification workflow. - Real-time booking updates and notifications. -
Secure payment gateway integration and transaction reconciliation. -
Better admin analytics and operational reporting. - Stronger role-based
access control and backend API validation. - Automated testing for
customer, worker, and admin journeys. - Improved accessibility and
multilingual support.

## Academic Project Details

**Project:** BharLab -- Labour Hiring & Worker Management Platform\
**Project Domain:** Web Development\
**Project Type:** Web Application with customer, worker, and admin
interfaces\
**Purpose:** Web Development Capstone Project

## Author

Update the details below before submitting the project:

-   **Name:** \[Himanshu Saini\]
-   **Course / Branch:** \[B. Tech CSE\]
-   **University:** \[K.R Mangalam University\]
-   **GitHub Repository:** \[https://github.com/himanshusainicse-bit/BharLab\]
-   **Live Demo:** \[https://bharlab.netlify.app/\]

------------------------------------------------------------------------

## License

No license file is currently specified in this repository. Add a
`LICENSE` file if you want to define permissions for reuse,
modification, and distribution.


persention video link https://drive.google.com/file/d/1Gjf_YuB0cXsI_5qw-8UndiLPSBhvcBBP/view?usp=sharing
