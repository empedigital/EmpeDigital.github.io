/* ============================================================
   eMPe DIGITAL — CLIENT DASHBOARD
   ============================================================ */

document.addEventListener("DOMContentLoaded", async () => {

    /* ========================================================
       ELEMENTS
       ======================================================== */

    const logoutBtn =
        document.getElementById("logoutBtn");

    const guestTableBody =
        document.getElementById("guestTableBody");

    const searchInput =
        document.getElementById("searchInput") ||
        document.getElementById("searchGuests");

    const attendanceFilter =
        document.getElementById("attendanceFilter");

    const totalGuests =
        document.getElementById("totalGuests");

    const confirmedGuests =
        document.getElementById("confirmedGuests") ||
        document.getElementById("attendingGuests");

    const declinedGuests =
        document.getElementById("declinedGuests") ||
        document.getElementById("notAttendingGuests");

    const totalPeople =
        document.getElementById("totalPeople");

    const visibleGuestCount =
        document.getElementById("visibleGuestCount");

    const emptyState =
        document.getElementById("emptyState");

    const eventTitle =
        document.getElementById("eventTitle");

    const eventDate =
        document.getElementById("eventDate");


    /* ========================================================
       STATE
       ======================================================== */

    let currentUser = null;
    let currentEvent = null;
    let guests = [];


    /* ========================================================
       AUTH — CURRENT USER
       ======================================================== */

    async function getCurrentUser() {

        const {
            data,
            error
        } = await supabaseClient.auth.getSession();


        if (error) {

            console.error(
                "SESSION ERROR:",
                error
            );

            window.location.replace(
                "./index.html"
            );

            return null;
        }


        if (!data.session) {

            window.location.replace(
                "./index.html"
            );

            return null;
        }


        currentUser =
            data.session.user;

        return currentUser;
    }


    /* ========================================================
       FIND EVENT FOR CURRENT USER
       ======================================================== */

    async function getClientEvent() {

        if (!currentUser) {
            return null;
        }


        /*
          First find which event belongs
          to the logged-in user.

          event_users:
              event_id
              user_id
        */

        const {
            data: eventUser,
            error: eventUserError
        } = await supabaseClient
            .from("event_users")
            .select("event_id")
            .eq(
                "user_id",
                currentUser.id
            )
            .limit(1)
            .maybeSingle();


        if (eventUserError) {

            console.error(
                "EVENT USER ERROR:",
                eventUserError
            );

            return null;
        }


        if (!eventUser) {

            console.error(
                "No event assigned to this user."
            );

            return null;
        }


        /*
          Now load the actual event.
        */

        const {
            data: event,
            error: eventError
        } = await supabaseClient
            .from("events")
            .select(
                "id, name, slug, date, created_at"
            )
            .eq(
                "id",
                eventUser.event_id
            )
            .single();


        if (eventError) {

            console.error(
                "EVENT ERROR:",
                eventError
            );

            return null;
        }


        currentEvent = event;

        return event;
    }


    /* ========================================================
       DISPLAY EVENT
       ======================================================== */

    function displayEvent() {

        if (!currentEvent) {
            return;
        }


        if (eventTitle) {

            eventTitle.textContent =
                currentEvent.name ||
                "Вашата покана";
        }


        if (eventDate) {

    if (currentEvent.date) {

        const date = new Date(
            currentEvent.date + "T12:00:00"
        );

        eventDate.textContent =
            date.toLocaleDateString(
                "mk-MK",
                {
                    day: "numeric",
                    month: "long",
                    year: "numeric"
                }
            );

    } else {

        eventDate.textContent = "";
    }
}
    }


    /* ========================================================
       LOAD GUESTS
       ======================================================== */

    async function loadGuests() {

        if (!currentEvent) {
            return;
        }


        if (guestTableBody) {

            guestTableBody.innerHTML = `
                <tr>
                    <td
                        colspan="5"
                        class="loading"
                    >
                        Се вчитуваат гостите...
                    </td>
                </tr>
            `;
        }


        const {
            data,
            error
        } = await supabaseClient
            .from("guests")
            .select(
                "id, event_id, name, guests_count, attendance, message, created_at"
            )
            .eq(
                "event_id",
                currentEvent.id
            )
            .order(
                "id",
                {
                    ascending: false
                }
            );


        if (error) {

            console.error(
                "GUESTS ERROR:",
                error
            );


            if (guestTableBody) {

                guestTableBody.innerHTML = `
                    <tr>
                        <td
                            colspan="5"
                            class="empty"
                        >
                            Не успеавме да ги вчитаме гостите.
                        </td>
                    </tr>
                `;
            }

            return;
        }


        guests = data || [];


        updateStats(guests);

        applyFilters();
    }


    /* ========================================================
       STATISTICS
       ======================================================== */

    function updateStats(list) {

        let confirmed = 0;
        let declined = 0;
        let people = 0;


        list.forEach(guest => {

            const attendance =
                String(
                    guest.attendance || ""
                )
                .toLowerCase()
                .trim();


            const number =
                parseInt(
                    guest.guests_count,
                    10
                ) || 1;


            if (
                attendance === "yes" ||
                attendance.includes("да")
            ) {

                confirmed++;

                people += number;

            } else if (
                attendance === "no" ||
                attendance.includes("не")
            ) {

                declined++;
            }
        });


        if (totalGuests) {

            totalGuests.textContent =
                list.length;
        }


        if (confirmedGuests) {

            confirmedGuests.textContent =
                confirmed;
        }


        if (declinedGuests) {

            declinedGuests.textContent =
                declined;
        }


        if (totalPeople) {

            totalPeople.textContent =
                people;
        }
    }


    /* ========================================================
       FILTERS
       ======================================================== */

    function applyFilters() {

        let filtered =
            [...guests];


        /* SEARCH */

        const query =
            searchInput
                ? searchInput.value
                    .trim()
                    .toLowerCase()
                : "";


        if (query) {

            filtered =
                filtered.filter(
                    guest => {

                        const name =
                            String(
                                guest.name || ""
                            )
                            .toLowerCase();


                        const message =
                            String(
                                guest.message || ""
                            )
                            .toLowerCase();


                        const attendance =
                            String(
                                guest.attendance || ""
                            )
                            .toLowerCase();


                        return (
                            name.includes(query) ||
                            message.includes(query) ||
                            attendance.includes(query)
                        );
                    }
                );
        }


        /* ATTENDANCE */

        if (attendanceFilter) {

            const filter =
                attendanceFilter.value;


            if (filter === "yes") {

                filtered =
                    filtered.filter(
                        guest =>
                            String(
                                guest.attendance || ""
                            )
                            .toLowerCase() === "yes"
                    );
            }


            if (filter === "no") {

                filtered =
                    filtered.filter(
                        guest =>
                            String(
                                guest.attendance || ""
                            )
                            .toLowerCase() === "no"
                    );
            }
        }


        renderGuests(filtered);
    }


    /* ========================================================
       RENDER GUESTS
       ======================================================== */

    function renderGuests(list) {

        if (!guestTableBody) {
            return;
        }


        if (visibleGuestCount) {

            visibleGuestCount.textContent =
                list.length;
        }


        if (!list.length) {

            guestTableBody.innerHTML = "";


            if (emptyState) {

                emptyState.classList.add(
                    "show"
                );
            }

            return;
        }


        if (emptyState) {

            emptyState.classList.remove(
                "show"
            );
        }


        guestTableBody.innerHTML = "";


        list.forEach(guest => {

            const row =
                document.createElement("tr");


            /* NAME */

            const nameCell =
                document.createElement("td");

            nameCell.textContent =
                guest.name || "—";


            /* ATTENDANCE */

            const attendanceCell =
                document.createElement("td");


            const attendance =
                String(
                    guest.attendance || ""
                )
                .toLowerCase()
                .trim();


            if (attendance === "yes") {

                attendanceCell.innerHTML = `
                    <span class="status attending">
                        Ќе присуствува
                    </span>
                `;

            } else {

                attendanceCell.innerHTML = `
                    <span class="status not-attending">
                        Нема да присуствува
                    </span>
                `;
            }


            /* NUMBER OF GUESTS */

            const guestsCell =
                document.createElement("td");

            guestsCell.textContent =
                guest.guests_count || "1";


            /* MESSAGE */

            const messageCell =
                document.createElement("td");

            messageCell.textContent =
                guest.message || "—";


            /* DATE */

            const dateCell =
                document.createElement("td");


            if (guest.created_at) {

                const date =
                    new Date(
                        guest.created_at
                    );


                if (
                    !isNaN(
                        date.getTime()
                    )
                ) {

                    dateCell.textContent =
                        date.toLocaleDateString(
                            "mk-MK",
                            {
                                day: "2-digit",
                                month: "2-digit",
                                year: "numeric"
                            }
                        );
                }

            } else {

                dateCell.textContent =
                    "—";
            }


            row.appendChild(nameCell);
            row.appendChild(attendanceCell);
            row.appendChild(guestsCell);
            row.appendChild(messageCell);
            row.appendChild(dateCell);


            guestTableBody.appendChild(row);
        });
    }


    /* ========================================================
       SEARCH
       ======================================================== */

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            applyFilters
        );
    }


    /* ========================================================
       ATTENDANCE FILTER
       ======================================================== */

    if (attendanceFilter) {

        attendanceFilter.addEventListener(
            "change",
            applyFilters
        );
    }


    /* ========================================================
       LOGOUT
       ======================================================== */

    async function logout() {

        if (!logoutBtn) {
            return;
        }


        logoutBtn.disabled = true;

        logoutBtn.textContent =
            "Одјавување...";


        const {
            error
        } = await supabaseClient.auth.signOut();


        if (error) {

            console.error(
                "LOGOUT ERROR:",
                error
            );


            alert(
                "Не успеавме да ве одјавиме."
            );


            logoutBtn.disabled =
                false;

            logoutBtn.textContent =
                "Одјави се";

            return;
        }


        window.location.replace(
            "./index.html"
        );
    }


    if (logoutBtn) {

        logoutBtn.addEventListener(
            "click",
            logout
        );
    }


    /* ========================================================
       REALTIME RSVP
       ======================================================== */

    function subscribeToGuests() {

        if (!currentEvent) {
            return;
        }


        supabaseClient
            .channel(
                `event-${currentEvent.id}-guests`
            )
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "guests",
                    filter:
                        `event_id=eq.${currentEvent.id}`
                },
                () => {

                    loadGuests();
                }
            )
            .subscribe();
    }


    /* ========================================================
       START DASHBOARD
       ======================================================== */

    currentUser =
        await getCurrentUser();


    if (!currentUser) {
        return;
    }


    currentEvent =
        await getClientEvent();


    if (!currentEvent) {

        if (guestTableBody) {

            guestTableBody.innerHTML = `
                <tr>
                    <td
                        colspan="5"
                        class="empty"
                    >
                        Нема пронајдена покана за овој корисник.
                    </td>
                </tr>
            `;
        }

        return;
    }


    displayEvent();

    await loadGuests();

    subscribeToGuests();

});