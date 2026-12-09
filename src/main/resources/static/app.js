const API = "/api/applications";
const AUTH = "/api/auth";

let applications = [];
let editingId = null;
let currentUser = null;

const $ = id => document.getElementById(id);

const safe = x =>
    String(x ?? "").replace(/[&<>"']/g, m => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[m]));

const pretty = x =>
    x ? x[0] + x.slice(1).toLowerCase() : "";

const cls = x =>
    String(x || "").toLowerCase();

const date = x =>
    x
        ? new Date(x).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        })
        : "—";


/* =========================================================
   SETTINGS / PROFILE
   ========================================================= */

let settings = JSON.parse(
    localStorage.getItem("jobflow-settings") ||
    '{"notifications":true,"motion":true,"theme":"dark"}'
);

let profile = JSON.parse(
    localStorage.getItem("jobflow-profile") ||
    '{"name":"Arun Kumar","role":"Job Seeker"}'
);


/* =========================================================
   API REQUESTS
   ========================================================= */

async function request(url = "", opt = {}) {

    let r = await fetch(API + url, {
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json",
            ...(opt.headers || {})
        },
        ...opt
    });

    if (r.status === 401) {
        showAuth();
        throw Error("Please login first");
    }

    if (!r.ok) {
        throw Error(await r.text() || "Request failed");
    }

    return r.status === 204
        ? null
        : r.json();
}


async function authRequest(url, opt = {}) {

    let r = await fetch(AUTH + url, {
        credentials: "same-origin",
        headers: {
            "Content-Type": "application/json"
        },
        ...opt
    });

    let text = await r.text();

    if (!r.ok) {

        let message = "Request failed";

        try {
            let data = JSON.parse(text);
            message =
                data.message ||
                data.error ||
                message;
        } catch (e) {
        }

        throw Error(message);
    }

    return text
        ? JSON.parse(text)
        : null;
}


/* =========================================================
   MESSAGES
   ========================================================= */

function msg(text, error = false) {

    let m = $("message");

    if (!m) return;

    m.textContent = text || "";

    m.style.color =
        error
            ? "#ff7070"
            : "#20e0c0";

    if (text) {
        setTimeout(() => {
            m.textContent = "";
        }, 3000);
    }
}


/* =========================================================
   SETTINGS
   ========================================================= */

function saveSettings() {

    localStorage.setItem(
        "jobflow-settings",
        JSON.stringify(settings)
    );
}


function saveProfile() {

    localStorage.setItem(
        "jobflow-profile",
        JSON.stringify(profile)
    );

    updateProfileUI();
}


function updateProfileUI() {

    let name =
        profile.name ||
        currentUser?.username ||
        "User";

    let initials =
        name
            .split(" ")
            .map(x => x[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

    document
        .querySelectorAll(".profile-name")
        .forEach(x =>
            x.textContent = name
        );

    document
        .querySelectorAll(".profile-role")
        .forEach(x =>
            x.textContent =
                profile.role ||
                "Job Seeker"
        );

    document
        .querySelectorAll(".avatar")
        .forEach(x =>
            x.textContent = initials
        );

    if ($("profile-name-input")) {
        $("profile-name-input").value = name;
    }

    if ($("profile-role-input")) {
        $("profile-role-input").value =
            profile.role || "Job Seeker";
    }
}


function applySettings() {

    document.body.classList.toggle(
        "soft-theme",
        settings.theme === "soft"
    );

    document.body.classList.toggle(
        "reduce-motion",
        !settings.motion
    );

    if ($("setting-notifications")) {
        $("setting-notifications").checked =
            settings.notifications;
    }

    if ($("setting-motion")) {
        $("setting-motion").checked =
            settings.motion;
    }

    if ($("setting-theme")) {
        $("setting-theme").value =
            settings.theme;
    }
}


/* =========================================================
   AUTHENTICATION UI
   ========================================================= */

function authStyles() {

    if ($("jobflow-auth-styles")) return;

    let style =
        document.createElement("style");

    style.id = "jobflow-auth-styles";

    style.textContent = `

    #jobflow-auth {
        position: fixed;
        inset: 0;
        z-index: 9999;

        background:
            radial-gradient(
                circle at 20% 20%,
                #20e0c018,
                transparent 35%
            ),
            radial-gradient(
                circle at 80% 80%,
                #48e09c12,
                transparent 35%
            ),
            #071514;

        display: none;
        align-items: center;
        justify-content: center;

        padding: 20px;
    }

    .auth-card {
        width: min(430px, 100%);

        background:
            linear-gradient(
                145deg,
                #102b29,
                #091d1b
            );

        border:
            1px solid #ffffff12;

        border-radius: 22px;

        padding: 35px;

        box-shadow:
            0 30px 100px #000b;
    }

    .auth-logo {
        display: flex;
        align-items: center;
        gap: 12px;
        margin-bottom: 28px;
    }

    .auth-logo span {
        width: 45px;
        height: 45px;

        display: grid;
        place-items: center;

        border-radius: 13px;

        background:
            linear-gradient(
                135deg,
                #20e0c0,
                #48e09c
            );

        color: #06201d;

        font-weight: 900;
        font-size: 20px;
    }

    .auth-logo b {
        font-size: 20px;
        color: #e7f5f2;
        display: block;
    }

    .auth-logo small {
        font-size: 8px;
        color: #718b87;
    }

    .auth-title {
        font-size: 25px;
        margin: 0;
        color: #e7f5f2;
    }

    .auth-sub {
        color: #718b87;
        font-size: 9px;
        margin: 8px 0 25px;
    }

    .auth-form {
        display: grid;
        gap: 14px;
    }

    .auth-form label {
        color: #9bc1ba;
        font-size: 9px;
    }

    .auth-form input {
        width: 100%;
        box-sizing: border-box;

        margin-top: 6px;

        padding: 13px;

        border-radius: 9px;

        border:
            1px solid #ffffff10;

        background: #071918;

        color: #e7f5f2;

        outline: none;
    }

    .auth-form input:focus {
        border-color: #20e0c055;
    }

    .auth-button {
        border: 0;

        border-radius: 9px;

        padding: 13px;

        background:
            linear-gradient(
                135deg,
                #20e0c0,
                #48e09c
            );

        color: #06201d;

        font-weight: 800;

        cursor: pointer;

        margin-top: 5px;
    }

    .auth-button:hover {
        filter: brightness(1.08);
    }

    .auth-switch {
        text-align: center;

        margin-top: 18px;

        color: #718b87;

        font-size: 8px;
    }

    .auth-switch button {
        border: 0;

        background: none;

        color: #20e0c0;

        cursor: pointer;

        font-weight: 700;
    }

    .auth-error {
        min-height: 15px;

        color: #ff7070;

        font-size: 8px;

        text-align: center;

        margin-top: 5px;
    }

    `;

    document.head.appendChild(style);
}


function createAuthUI() {

    if ($("jobflow-auth")) return;

    let div =
        document.createElement("div");

    div.id = "jobflow-auth";

    div.innerHTML = `

        <div class="auth-card">

            <div class="auth-logo">

                <span>J</span>

                <div>
                    <b>JobFlow</b>
                    <small>CAREER TRACKER</small>
                </div>

            </div>


            <!-- LOGIN -->

            <div id="auth-login-view">

                <h1 class="auth-title">
                    Welcome back
                </h1>

                <p class="auth-sub">
                    Login to continue tracking your career.
                </p>


                <form
                    class="auth-form"
                    id="login-form"
                >

                    <label>
                        Username

                        <input
                            id="login-username"
                            required
                            autocomplete="username"
                        >
                    </label>


                    <label>
                        Password

                        <input
                            id="login-password"
                            type="password"
                            required
                            autocomplete="current-password"
                        >
                    </label>


                    <button
                        class="auth-button"
                        type="submit"
                    >
                        Login to JobFlow
                    </button>


                    <div
                        class="auth-error"
                        id="login-error"
                    ></div>

                </form>


                <div class="auth-switch">

                    Don't have an account?

                    <button
                        type="button"
                        id="show-register"
                    >
                        Create account
                    </button>

                </div>

            </div>


            <!-- REGISTER -->

            <div
                id="auth-register-view"
                style="display:none"
            >

                <h1 class="auth-title">
                    Create account
                </h1>

                <p class="auth-sub">
                    Start building your career pipeline.
                </p>


                <form
                    class="auth-form"
                    id="register-form"
                >

                    <label>
                        Username

                        <input
                            id="register-username"
                            required
                            maxlength="50"
                            autocomplete="username"
                        >
                    </label>


                    <label>
                        Password

                        <input
                            id="register-password"
                            type="password"
                            required
                            minlength="6"
                            autocomplete="new-password"
                        >
                    </label>


                    <label>
                        Confirm Password

                        <input
                            id="register-confirm"
                            type="password"
                            required
                            minlength="6"
                            autocomplete="new-password"
                        >
                    </label>


                    <button
                        class="auth-button"
                        type="submit"
                    >
                        Create JobFlow Account
                    </button>


                    <div
                        class="auth-error"
                        id="register-error"
                    ></div>

                </form>


                <div class="auth-switch">

                    Already have an account?

                    <button
                        type="button"
                        id="show-login"
                    >
                        Back to login
                    </button>

                </div>

            </div>

        </div>
    `;

    document.body.appendChild(div);


    $("show-register").onclick = () => {

        $("auth-login-view").style.display =
            "none";

        $("auth-register-view").style.display =
            "block";

    };


    $("show-login").onclick = () => {

        $("auth-register-view").style.display =
            "none";

        $("auth-login-view").style.display =
            "block";

    };


    $("login-form").onsubmit =
        loginUser;

    $("register-form").onsubmit =
        registerUser;
}


function showAuth() {

    if (!$("jobflow-auth")) {
        authStyles();
        createAuthUI();
    }

    $("jobflow-auth").style.display =
        "flex";

    document.querySelector(
        ".app-shell"
    ).style.display = "none";
}


function hideAuth() {

    $("jobflow-auth").style.display =
        "none";

    document.querySelector(
        ".app-shell"
    ).style.display = "";
}


function setLoggedInUser(user) {

    currentUser = user;

    let username =
        user.username || "User";

    let initials =
        username
            .substring(0, 2)
            .toUpperCase();


    document
        .querySelectorAll(".profile-name")
        .forEach(x =>
            x.textContent = username
        );


    document
        .querySelectorAll(".profile-role")
        .forEach(x =>
            x.textContent = "Job Seeker"
        );


    document
        .querySelectorAll(".avatar")
        .forEach(x =>
            x.textContent = initials
        );


    if ($("profile-name-input")) {
        $("profile-name-input").value =
            username;
    }


    if ($("profile-role-input")) {
        $("profile-role-input").value =
            "Job Seeker";
    }


    profile.name = username;
    profile.role = "Job Seeker";

    saveProfile();

    hideAuth();
}


/* =========================================================
   LOGIN
   ========================================================= */

async function loginUser(e) {

    e.preventDefault();

    let username =
        $("login-username")
            .value
            .trim();

    let password =
        $("login-password")
            .value;

    $("login-error").textContent = "";


    try {

        let user =
            await authRequest(
                "/login",
                {
                    method: "POST",

                    body: JSON.stringify({
                        username,
                        password
                    })
                }
            );


        setLoggedInUser(user);

        await load();


    } catch (error) {

        $("login-error").textContent =
            error.message ||
            "Invalid username or password.";

    }
}


/* =========================================================
   REGISTER
   ========================================================= */

async function registerUser(e) {

    e.preventDefault();

    let username =
        $("register-username")
            .value
            .trim();

    let password =
        $("register-password")
            .value;

    let confirm =
        $("register-confirm")
            .value;

    $("register-error").textContent = "";


    if (!username) {

        $("register-error").textContent =
            "Username is required.";

        return;
    }


    if (password !== confirm) {

        $("register-error").textContent =
            "Passwords do not match.";

        return;
    }


    if (password.length < 6) {

        $("register-error").textContent =
            "Password must be at least 6 characters.";

        return;
    }


    try {

        let user =
            await authRequest(
                "/register",
                {
                    method: "POST",

                    body: JSON.stringify({
                        username,
                        password
                    })
                }
            );


        setLoggedInUser(user);

        await load();


    } catch (error) {

        $("register-error").textContent =
            error.message ||
            "Could not create account.";

    }
}


/* =========================================================
   METRICS
   ========================================================= */

function metrics() {

    let t = applications.length;

    let i =
        applications.filter(
            x => x.status === "INTERVIEW"
        ).length;

    let o =
        applications.filter(
            x => x.status === "OFFER"
        ).length;

    let a =
        applications.filter(
            x =>
                [
                    "SAVED",
                    "APPLIED",
                    "INTERVIEW"
                ].includes(x.status)
        ).length;

    let r =
        t
            ? Math.round(o / t * 100)
            : 0;


    $("total-count").textContent = t;
    $("interview-count").textContent = i;
    $("offer-count").textContent = o;
    $("active-count").textContent = a;

    $("success-percentage").textContent =
        r + "%";

    $("success-ring")
        .style
        .setProperty(
            "--rate",
            r * 3.6 + "deg"
        );


    $("side-offers").textContent = o;

    $("side-progress-bar")
        .style
        .width = r + "%";


    $("side-progress-text").textContent =
        o
            ? "Keep pushing toward your next offer"
            : a
                ? "Pipeline is active"
                : "Keep building your pipeline";


    let statuses = [
        "SAVED",
        "APPLIED",
        "INTERVIEW",
        "OFFER",
        "REJECTED"
    ];

    let n = {};

    statuses.forEach(
        x =>
            n[x] =
                applications.filter(
                    a => a.status === x
                ).length
    );


    statuses.forEach(x => {

        let e =
            $("bar-" + x.toLowerCase());

        if (e) {

            e.style.width =
                (
                    t
                        ? n[x] / t * 100
                        : 0
                ) + "%";
        }

    });


    [
        "saved",
        "applied",
        "interview",
        "offer",
        "rejected"
    ].forEach(x => {

        let element =
            $(x + "-stat");

        if (element) {

            element.textContent =
                n[x.toUpperCase()];
        }

    });


    let m =
        Math.min(
            100,
            Math.round(
                a * 15 +
                i * 10 +
                o * 30
            )
        );

    $("momentum-score").textContent =
        m + "%";


    $("momentum-text").textContent =
        !t
            ? "Start adding applications to build your pipeline."
            : o
                ? "Great work! You are converting opportunities into offers."
                : i
                    ? "You have interviews ahead. Prepare and keep pushing."
                    : "Your pipeline is growing. Keep applying consistently.";


    let ir =
        t
            ? Math.round(i / t * 100)
            : 0;

    let or =
        t
            ? Math.round(o / t * 100)
            : 0;

    let rr =
        t
            ? Math.round(n.REJECTED / t * 100)
            : 0;


    $("analytics-interview-rate").textContent =
        ir + "%";

    $("analytics-offer-rate").textContent =
        or + "%";

    $("analytics-rejection-rate").textContent =
        rr + "%";

    $("analytics-active").textContent =
        a;


    $("funnel-total-text").textContent = t;

    $("funnel-applied-text").textContent =
        t - n.SAVED;

    $("funnel-interview-text").textContent =
        i;

    $("funnel-offer-text").textContent =
        o;


    $("funnel-total").style.width =
        t
            ? "100%"
            : "0";


    $("funnel-applied").style.width =
        t
            ? Math.max(
                8,
                (t - n.SAVED) / t * 100
            ) + "%"
            : "0";


    $("funnel-interview").style.width =
        t
            ? Math.max(
                8,
                i / t * 100
            ) + "%"
            : "0";


    $("funnel-offer").style.width =
        t
            ? Math.max(
                8,
                o / t * 100
            ) + "%"
            : "0";


    $("analytics-insight").textContent =
        !t
            ? "Add your first application to start generating career analytics."
            : o
                ? "Excellent progress. Focus on converting more interviews into offers."
                : i
                    ? "You have interviews in your pipeline. Prepare strongly to increase offer conversion."
                    : n.APPLIED
                        ? "Keep applying consistently and build your interview pipeline."
                        : "Move saved opportunities into Applied to activate your pipeline.";


    $("growth-value").textContent =
        t +
        " application" +
        (t === 1 ? "" : "s");


    updateChart();
    profileStats();
}


/* =========================================================
   CHART
   ========================================================= */

function updateChart() {

    let path = $("chart-line");
    let area = $("chart-area");

    if (!path || !area) return;


    if (!applications.length) {

        path.setAttribute(
            "d",
            "M0 140 L500 140"
        );

        area.setAttribute(
            "d",
            "M0 140 L500 140 L500 150 L0 150Z"
        );

        return;
    }


    let days =
        [...applications]
            .sort(
                (a, b) =>
                    new Date(a.appliedDate || 0) -
                    new Date(b.appliedDate || 0)
            );


    let max =
        Math.max(1, days.length);


    let pts =
        days.map(
            (x, i) => [
                i /
                (max - 1 || 1) *
                500,

                140 -
                (i + 1) /
                max *
                110
            ]
        );


    if (pts.length === 1) {

        pts = [
            [0, 140],
            [500, 30]
        ];
    }


    let d =
        pts
            .map(
                (p, i) =>
                    (i ? "L" : "M") +
                    p[0] +
                    " " +
                    p[1]
            )
            .join(" ");


    path.setAttribute("d", d);

    area.setAttribute(
        "d",
        d +
        " L500 150 L0 150Z"
    );
}


/* =========================================================
   NOTIFICATIONS
   ========================================================= */

function notifications() {

    let now = new Date();

    now.setHours(0, 0, 0, 0);

    let items = [];


    applications.forEach(x => {

        if (x.status === "OFFER") {

            items.push({
                type: "offer",
                icon: "★",
                title: "Offer received",
                text:
                    `${safe(x.company)} • ${safe(x.role)}`,
                time: "Congratulations!",
                id: x.id
            });

        } else if (
            x.status === "INTERVIEW" &&
            x.interviewDate
        ) {

            let d =
                new Date(x.interviewDate);

            let diff =
                Math.ceil(
                    (d - now) /
                    86400000
                );


            if (diff < 0) {

                items.push({
                    type: "danger",
                    icon: "!",
                    title: "Interview date passed",
                    text:
                        `${safe(x.company)} • ${safe(x.role)}`,
                    time:
                        date(x.interviewDate),
                    id: x.id
                });

            } else if (diff === 0) {

                items.push({
                    type: "warning",
                    icon: "◉",
                    title: "Interview today",
                    text:
                        `${safe(x.company)} • ${safe(x.role)}`,
                    time: "Today",
                    id: x.id
                });

            } else if (diff <= 3) {

                items.push({
                    type: "warning",
                    icon: "◉",
                    title: "Interview coming soon",
                    text:
                        `${safe(x.company)} • ${safe(x.role)}`,
                    time:
                        diff === 1
                            ? "Tomorrow"
                            : `In ${diff} days`,
                    id: x.id
                });

            }

        } else if (
            x.status === "SAVED"
        ) {

            items.push({
                type: "",
                icon: "+",
                title: "Application needs action",
                text:
                    `${safe(x.company)} • ${safe(x.role)}`,
                time: "Move to Applied",
                id: x.id
            });
        }

    });


    if (!settings.notifications) {

        $("notification-count")
            .style.display = "none";

        $("notification-summary").textContent =
            "Notifications off";

        $("notification-list").innerHTML =
            `<div class="notification-empty">
                Notifications are currently turned off.
                <br><br>
                Enable them in Settings.
            </div>`;

        return;
    }


    items = items.slice(0, 12);


    $("notification-count").textContent =
        items.length;

    $("notification-count").style.display =
        items.length
            ? "grid"
            : "none";


    $("notification-summary").textContent =
        items.length
            ? `${items.length} update${items.length === 1 ? "" : "s"}`
            : "All caught up";


    $("notification-list").innerHTML =
        items.length
            ? items.map(x =>
                `<div
                    class="notification-item"
                    onclick="notificationOpen(${x.id})"
                >
                    <div class="notification-icon ${x.type}">
                        ${x.icon}
                    </div>

                    <div>
                        <b>${x.title}</b>
                        <p>${x.text}</p>
                        <small>${x.time}</small>
                    </div>
                </div>`
            ).join("")
            :
            `<div class="notification-empty">
                ✓ You are all caught up.
                <br><br>
                No important notifications right now.
            </div>`;
}


function notificationOpen(id) {

    $("notification-panel")
        .classList
        .remove("show");

    viewApplication(id);
}


/* =========================================================
   ACTION CENTER
   ========================================================= */

function actions() {

    let today = new Date();

    today.setHours(0, 0, 0, 0);


    let pending =
        applications.filter(
            x =>
                ["SAVED", "APPLIED"]
                    .includes(x.status)
        );


    let upcoming =
        applications.filter(
            x =>
                x.status === "INTERVIEW" &&
                x.interviewDate &&
                new Date(x.interviewDate) >= today
        );


    let a = [
        ...pending,
        ...upcoming.filter(
            x =>
                !pending.some(
                    p => p.id === x.id
                )
        )
    ];


    $("action-list").innerHTML =
        a.length
            ? a.slice(0, 6)
                .map(
                    x =>
                        `<div class="recent-row">

                            <div class="company-logo">
                                ${safe(
                                    (x.company || "?")[0]
                                ).toUpperCase()}
                            </div>

                            <div>
                                <b>${safe(x.company)}</b>

                                <small>
                                    ${safe(x.role)}
                                    •
                                    ${
                                        x.status === "INTERVIEW"
                                            ? "Interview " +
                                              date(x.interviewDate)
                                            : pretty(x.status)
                                    }
                                </small>
                            </div>

                            <button
                                class="text-btn"
                                onclick="viewApplication(${x.id})"
                            >
                                View
                            </button>

                        </div>`
                )
                .join("")
            :
            `<div class="empty">
                No applications need attention.
            </div>`;
}


/* =========================================================
   RECENT APPLICATIONS
   ========================================================= */

function recent() {

    let a =
        [...applications]
            .sort(
                (x, y) =>
                    new Date(y.appliedDate || 0) -
                    new Date(x.appliedDate || 0)
            )
            .slice(0, 5);


    $("recent-applications").innerHTML =
        a.length
            ? a.map(
                x =>
                    `<div class="recent-row">

                        <div class="company-logo mini">
                            ${safe(
                                (x.company || "?")[0]
                            ).toUpperCase()}
                        </div>

                        <div>
                            <b>${safe(x.company)}</b>
                            <small>${safe(x.role)}</small>
                        </div>

                        <span class="badge ${cls(x.status)}">
                            ${pretty(x.status)}
                        </span>

                    </div>`
            ).join("")
            :
            `<div class="empty">
                No applications yet.
                Add your first one.
            </div>`;
}


/* =========================================================
   INTERVIEWS
   ========================================================= */

function interviews() {

    let a =
        applications
            .filter(
                x =>
                    x.status === "INTERVIEW"
            )
            .sort(
                (x, y) =>
                    new Date(
                        x.interviewDate || "9999"
                    ) -
                    new Date(
                        y.interviewDate || "9999"
                    )
            );


    $("interview-list").innerHTML =
        a.length
            ? a.map(
                x =>
                    `<div class="interview-row">

                        <div class="date-box">
                            <b>
                                ${
                                    x.interviewDate
                                        ? new Date(
                                            x.interviewDate
                                          ).getDate()
                                        : "—"
                                }
                            </b>

                            <small>
                                ${
                                    x.interviewDate
                                        ? new Date(
                                            x.interviewDate
                                          ).toLocaleDateString(
                                            "en-IN",
                                            {
                                                month: "short"
                                            }
                                          )
                                        : ""
                                }
                            </small>
                        </div>

                        <div>
                            <b>${safe(x.company)}</b>
                            <small>${safe(x.role)}</small>
                        </div>

                        <span>
                            ${
                                x.interviewDate
                                    ? date(x.interviewDate)
                                    : "Date not set"
                            }
                        </span>

                    </div>`
            ).join("")
            :
            `<div class="empty">
                No interviews scheduled yet.
            </div>`;
}


/* =========================================================
   WORKFLOW
   ========================================================= */

function workflow(status) {

    let steps = [
        "SAVED",
        "APPLIED",
        "INTERVIEW"
    ];

    let current =
        steps.indexOf(status);


    if (
        status === "OFFER" ||
        status === "REJECTED"
    ) {
        current = 3;
    }


    return `
        <div class="workflow-track">

            ${steps.map(
                (s, i) =>
                    `<div
                        class="wf-step ${
                            i <= current
                                ? "done"
                                : ""
                        }"
                    >
                        <span>
                            ${
                                i < current
                                    ? "✓"
                                    : i + 1
                            }
                        </span>

                        <small>
                            ${pretty(s)}
                        </small>

                    </div>

                    <i
                        class="${
                            i < current
                                ? "active"
                                : ""
                        }"
                    ></i>`
            ).join("")}


            <div
                class="wf-step ${
                    status === "OFFER"
                        ? "offer-step"
                        : status === "REJECTED"
                            ? "reject-step"
                            : ""
                }"
            >

                <span>
                    ${
                        status === "OFFER"
                            ? "★"
                            : status === "REJECTED"
                                ? "×"
                                : "4"
                    }
                </span>

                <small>
                    ${
                        status === "REJECTED"
                            ? "Rejected"
                            : "Offer"
                    }
                </small>

            </div>

        </div>
    `;
}


/* =========================================================
   QUICK STATUS
   ========================================================= */

function quickStatus(id, status) {

    let x =
        applications.find(
            a => a.id == id
        );

    if (!x) return;


    if (status === "INTERVIEW") {

        let d =
            prompt(
                "Enter interview date (YYYY-MM-DD):",
                x.interviewDate ||
                new Date()
                    .toISOString()
                    .slice(0, 10)
            );

        if (!d) return;

        updateStatus(
            id,
            status,
            d
        );

    } else {

        updateStatus(
            id,
            status,
            null
        );
    }
}


async function updateStatus(
    id,
    status,
    interviewDate
) {

    let x =
        applications.find(
            a => a.id == id
        );

    if (!x) return;


    let body = {
        company: x.company,
        role: x.role,
        status,
        priority: x.priority,
        appliedDate: x.appliedDate || null,
        interviewDate:
            status === "INTERVIEW"
                ? interviewDate
                : null,
        notes: x.notes || ""
    };


    try {

        await request(
            "/" + id,
            {
                method: "PUT",
                body: JSON.stringify(body)
            }
        );


        await load();

        msg(
            `${x.company} moved to ${pretty(status)}.`
        );


    } catch (e) {

        msg(
            "Could not update status.",
            true
        );
    }
}


function quickButtons(x) {

    return `
        <div class="quick-status">

            <span>Quick status</span>

            ${
                [
                    "SAVED",
                    "APPLIED",
                    "INTERVIEW",
                    "OFFER",
                    "REJECTED"
                ]
                .map(
                    s =>
                        `<button
                            class="${
                                x.status === s
                                    ? "current "
                                    : ""
                            }q-${cls(s)}"
                            onclick="quickStatus(
                                ${x.id},
                                '${s}'
                            )"
                        >
                            ${pretty(s)}
                        </button>`
                )
                .join("")
            }

        </div>
    `;
}


/* =========================================================
   APPLICATION LIST
   ========================================================= */

function renderApplications() {

    let q =
        $("search-input")
            .value
            .toLowerCase()
            .trim();

    let s =
        $("status-filter").value;

    let p =
        $("priority-filter").value;

    let sort =
        $("sort-select").value;


    let a =
        applications.filter(
            x =>
                (
                    !q ||
                    `${x.company} ${x.role} ${x.notes || ""}`
                        .toLowerCase()
                        .includes(q)
                ) &&
                (!s || x.status === s) &&
                (!p || x.priority === p)
        );


    if (sort === "company") {

        a.sort(
            (x, y) =>
                String(x.company)
                    .localeCompare(
                        String(y.company)
                    )
        );

    } else if (sort === "oldest") {

        a.sort(
            (x, y) =>
                new Date(x.appliedDate || 0) -
                new Date(y.appliedDate || 0)
        );

    } else if (sort === "priority") {

        let v = {
            HIGH: 1,
            MEDIUM: 2,
            LOW: 3
        };

        a.sort(
            (x, y) =>
                (v[x.priority] || 9) -
                (v[y.priority] || 9)
        );

    } else {

        a.sort(
            (x, y) =>
                new Date(y.appliedDate || 0) -
                new Date(x.appliedDate || 0)
        );
    }


    $("results-count").textContent =
        a.length +
        " application" +
        (a.length === 1 ? "" : "s");


    $("application-list").innerHTML =
        a.length
            ? a.map(
                x =>
                    `<div class="app-card">

                        <div class="company-logo">
                            ${safe(
                                (x.company || "?")[0]
                            ).toUpperCase()}
                        </div>

                        <div class="app-main">

                            <div class="app-top">

                                <div>
                                    <h3>
                                        ${safe(x.company)}
                                    </h3>

                                    <p>
                                        ${safe(x.role)}
                                    </p>
                                </div>

                                <span
                                    class="badge ${cls(x.status)}"
                                >
                                    ${pretty(x.status)}
                                </span>

                            </div>


                            ${workflow(x.status)}

                            ${quickButtons(x)}


                            <div class="app-meta">

                                <span
                                    class="priority ${cls(x.priority)}"
                                >
                                    ${pretty(x.priority)}
                                    Priority
                                </span>

                                <span>
                                    Applied
                                    ${date(x.appliedDate)}
                                </span>

                            </div>


                            <div class="app-actions">

                                <button
                                    onclick="viewApplication(${x.id})"
                                >
                                    View
                                </button>

                                <button
                                    onclick="openEdit(${x.id})"
                                >
                                    Edit
                                </button>

                                <button
                                    class="danger"
                                    onclick="removeApplication(${x.id})"
                                >
                                    Delete
                                </button>

                            </div>

                        </div>

                    </div>`
            ).join("")
            :
            `<div class="empty">
                No applications match your filters.
            </div>`;
}


/* =========================================================
   RENDER
   ========================================================= */

function render() {

    metrics();
    recent();
    actions();
    interviews();
    notifications();
    renderApplications();
    updateProfileUI();
    applySettings();
    profileStats();
}


/* =========================================================
   LOAD APPLICATIONS
   ========================================================= */

async function load() {

    $("application-list").innerHTML =
        `<div class="empty">
            Loading applications...
        </div>`;


    try {

        applications =
            await request();

        applications =
            Array.isArray(applications)
                ? applications
                : [];

        render();


    } catch (e) {

        applications = [];

        render();

        if (e.message !== "Please login first") {

            msg(
                "Unable to load applications.",
                true
            );
        }
    }
}


/* =========================================================
   FILTERS
   ========================================================= */

function clearFilters() {

    $("search-input").value = "";
    $("top-search-input").value = "";
    $("status-filter").value = "";
    $("priority-filter").value = "";
    $("sort-select").value = "newest";

    renderApplications();
}


function syncSearch(v) {

    $("search-input").value = v;

    renderApplications();

    if (v) {
        scrollToSection(
            "applications"
        );
    }
}


/* =========================================================
   PROFILE MENU
   ========================================================= */

function toggleProfile() {

    $("profile-menu")
        .classList
        .toggle("show");
}


/* =========================================================
   APPLICATION FORM
   ========================================================= */

function openAdd() {

    editingId = null;

    $("form-title").textContent =
        "Add Application";

    $("application-form").reset();

    $("application-id").value = "";

    $("appliedDate").value =
        new Date()
            .toISOString()
            .slice(0, 10);

    $("priority").value =
        "MEDIUM";

    $("application-dialog")
        .showModal();
}


function openEdit(id) {

    let x =
        applications.find(
            a => a.id == id
        );

    if (!x) return;


    editingId = id;

    $("form-title").textContent =
        "Edit Application";

    $("application-id").value =
        x.id;

    $("company").value =
        x.company || "";

    $("role").value =
        x.role || "";

    $("status").value =
        x.status || "SAVED";

    $("priority").value =
        x.priority || "MEDIUM";

    $("appliedDate").value =
        x.appliedDate || "";

    $("interviewDate").value =
        x.interviewDate || "";

    $("notes").value =
        x.notes || "";


    $("application-dialog")
        .showModal();
}


function closeDialog() {

    $("application-dialog")
        .close();
}


/* =========================================================
   SAVE APPLICATION
   ========================================================= */

async function save(e) {

    e.preventDefault();


    let company =
        $("company")
            .value
            .trim();

    let role =
        $("role")
            .value
            .trim();

    let status =
        $("status").value;

    let priority =
        $("priority").value;

    let applied =
        $("appliedDate").value;

    let interview =
        $("interviewDate").value;


    if (!company || !role) {

        return msg(
            "Company and role are required.",
            true
        );
    }


    if (
        status === "INTERVIEW" &&
        !interview
    ) {

        return msg(
            "Add an interview date.",
            true
        );
    }


    if (
        applied &&
        new Date(applied) >
        new Date()
    ) {

        return msg(
            "Applied date cannot be in the future.",
            true
        );
    }


    let body = {

        company,
        role,
        status,
        priority,

        appliedDate:
            applied || null,

        interviewDate:
            status === "INTERVIEW"
                ? interview || null
                : null,

        notes:
            $("notes")
                .value
                .trim()
    };


    try {

        if (editingId) {

            await request(
                "/" + editingId,
                {
                    method: "PUT",
                    body: JSON.stringify(body)
                }
            );

        } else {

            await request(
                "",
                {
                    method: "POST",
                    body: JSON.stringify(body)
                }
            );
        }


        closeDialog();

        await load();

        msg(
            editingId
                ? "Application updated."
                : "Application added."
        );


    } catch (e) {

        msg(
            "Could not save application.",
            true
        );
    }
}


/* =========================================================
   DELETE APPLICATION
   ========================================================= */

async function removeApplication(id) {

    let x =
        applications.find(
            a => a.id == id
        );

    if (
        !x ||
        !confirm(
            `Delete ${x.company} application?`
        )
    ) {
        return;
    }


    try {

        await request(
            "/" + id,
            {
                method: "DELETE"
            }
        );

        await load();

        msg(
            "Application deleted."
        );


    } catch (e) {

        msg(
            "Could not delete application.",
            true
        );
    }
}


/* =========================================================
   VIEW APPLICATION
   ========================================================= */

function viewApplication(id) {

    let x =
        applications.find(
            a => a.id == id
        );

    if (!x) return;


    $("detail-company")
        .textContent =
        x.company;

    $("detail-role")
        .textContent =
        x.role;


    $("detail-body").innerHTML = `

        <div class="detail-grid">

            <span>
                Status
                <b class="${cls(x.status)}">
                    ${pretty(x.status)}
                </b>
            </span>

            <span>
                Priority
                <b>
                    ${pretty(x.priority)}
                </b>
            </span>

            <span>
                Applied Date
                <b>
                    ${date(x.appliedDate)}
                </b>
            </span>

            <span>
                Interview Date
                <b>
                    ${date(x.interviewDate)}
                </b>
            </span>

            <span class="full">
                Notes
                <b>
                    ${safe(x.notes) ||
                    "No notes added."}
                </b>
            </span>

        </div>

        ${workflow(x.status)}
    `;


    $("detail-edit").onclick = () => {

        $("details-dialog").close();

        openEdit(id);
    };


    $("details-dialog")
        .showModal();
}


/* =========================================================
   PROFILE
   ========================================================= */

function openProfile() {

    toggleProfile();

    updateProfileUI();

    profileStats();

    $("profile-dialog")
        .showModal();
}


function openSettings() {

    toggleProfile();

    $("settings-dialog")
        .showModal();

    applySettings();
}


function saveProfileForm() {

    let n =
        $("profile-name-input")
            .value
            .trim();


    if (!n) {

        return msg(
            "Name cannot be empty.",
            true
        );
    }


    profile.name = n;

    profile.role =
        $("profile-role-input")
            .value
            .trim() ||
        "Job Seeker";


    saveProfile();

    profileStats();

    $("profile-dialog")
        .close();

    msg(
        "Profile updated."
    );
}


function profileStats() {

    let t =
        applications.length;

    let i =
        applications.filter(
            x =>
                x.status === "INTERVIEW"
        ).length;

    let o =
        applications.filter(
            x =>
                x.status === "OFFER"
        ).length;

    let r =
        t
            ? Math.round(o / t * 100)
            : 0;


    if ($("p-total")) {
        $("p-total").textContent = t;
    }

    if ($("p-interviews")) {
        $("p-interviews").textContent = i;
    }

    if ($("p-offers")) {
        $("p-offers").textContent = o;
    }

    if ($("p-rate")) {
        $("p-rate").textContent =
            r + "%";
    }
}


/* =========================================================
   SETTINGS
   ========================================================= */

function saveSettingChanges() {

    settings.notifications =
        $("setting-notifications")
            .checked;

    settings.motion =
        $("setting-motion")
            .checked;

    settings.theme =
        $("setting-theme")
            .value;


    saveSettings();

    applySettings();

    notifications();

    $("settings-dialog")
        .close();

    msg(
        "Settings saved."
    );
}


/* =========================================================
   REAL LOGOUT
   ========================================================= */

async function fakeLogout() {

    toggleProfile();

    try {

        await authRequest(
            "/logout",
            {
                method: "POST"
            }
        );

        currentUser = null;

        applications = [];

        showAuth();


    } catch (e) {

        msg(
            "Logout failed.",
            true
        );
    }
}


/* =========================================================
   NAVIGATION
   ========================================================= */

function scrollToSection(id) {

    document
        .getElementById(id)
        ?.scrollIntoView({
            behavior: "smooth",
            block: "start"
        });


    document
        .querySelectorAll(".nav")
        .forEach(
            x =>
                x.classList.toggle(
                    "active",
                    x.dataset.target === id
                )
        );
}


/* =========================================================
   EVENT LISTENERS
   ========================================================= */

$("notification-btn").onclick = e => {

    $("notification-panel")
        .classList
        .toggle("show");

    $("profile-menu")
        .classList
        .remove("show");

    e.stopPropagation();
};


$("profile-btn").onclick = e => {

    toggleProfile();

    $("notification-panel")
        .classList
        .remove("show");

    e.stopPropagation();
};


document.addEventListener(
    "click",
    e => {

        if (
            !e.target.closest(
                ".top-actions"
            )
        ) {

            $("profile-menu")
                .classList
                .remove("show");

            $("notification-panel")
                .classList
                .remove("show");
        }
    }
);


$("profile-open")
    .onclick = openProfile;

$("settings-open")
    .onclick = openSettings;

$("logout-btn")
    .onclick = fakeLogout;

$("profile-save")
    .onclick = saveProfileForm;

$("profile-cancel")
    .onclick = () =>
        $("profile-dialog").close();

$("settings-save")
    .onclick = saveSettingChanges;

$("settings-cancel")
    .onclick = () =>
        $("settings-dialog").close();


$("application-form")
    .addEventListener(
        "submit",
        save
    );


$("status").addEventListener(
    "change",
    () => {

        if (
            $("status").value ===
            "INTERVIEW" &&
            !$("interviewDate").value
        ) {

            $("interviewDate").value =
                new Date()
                    .toISOString()
                    .slice(0, 10);
        }
    }
);


$("new-button")
    .onclick = openAdd;

$("hero-add")
    .onclick = openAdd;

$("close-dialog")
    .onclick = closeDialog;

$("cancel-dialog")
    .onclick = closeDialog;

$("close-details")
    .onclick = () =>
        $("details-dialog").close();

$("detail-close")
    .onclick = () =>
        $("details-dialog").close();


$("clear-filters")
    .onclick = clearFilters;

$("search-input").oninput =
    () =>
        renderApplications();

$("status-filter").onchange =
    () =>
        renderApplications();

$("priority-filter").onchange =
    () =>
        renderApplications();

$("sort-select").onchange =
    () =>
        renderApplications();

$("top-search-input").oninput =
    e =>
        syncSearch(e.target.value);


document
    .querySelectorAll(
        ".nav,[data-target]"
    )
    .forEach(
        b =>
            b.onclick =
                () =>
                    scrollToSection(
                        b.dataset.target
                    )
    );


$("profile-dialog")
    .addEventListener(
        "close",
        profileStats
    );


window.addEventListener(
    "keydown",
    e => {

        if (e.key === "Escape") {

            document
                .querySelectorAll(
                    "dialog[open]"
                )
                .forEach(
                    x => x.close()
                );

            $("profile-menu")
                .classList
                .remove("show");

            $("notification-panel")
                .classList
                .remove("show");
        }
    }
);


/* =========================================================
   START APPLICATION
   ========================================================= */

async function checkAuthentication() {

    authStyles();

    createAuthUI();


    try {

        let user =
            await authRequest("/me");

        setLoggedInUser(user);

        await load();


    } catch (e) {

        currentUser = null;

        showAuth();
    }
}


updateProfileUI();

applySettings();

checkAuthentication();