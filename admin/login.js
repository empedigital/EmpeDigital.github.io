/* =====================================================
   eMPe DIGITAL — CLIENT LOGIN
===================================================== */

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginButtonText = document.getElementById("loginButtonText");
const loginError = document.getElementById("loginError");
const passwordInput = document.getElementById("password");
const showPassword = document.getElementById("showPassword");


/* =====================================================
   CHECK EXISTING SESSION
===================================================== */

async function checkExistingSession() {

    const {
        data,
        error
    } = await supabaseClient.auth.getSession();

    if (error) {
        console.error("SESSION ERROR:", error);
        return;
    }

    if (data.session) {

        window.location.replace("./dashboard.html");

    }
}

checkExistingSession();


/* =====================================================
   SHOW / HIDE PASSWORD
===================================================== */

if (showPassword && passwordInput) {

    showPassword.addEventListener("click", () => {

        if (passwordInput.type === "password") {

            passwordInput.type = "text";
            showPassword.textContent = "◌";

        } else {

            passwordInput.type = "password";
            showPassword.textContent = "◉";

        }

    });

}


/* =====================================================
   LOGIN BUTTON STATE
===================================================== */

function setLoading(isLoading) {

    if (loginButton) {

        loginButton.classList.toggle(
            "loading",
            isLoading
        );

        loginButton.disabled = isLoading;

    }

    if (loginButtonText) {

        loginButtonText.textContent =
            isLoading
                ? "Се најавувате..."
                : "Најави се";

    }

}


/* =====================================================
   ERROR MESSAGE
===================================================== */

function showError(message) {

    if (!loginError) {

        console.error("LOGIN ERROR:", message);
        return;

    }

    loginError.textContent = message;
    loginError.hidden = false;

}


/* =====================================================
   LOGIN
===================================================== */

if (!loginForm) {

    console.error(
        "LOGIN ERROR: #loginForm не постои во index.html"
    );

} else {

    loginForm.addEventListener(
        "submit",
        async (event) => {

            event.preventDefault();

            if (loginError) {
                loginError.hidden = true;
                loginError.textContent = "";
            }


            /* -------------------------
               GET VALUES
            ------------------------- */

            const emailInput =
                document.getElementById("email");

            const email =
                emailInput
                    ? emailInput.value.trim()
                    : "";

            const password =
                passwordInput
                    ? passwordInput.value
                    : "";


            /* -------------------------
               VALIDATION
            ------------------------- */

            if (!email || !password) {

                showError(
                    "Внесете e-mail и лозинка."
                );

                return;

            }


            /* -------------------------
               LOADING
            ------------------------- */

            setLoading(true);


            /* -------------------------
               SUPABASE LOGIN
            ------------------------- */

            const {
                data,
                error
            } = await supabaseClient.auth.signInWithPassword({

                email: email,
                password: password

            });


            /* -------------------------
               LOGIN ERROR
            ------------------------- */

            if (error) {

                console.error(
                    "SUPABASE LOGIN ERROR:",
                    error
                );

                showError(
                    "E-mail адресата или лозинката не се точни."
                );

                setLoading(false);

                return;

            }


            /* -------------------------
               SUCCESS
            ------------------------- */

            if (!data || !data.session) {

                console.error(
                    "LOGIN ERROR: No session returned.",
                    data
                );

                showError(
                    "Не успеавме да ја креираме сесијата."
                );

                setLoading(false);

                return;

            }


            console.log(
                "LOGIN SUCCESS:",
                data.user
            );


            if (loginButtonText) {

                loginButtonText.textContent =
                    "Добредојдовте";

            }


            /* -------------------------
               GO TO DASHBOARD
            ------------------------- */

            setTimeout(() => {

                window.location.replace(
                    "./dashboard.html"
                );

            }, 350);

        }
    );

}