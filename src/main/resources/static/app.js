async function removeApplication(id) {

    let x = applications.find(a => a.id == id);

    if (!x || !confirm(`Delete ${x.company} application?`)) {
        return;
    }

    try {

        await request("/" + id, { method: "DELETE" });
        applications = applications.filter(a => a.id != id);
        render();
        msg("Application deleted.");

    } catch (e) {

        msg(e.message || "Could not delete application.", true);
    }
}async function save(e) {

    e.preventDefault();

    let company = $("company").value.trim();
    let role = $("role").value.trim();
    let status = $("status").value;
    let priority = $("priority").value;
    let applied = $("appliedDate").value;
    let interview = $("interviewDate").value;

    if (!company || !role) {
        return msg("Company and role are required.", true);
    }

    if (status === "INTERVIEW" && !interview) {
        return msg("Add an interview date.", true);
    }

    if (applied && new Date(applied) > new Date()) {
        return msg("Applied date cannot be in the future.", true);
    }

    let body = {
        company,
        role,
        status,
        priority,
        appliedDate: applied || null,
        interviewDate: status === "INTERVIEW" ? interview || null : null,
        notes: $("notes").value.trim()
    };

    const submit = e.submitter;
    if (submit) {
        submit.disabled = true;
        submit.textContent = editingId ? "Saving changes…" : "Adding application…";
    }

    const wasEditing = editingId;

    try {

        const result = await request(wasEditing ? "/" + wasEditing : "", {
            method: wasEditing ? "PUT" : "POST",
            body: JSON.stringify(body)
        });

        if (wasEditing) {
            const index = applications.findIndex(a => a.id == wasEditing);
            if (index >= 0) applications[index] = result;
        } else {
            applications.unshift(result);
        }

        closeDialog();
        render();
        msg(wasEditing ? "Application updated." : "Application added.");

    } catch (e) {

        msg(e.message || "Could not save application.", true);

    } finally {

        if (submit) {
            submit.disabled = false;
            submit.textContent = "Save Application";
        }
    }
}async function load(showLoader = false) {

    if (showLoader) {
        $("application-list").innerHTML =
            `<div class="loading-state"><span></span> Loading your applications…</div>`;
    }

    try {

        const data = await request();
        applications = Array.isArray(data) ? data : [];
        render();

    } catch (e) {

        if (e.message === "Please login first") {
            applications = [];
            render();
            return;
        }

        msg(e.message || "Unable to load applications.", true);
        render();
    }
}const API = "/api/applications";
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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opt.timeout || 15000);
    let r;

    try {
        r = await fetch(API + url, {
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json",
                ...(opt.headers || {})
            },
            ...opt,
            signal: controller.signal
        });
    } catch (error) {
        if (error.name === "AbortError") {
            throw Error("The server took too long to respond. Please try again.");
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }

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

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opt.timeout || 20000);
    let r;

    try {
        r = await fetch(AUTH + url, {
            credentials: "same-origin",
            headers: {
                "Content-Type": "application/json"
            },
            ...opt,
            signal: controller.signal
        });
    } catch (error) {
        if (error.name === "AbortError") {
            throw Error("The server is waking up. Please try again.");
        }
        throw error;
    } finally {
        clearTimeout(timer);
    }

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

    let username = $("login-username").value.trim();
    let password = $("login-password").value;
    let button = e.submitter || $("login-form").querySelector(".auth-button");

    $("login-error").textContent = "";
    button.disabled = true;
    button.textContent = "Signing in…";

    try {

        let user = await authRequest("/login", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });

        setLoggedInUser(user);
        await load(true);

    } catch (error) {

        $("login-error").textContent =
            error.message || "Invalid username or password.";

    } finally {

        button.disabled = false;
        button.textContent = "Login to JobFlow";
    }
}


/* =========================================================
   REGISTER
   ========================================================= */

async function registerUser(e) {

    e.preventDefault();

    let username = $("register-username").value.trim();
    let password = $("register-password").value;
    let confirm = $("register-confirm").value;
    let button = e.submitter || $("register-form").querySelector(".auth-button");

    $("register-error").textContent = "";

    if (!username) {
        $("register-error").textContent = "Username is required.";
        return;
    }

    if (password !== confirm) {
        $("register-error").textContent = "Passwords do not match.";
        return;
    }

    if (password.length < 6) {
        $("register-error").textContent = "Password must be at least 6 characters.";
        return;
    }

    button.disabled = true;
    button.textContent = "Creating account…";

    try {

        let user = await authRequest("/register", {
            method: "POST",
            body: JSON.stringify({ username, password })
        });

        setLoggedInUser(user);
        await load(true);

    } catch (error) {

        $("register-error").textContent =
            error.message || "Could not create account.";

    } finally {

        button.disabled = false;
        button.textContent = "Create JobFlow Account";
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


async function updateStatus(id, status, interviewDate) {

    let x = applications.find(a => a.id == id);
    if (!x) return;

    let body = {
        company: x.company,
        role: x.role,
        status,
        priority: x.priority,
        appliedDate: x.appliedDate || null,
        interviewDate: status === "INTERVIEW" ? interviewDate : null,
        notes: x.notes || ""
    };

    try {

        const updated = await request("/" + id, {
            method: "PUT",
            body: JSON.stringify(body)
        });

        const index = applications.findIndex(a => a.id == id);
        if (index >= 0) applications[index] = updated;

        render();
        msg(`${x.company} moved to ${pretty(status)}.`);

    } catch (e) {

        msg(e.message || "Could not update status.", true);
    }
};
/* JOBFLOW RUNTIME FIX */
(function(){
"use strict";
function bootStyles(){
 if(document.getElementById("jobflow-runtime-fix"))return;
 const s=document.createElement("style");s.id="jobflow-runtime-fix";
 s.textContent=".page-section{display:none}.page-section#dashboard{display:block}.js-click{cursor:pointer}";
 document.head.appendChild(s);
}
function showPage(target){
 document.querySelectorAll(".page-section").forEach(x=>x.style.display=x.id===target?"block":"none");
 document.querySelectorAll(".nav[data-target]").forEach(x=>x.classList.toggle("active",x.dataset.target===target));
 if(target==="applications")renderApplications();
 window.scrollTo({top:0,behavior:"smooth"});
}
function openApplicationDialog(item){
 const d=$("application-dialog");if(!d)return;
 editingId=item?item.id:null;
 $("form-title").textContent=item?"Edit Application":"Add Application";
 $("company").value=item?.company||"";$("role").value=item?.role||"";
 $("status").value=item?.status||"SAVED";$("priority").value=item?.priority||"MEDIUM";
 $("appliedDate").value=item?.appliedDate?String(item.appliedDate).slice(0,10):new Date().toISOString().slice(0,10);
 $("interviewDate").value=item?.interviewDate?String(item.interviewDate).slice(0,10):"";
 $("notes").value=item?.notes||"";
 if(d.showModal)d.showModal();else d.setAttribute("open","");
}
function closeApplicationDialog(){const d=$("application-dialog");if(d?.open)d.close();editingId=null}
function renderApplications(){
 const list=$("application-list");if(!list)return;
 const search=($("search-input")?.value||"").trim().toLowerCase();
 const status=$("status-filter")?.value||"";const priority=$("priority-filter")?.value||"";
 const sort=$("sort-select")?.value||"newest";
 let data=applications.filter(a=>(!search||(a.company+" "+a.role).toLowerCase().includes(search))&&(!status||a.status===status)&&(!priority||a.priority===priority));
 data.sort((a,b)=>{
  if(sort==="company")return String(a.company).localeCompare(String(b.company));
  if(sort==="priority")return String(a.priority).localeCompare(String(b.priority));
  const ad=new Date(a.appliedDate||a.createdAt||0).getTime(),bd=new Date(b.appliedDate||b.createdAt||0).getTime();
  return sort==="oldest"?ad-bd:bd-ad;
 });
 $("results-count").textContent=data.length+(data.length===1?" application":" applications");
 if(!data.length){list.innerHTML='<div class="empty">No applications found.<br>Add your first application.</div>';return}
 list.innerHTML=data.map(a=>{
  const company=safe(a.company),role=safe(a.role),st=pretty(a.status),pr=pretty(a.priority);
  return '<article class="app-card"><div class="company-logo">'+safe((a.company||"?")[0]).toUpperCase()+'</div><div class="app-main">'+
   '<div class="app-top"><div><h3>'+company+'</h3><p>'+role+'</p></div><span class="badge '+cls(a.status)+'">'+st+'</span></div>'+
   '<div class="app-meta"><span>Priority: <b class="priority '+cls(a.priority)+'">'+pr+'</b></span><span>Applied: '+(a.appliedDate?date(a.appliedDate):"Not set")+'</span>'+(a.interviewDate?'<span>Interview: '+date(a.interviewDate)+'</span>':"")+'</div>'+
   workflow(a.status)+
   '<div class="quick-status"><span>Move to:</span>'+
   '<button data-action="status" data-id="'+a.id+'" data-status="SAVED">Saved</button>'+
   '<button data-action="status" data-id="'+a.id+'" data-status="APPLIED">Applied</button>'+
   '<button data-action="status" data-id="'+a.id+'" data-status="INTERVIEW">Interview</button>'+
   '<button data-action="status" data-id="'+a.id+'" data-status="OFFER" class="q-offer">Offer</button>'+
   '<button data-action="status" data-id="'+a.id+'" data-status="REJECTED" class="q-rejected">Rejected</button></div>'+
   '<div class="app-actions"><button data-action="edit" data-id="'+a.id+'">Edit</button><button data-action="delete" data-id="'+a.id+'" class="danger">Delete</button></div>'+
   '</div></article>';
 }).join("");
}
function renderAll(){
 if(typeof metrics==="function")metrics();
 if(typeof recent==="function")recent();
 if(typeof actions==="function")actions();
 if(typeof interviews==="function")interviews();
 if(typeof notifications==="function")notifications();
 if(typeof updateChart==="function")updateChart();
 renderApplications();
}
async function startup(){
 bootStyles();
 setupDetailDialog();
 document.querySelectorAll(".nav[data-target]").forEach(btn=>btn.addEventListener("click",()=>{
 const target=btn.dataset.target;
 if(target==="dashboard"||target==="applications"){showPage(target);return;}
 showPage("dashboard");
 const section=$(target);
 if(section) setTimeout(()=>section.scrollIntoView({behavior:"smooth",block:"start"}),50);
}));
 $("hero-add")?.addEventListener("click",()=>openApplicationDialog());
 $("new-button")?.addEventListener("click",()=>openApplicationDialog());
 $("close-dialog")?.addEventListener("click",closeApplicationDialog);
 $("cancel-dialog")?.addEventListener("click",closeApplicationDialog);
 $("application-form")?.addEventListener("submit",save);
 $("search-input")?.addEventListener("input",renderApplications);
 $("status-filter")?.addEventListener("change",renderApplications);
 $("priority-filter")?.addEventListener("change",renderApplications);
 $("sort-select")?.addEventListener("change",renderApplications);
 $("clear-filters")?.addEventListener("click",()=>{$("search-input").value="";$("status-filter").value="";$("priority-filter").value="";$("sort-select").value="newest";renderApplications()});
 $("top-search-input")?.addEventListener("input",e=>{$("search-input").value=e.target.value;showPage("applications");renderApplications()});
 $("notification-btn")?.addEventListener("click",()=>{
 const panel=$("notification-panel");
 if(panel) panel.classList.toggle("show");
});
 $("profile-btn")?.addEventListener("click",()=> $("profile-menu")?.classList.toggle("show"));
 $("profile-open")?.addEventListener("click",()=>{$("profile-menu")?.classList.remove("show");$("profile-dialog")?.showModal();if(typeof updateProfileUI==="function")updateProfileUI()});
 $("settings-open")?.addEventListener("click",()=>{$("profile-menu")?.classList.remove("show");$("settings-dialog")?.showModal()});
 $("logout-btn")?.addEventListener("click",async()=>{try{await authRequest("/logout",{method:"POST"})}catch(e){}currentUser=null;applications=[];showAuth()});
 $("profile-cancel")?.addEventListener("click",()=>$("profile-dialog")?.close());
 $("profile-save")?.addEventListener("click",()=>{
 profile.name=$("profile-name-input")?.value.trim()||profile.name;
 profile.role=$("profile-role-input")?.value.trim()||profile.role;
 saveProfile();
 $("profile-dialog")?.close();
});
 $("settings-cancel")?.addEventListener("click",()=>$("settings-dialog")?.close());
 $("settings-save")?.addEventListener("click",()=>{
 saveSettings();
 $("settings-dialog")?.close();
});
 $("application-list")?.addEventListener("click",async e=>{
  const b=e.target.closest("[data-action]");if(!b)return;
  const item=applications.find(a=>String(a.id)===String(b.dataset.id));if(!item)return;
  if(b.dataset.action==="edit")openApplicationDialog(item);
  else if(b.dataset.action==="delete")await removeApplication(item.id);
  else if(b.dataset.action==="status"){
   if(b.dataset.status==="INTERVIEW")quickStatus(item.id,"INTERVIEW");else await updateStatus(item.id,b.dataset.status,null);
  }
 });
 document.querySelectorAll(".text-btn[data-target]").forEach(b=>b.addEventListener("click",()=>{
 const target=b.dataset.target;
 if(target==="applications") showPage("applications");
 else showPage("dashboard");
}));
 try{
  const user=await authRequest("/me",{method:"GET",timeout:12000});
  setLoggedInUser(user);await load(true);renderAll();
 }catch(e){currentUser=null;showAuth()}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",startup);else startup();
})();
/* JOBFLOW CORE RENDER FIX */
function render() {
    if (typeof metrics === "function") metrics();
    if (typeof recent === "function") recent();
    if (typeof actions === "function") actions();
    if (typeof interviews === "function") interviews();
    if (typeof notifications === "function") notifications();
    if (typeof updateChart === "function") updateChart();
    if (typeof renderApplications === "function") renderApplications();
}

function closeDialog() {
    const dialog = $("application-dialog");
    if (dialog?.open) dialog.close();
    editingId = null;
}

function profileStats() {
    const total = applications.length;
    const interviewCount = applications.filter(x => x.status === "INTERVIEW").length;
    const offerCount = applications.filter(x => x.status === "OFFER").length;
    const rate = total ? Math.round((offerCount / total) * 100) : 0;

    $("p-total") && ($("p-total").textContent = total);
    $("p-interviews") && ($("p-interviews").textContent = interviewCount);
    $("p-offers") && ($("p-offers").textContent = offerCount);
    $("p-rate") && ($("p-rate").textContent = rate + "%");
}

function viewApplication(id) {
    const item = applications.find(x => String(x.id) === String(id));
    if (!item) return;

    showPage("applications");

    const company = $("detail-company");
    const role = $("detail-role");
    const body = $("detail-body");

    if (company) company.textContent = item.company || "Company";
    if (role) role.textContent = item.role || "Role";

    if (body) {
        body.innerHTML =
            '<div class="detail-grid">' +
            '<p><b>Status</b><span>' + safe(pretty(item.status)) + '</span></p>' +
            '<p><b>Priority</b><span>' + safe(pretty(item.priority)) + '</span></p>' +
            '<p><b>Applied</b><span>' + safe(date(item.appliedDate)) + '</span></p>' +
            '<p><b>Interview</b><span>' + safe(item.interviewDate ? date(item.interviewDate) : "Not scheduled") + '</span></p>' +
            '<p class="detail-full"><b>Notes</b><span>' + safe(item.notes || "No notes") + '</span></p>' +
            '</div>';
    }

    $("details-dialog")?.showModal();
}

function setupDetailDialog() {
    $("close-details")?.addEventListener("click", () => $("details-dialog")?.close());
    $("detail-close")?.addEventListener("click", () => $("details-dialog")?.close());
    $("detail-edit")?.addEventListener("click", () => {
        const company = $("detail-company")?.textContent;
        const role = $("detail-role")?.textContent;
        const item = applications.find(x => x.company === company && x.role === role);
        $("details-dialog")?.close();
        if (item) openApplicationDialog(item);
    });
}
