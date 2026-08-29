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

    const downloadPdfBtn =
        document.getElementById("downloadPdfBtn");

    const downloadExcelBtn =
        document.getElementById("downloadExcelBtn");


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
       EXPORT HELPERS
       ======================================================== */

    function normalizeAttendance(value) {

        const attendance =
            String(value || "")
                .toLowerCase()
                .trim();

        if (
            attendance === "yes" ||
            attendance.includes("да")
        ) {
            return "yes";
        }

        if (
            attendance === "no" ||
            attendance.includes("не")
        ) {
            return "no";
        }

        return attendance;
    }


    function attendanceLabel(value) {

        return normalizeAttendance(value) === "yes"
            ? "Ќе присуствува"
            : "Нема да присуствува";
    }


    function guestCountValue(guest) {

        return (
            parseInt(
                guest.guests_count,
                10
            ) || 1
        );
    }


    function formatGuestDate(value) {

        if (!value) {
            return "—";
        }

        const date =
            new Date(value);

        if (
            isNaN(
                date.getTime()
            )
        ) {
            return "—";
        }

        return date.toLocaleDateString(
            "mk-MK",
            {
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
            }
        );
    }


    function getExportStats() {

        let confirmed = 0;
        let declined = 0;
        let people = 0;

        guests.forEach(guest => {

            const attendance =
                normalizeAttendance(
                    guest.attendance
                );

            if (attendance === "yes") {

                confirmed++;

                people +=
                    guestCountValue(
                        guest
                    );

            } else if (
                attendance === "no"
            ) {

                declined++;
            }
        });

        return {
            responses: guests.length,
            confirmed,
            declined,
            people
        };
    }


    function safeFileName(value) {

        return String(
            value || "event"
        )
        .normalize("NFKD")
        .replace(
            /[^\p{L}\p{N}\-_]+/gu,
            "-"
        )
        .replace(
            /-+/g,
            "-"
        )
        .replace(
            /^-|-$|^\s+|\s+$/g,
            ""
        )
        .toLowerCase() || "event";
    }


    function escapeHtml(value) {

        return String(
            value ?? ""
        )
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }


    function buildPdfReport() {

        const stats =
            getExportStats();

        const report =
            document.createElement(
                "section"
            );

        report.className =
            "pdf-export-report";

        const eventName =
            currentEvent?.name ||
            "Вашиот настан";

        const eventDateText =
            currentEvent?.date
                ? new Date(
                    currentEvent.date +
                    "T12:00:00"
                )
                .toLocaleDateString(
                    "mk-MK",
                    {
                        day: "numeric",
                        month: "long",
                        year: "numeric"
                    }
                )
                : "";

        const generatedAt =
            new Date()
                .toLocaleString(
                    "mk-MK",
                    {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                    }
                );

        const rows =
            guests.length
                ? guests
                    .map(
                        (guest, index) => {

                            const attendance =
                                normalizeAttendance(
                                    guest.attendance
                                );

                            const statusClass =
                                attendance === "yes"
                                    ? "pdf-status-yes"
                                    : "pdf-status-no";

                            return `
                                <tr>
                                    <td style="width:5%">
                                        ${index + 1}
                                    </td>

                                    <td style="width:22%">
                                        ${escapeHtml(
                                            guest.name || "—"
                                        )}
                                    </td>

                                    <td
                                        class="${statusClass}"
                                        style="width:18%"
                                    >
                                        ${escapeHtml(
                                            attendanceLabel(
                                                guest.attendance
                                            )
                                        )}
                                    </td>

                                    <td style="width:9%">
                                        ${guestCountValue(
                                            guest
                                        )}
                                    </td>

                                    <td style="width:31%">
                                        ${escapeHtml(
                                            guest.message || "—"
                                        )}
                                    </td>

                                    <td style="width:15%">
                                        ${formatGuestDate(
                                            guest.created_at
                                        )}
                                    </td>
                                </tr>
                            `;
                        }
                    )
                    .join("")
                : `
                    <tr>
                        <td
                            colspan="6"
                            style="
                                padding: 28px 8px;
                                text-align:center;
                                color:#8a7c7e;
                            "
                        >
                            Сè уште нема RSVP одговори.
                        </td>
                    </tr>
                `;

        report.innerHTML = `
            <div class="pdf-brand">

                <div>
                    <div class="pdf-brand-name">
                        eMPe DIGITAL
                    </div>

                    <div class="pdf-brand-subtitle">
                        DIGITAL INVITATIONS
                    </div>
                </div>

                <div class="pdf-generated">
                    Извештај генериран<br>
                    ${escapeHtml(generatedAt)}
                </div>

            </div>


            <div class="pdf-report-head">

                <span class="pdf-report-eyebrow">
                    RSVP · ЛИСТА НА ГОСТИ
                </span>

                <h1>
                    ${escapeHtml(eventName)}
                </h1>

                <div class="pdf-report-date">
                    ${escapeHtml(eventDateText)}
                </div>

            </div>


            <div class="pdf-summary">

                <div class="pdf-summary-card">
                    <strong>
                        ${stats.responses}
                    </strong>

                    <span>
                        ВКУПНО ОДГОВОРИ
                    </span>
                </div>

                <div class="pdf-summary-card">
                    <strong>
                        ${stats.confirmed}
                    </strong>

                    <span>
                        ПОТВРДЕНИ
                    </span>
                </div>

                <div class="pdf-summary-card">
                    <strong>
                        ${stats.declined}
                    </strong>

                    <span>
                        НЕ ДОАЃААТ
                    </span>
                </div>

                <div class="pdf-summary-card">
                    <strong>
                        ${stats.people}
                    </strong>

                    <span>
                        ВКУПНО ГОСТИ
                    </span>
                </div>

            </div>


            <h2 class="pdf-list-title">
                Цела листа
            </h2>

            <table class="pdf-table">

                <thead>
                    <tr>
                        <th>#</th>
                        <th>ГОСТИН</th>
                        <th>ПРИСУСТВО</th>
                        <th>ГОСТИ</th>
                        <th>ПОРАКА</th>
                        <th>ДАТУМ</th>
                    </tr>
                </thead>

                <tbody>
                    ${rows}
                </tbody>

            </table>


            <div class="pdf-footer-note">
                Generated by eMPe Digital · Client Panel
            </div>
        `;

        return report;
    }


    async function downloadPdf() {

        if (!currentEvent) {
            return;
        }

        const originalText =
            downloadPdfBtn
                ? downloadPdfBtn.innerHTML
                : "";

        if (downloadPdfBtn) {
            downloadPdfBtn.disabled = true;
            downloadPdfBtn.innerHTML = `
                <span class="export-icon">…</span>
                <span>СЕ ПОДГОТВУВА PDF</span>
            `;
        }

        try {

            const stats = getExportStats();

            const eventName =
                currentEvent.name ||
                "Вашиот настан";

            const eventDateText =
                currentEvent.date
                    ? new Date(
                        currentEvent.date + "T12:00:00"
                    ).toLocaleDateString(
                        "mk-MK",
                        {
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                        }
                    )
                    : "";

            const generatedAt =
                new Date().toLocaleString(
                    "mk-MK",
                    {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit"
                    }
                );

            const rows =
                guests.length
                    ? guests.map(
                        (guest, index) => {

                            const attendance =
                                normalizeAttendance(
                                    guest.attendance
                                );

                            const statusClass =
                                attendance === "yes"
                                    ? "yes"
                                    : "no";

                            return `
                                <tr>
                                    <td>${index + 1}</td>
                                    <td class="guest-name">
                                        ${escapeHtml(
                                            guest.name || "—"
                                        )}
                                    </td>
                                    <td class="${statusClass}">
                                        ${escapeHtml(
                                            attendanceLabel(
                                                guest.attendance
                                            )
                                        )}
                                    </td>
                                    <td class="center">
                                        ${guestCountValue(
                                            guest
                                        )}
                                    </td>
                                    <td>
                                        ${escapeHtml(
                                            guest.message || "—"
                                        )}
                                    </td>
                                    <td>
                                        ${formatGuestDate(
                                            guest.created_at
                                        )}
                                    </td>
                                </tr>
                            `;
                        }
                    ).join("")
                    : `
                        <tr>
                            <td colspan="6" class="empty-row">
                                Сè уште нема RSVP одговори.
                            </td>
                        </tr>
                    `;

            const reportHtml = `
<!DOCTYPE html>
<html lang="mk">
<head>
<meta charset="UTF-8">
<title>${escapeHtml(eventName)} — Листа на гости</title>

<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">

<style>
    @page {
        size: A4 portrait;
        margin: 14mm 12mm 15mm;
    }

    * {
        box-sizing: border-box;
    }

    html,
    body {
        margin: 0;
        padding: 0;
        background: white;
        color: #382c2e;
        font-family: "Inter", Arial, sans-serif;
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }

    .report {
        width: 100%;
    }

    .brand {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 16px;
        border-bottom: 1px solid rgba(107,31,43,.16);
    }

    .brand-name {
        color: #6b1f2b;
        font-family: "Cormorant Garamond", Georgia, serif;
        font-size: 22px;
        letter-spacing: 3px;
        font-weight: 600;
    }

    .brand-sub {
        margin-top: 3px;
        color: #b18a45;
        font-size: 7px;
        letter-spacing: 2.5px;
    }

    .generated {
        text-align: right;
        color: #8a7c7e;
        font-size: 8px;
        line-height: 1.55;
    }

    .heading {
        padding: 23px 0 18px;
    }

    .eyebrow {
        color: #b18a45;
        font-size: 7px;
        letter-spacing: 2.3px;
        font-weight: 600;
    }

    h1 {
        margin: 6px 0 4px;
        color: #6b1f2b;
        font-family: "Cormorant Garamond", Georgia, serif;
        font-size: 34px;
        line-height: 1;
        font-weight: 500;
    }

    .event-date {
        color: #8a7c7e;
        font-size: 9px;
    }

    .summary {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 7px;
        margin-bottom: 22px;
    }

    .stat {
        padding: 10px 9px;
        border: 1px solid rgba(107,31,43,.13);
        background: #fbfaf6;
    }

    .stat strong {
        display: block;
        color: #6b1f2b;
        font-family: "Cormorant Garamond", Georgia, serif;
        font-size: 23px;
        line-height: 1;
        font-weight: 600;
    }

    .stat span {
        display: block;
        margin-top: 5px;
        color: #8a7c7e;
        font-size: 6px;
        letter-spacing: .8px;
    }

    h2 {
        margin: 0 0 9px;
        color: #6b1f2b;
        font-family: "Cormorant Garamond", Georgia, serif;
        font-size: 21px;
        font-weight: 500;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
    }

    thead {
        display: table-header-group;
    }

    tr {
        break-inside: avoid;
        page-break-inside: avoid;
    }

    th {
        padding: 7px 6px;
        text-align: left;
        background: #f8f2eb;
        color: #b18a45;
        border-top: 1px solid rgba(107,31,43,.12);
        border-bottom: 1px solid rgba(107,31,43,.12);
        font-size: 6px;
        letter-spacing: .7px;
    }

    td {
        padding: 8px 6px;
        border-bottom: 1px solid rgba(107,31,43,.08);
        vertical-align: top;
        font-size: 7.5px;
        line-height: 1.4;
        overflow-wrap: anywhere;
    }

    th:nth-child(1), td:nth-child(1) { width: 5%; }
    th:nth-child(2), td:nth-child(2) { width: 21%; }
    th:nth-child(3), td:nth-child(3) { width: 18%; }
    th:nth-child(4), td:nth-child(4) { width: 9%; }
    th:nth-child(5), td:nth-child(5) { width: 31%; }
    th:nth-child(6), td:nth-child(6) { width: 16%; }

    .guest-name {
        font-weight: 600;
        color: #4d151e;
    }

    .yes {
        color: #68734f;
        font-weight: 600;
    }

    .no {
        color: #914149;
        font-weight: 600;
    }

    .center {
        text-align: center;
    }

    .empty-row {
        padding: 30px;
        text-align: center;
        color: #8a7c7e;
    }

    .footer {
        margin-top: 20px;
        padding-top: 12px;
        border-top: 1px solid rgba(107,31,43,.1);
        text-align: center;
        color: #9a8b8d;
        font-size: 7px;
        letter-spacing: .6px;
    }

    .print-note {
        margin: 0 0 14px;
        padding: 10px 12px;
        border: 1px solid rgba(177,138,69,.35);
        background: #fffaf0;
        color: #6b1f2b;
        font-size: 9px;
        line-height: 1.5;
    }

    @media print {
        .print-note {
            display: none;
        }
    }
</style>
</head>

<body>
<div class="report">

    <div class="print-note">
        Во прозорецот за печатење изберете
        <strong>Save as PDF / Зачувај како PDF</strong>.
    </div>

    <div class="brand">
        <div>
            <div class="brand-name">eMPe DIGITAL</div>
            <div class="brand-sub">DIGITAL INVITATIONS</div>
        </div>

        <div class="generated">
            Извештај генериран<br>
            ${escapeHtml(generatedAt)}
        </div>
    </div>

    <div class="heading">
        <div class="eyebrow">RSVP · ЛИСТА НА ГОСТИ</div>
        <h1>${escapeHtml(eventName)}</h1>
        <div class="event-date">${escapeHtml(eventDateText)}</div>
    </div>

    <div class="summary">
        <div class="stat">
            <strong>${stats.responses}</strong>
            <span>ВКУПНО ОДГОВОРИ</span>
        </div>

        <div class="stat">
            <strong>${stats.confirmed}</strong>
            <span>ПОТВРДЕНИ</span>
        </div>

        <div class="stat">
            <strong>${stats.declined}</strong>
            <span>НЕ ДОАЃААТ</span>
        </div>

        <div class="stat">
            <strong>${stats.people}</strong>
            <span>ВКУПНО ГОСТИ</span>
        </div>
    </div>

    <h2>Цела листа</h2>

    <table>
        <thead>
            <tr>
                <th>#</th>
                <th>ГОСТИН</th>
                <th>ПРИСУСТВО</th>
                <th>ГОСТИ</th>
                <th>ПОРАКА</th>
                <th>ДАТУМ</th>
            </tr>
        </thead>

        <tbody>
            ${rows}
        </tbody>
    </table>

    <div class="footer">
        Generated by eMPe Digital · Client Panel
    </div>

</div>

<script>
    window.addEventListener("load", function () {
        setTimeout(function () {
            window.print();
        }, 450);
    });
<\/script>

</body>
</html>
            `;

            const printWindow =
                window.open(
                    "",
                    "_blank"
                );

            if (!printWindow) {

                alert(
                    "Прелистувачот го блокираше PDF прозорецот. Дозволете pop-ups за оваа страница и обидете се повторно."
                );

                return;
            }

            printWindow.document.open();
            printWindow.document.write(
                reportHtml
            );
            printWindow.document.close();

        } catch (error) {

            console.error(
                "PDF EXPORT ERROR:",
                error
            );

            alert(
                "Не успеавме да ја подготвиме PDF листата."
            );

        } finally {

            if (downloadPdfBtn) {
                downloadPdfBtn.disabled = false;
                downloadPdfBtn.innerHTML = originalText;
            }
        }
    }


    function downloadExcel() {

        if (
            !window.XLSX
        ) {

            alert(
                "Excel библиотеката не се вчита. Проверете ја интернет конекцијата и обидете се повторно."
            );

            return;
        }

        if (
            !currentEvent
        ) {
            return;
        }

        const stats =
            getExportStats();

        const summaryRows = [
            [
                "eMPe Digital — RSVP извештај",
                ""
            ],
            [
                "Настан",
                currentEvent.name ||
                    "Вашиот настан"
            ],
            [
                "Датум",
                currentEvent.date ||
                    ""
            ],
            [
                "",
                ""
            ],
            [
                "Вкупно одговори",
                stats.responses
            ],
            [
                "Потврдени",
                stats.confirmed
            ],
            [
                "Не доаѓаат",
                stats.declined
            ],
            [
                "Вкупно гости",
                stats.people
            ]
        ];

        const guestRows =
            guests.map(
                (guest, index) => ({
                    "#":
                        index + 1,

                    "Гостин":
                        guest.name || "",

                    "Присуство":
                        attendanceLabel(
                            guest.attendance
                        ),

                    "Број гости":
                        guestCountValue(
                            guest
                        ),

                    "Порака":
                        guest.message || "",

                    "Датум на одговор":
                        formatGuestDate(
                            guest.created_at
                        )
                })
            );

        const workbook =
            XLSX.utils.book_new();

        const summarySheet =
            XLSX.utils.aoa_to_sheet(
                summaryRows
            );

        summarySheet["!cols"] = [
            {
                wch: 24
            },
            {
                wch: 38
            }
        ];

        const guestsSheet =
            XLSX.utils.json_to_sheet(
                guestRows
            );

        guestsSheet["!cols"] = [
            {
                wch: 6
            },
            {
                wch: 28
            },
            {
                wch: 22
            },
            {
                wch: 12
            },
            {
                wch: 48
            },
            {
                wch: 18
            }
        ];

        XLSX.utils.book_append_sheet(
            workbook,
            summarySheet,
            "Преглед"
        );

        XLSX.utils.book_append_sheet(
            workbook,
            guestsSheet,
            "Гости"
        );

        const fileName =
            `eMPe-${safeFileName(
                currentEvent.name
            )}-lista-gosti.xlsx`;

        XLSX.writeFile(
            workbook,
            fileName
        );
    }


    if (
        downloadPdfBtn
    ) {

        downloadPdfBtn.addEventListener(
            "click",
            downloadPdf
        );
    }


    if (
        downloadExcelBtn
    ) {

        downloadExcelBtn.addEventListener(
            "click",
            downloadExcel
        );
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