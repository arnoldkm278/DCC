// ---------- Ministry popup ----------
const ministries = {
  'men-of-glory': {
    title: 'Men of Glory',
    text: [
      'Welcome to the Men of Glory Fellowship!',
      'The Men of Glory Ministry is committed to building strong, faithful, and God-fearing men who lead by example in their families, church, and communities. Through fellowship, prayer, Bible study, and spiritual development, the ministry encourages men to grow in their relationship with God, embrace their responsibilities, and become positive influences in society.'
    ]
  },
  'women-of-glory': {
    title: 'Women of Glory',
    text: [
      'Welcome to the Women of Glory Fellowship! ',
      'The Women of Glory Ministry exists to empower and encourage women to grow spiritually, discover their purpose, and walk confidently in their faith. Through prayer, fellowship, encouragement, and the study of God Word, women are strengthened to support one another, serve their families and communities, and become women who reflect the love, grace, and character of Christ.'
    ]
  },
  'youth': {
    title: 'Youth Ministry',
    text: [
      'Welcome to our Youth Ministry!',
      'The Youth Ministry is dedicated to empowering and guiding young people to grow in their faith, discover their God-given purpose, and become strong Christian leaders. Through fellowship, worship, Bible study, and community activities, we encourage the youth to build a deeper relationship with God and positively impact their generation.'
    ]
  },
  'choir': {
    title: 'Choir Ministry',
    text: [
      'Welcome to our Choir Ministry!',
      'The Choir Ministry exists to glorify God through music, worship, and praise. Using God-given musical talents and voices, the choir leads the congregation into meaningful worship while creating an atmosphere that encourages spiritual connection and devotion. Their mission is to minister through songs that inspire, uplift, and glorify the name of the Lord'
    ]
  },
  'ushers': {
    title: 'Usher Ministry',
    text: [
      'Welcome to our Usher Ministry!',
      'The Ushering Ministry plays an important role in creating a welcoming, peaceful, and organised church environment. Ushers serve with love, humility, and dedication by welcoming visitors, assisting members, guiding the congregation, and ensuring that church services run smoothly. Their goal is to make everyone feel valued and at home in the presence of God.'
    ]
  }
};

const modal = document.getElementById('ministry-modal');
const modalLogo = document.getElementById('modal-logo');

document.querySelectorAll('.read-more').forEach(link => {
  link.addEventListener('click', e => {
    e.preventDefault();
    const data = ministries[link.dataset.ministry];
    if (!data) return;

    document.getElementById('modal-title').textContent = data.title;

    if (data.logo) {
      modalLogo.src = data.logo;
      modalLogo.alt = data.title + ' logo';
      modalLogo.style.display = 'block';
    } else {
      modalLogo.style.display = 'none';
    }

    document.getElementById('modal-text').innerHTML =
      data.text.map(p => `<p>${p}</p>`).join('');

    modal.querySelector('.modal-body').scrollTop = 0;
    modal.showModal();
    document.body.style.overflow = 'hidden';
  });
});

modal.querySelector('.modal-close').addEventListener('click', () => modal.close());

// clicking the dark area outside the box closes it
modal.addEventListener('click', e => {
  if (e.target === modal) modal.close();
});

// restore page scrolling however it closes (button, backdrop, Escape)
modal.addEventListener('close', () => {
  document.body.style.overflow = '';
});
// ---------- end popup ----------

const Days = document.getElementById('days');
const Hours = document.getElementById('hours');
const Minutes = document.getElementById('minutes');
const Seconds = document.getElementById('seconds');

// Stream schedule (days: 0 = Sunday, 1 = Monday ... 6 = Saturday; 24h clock)
const SCHEDULE = [
    { days: [2, 5], hour: 19, minute: 0, byday: "TU,FR" }, // Tue & Fri at 7:00 PM
    { days: [0],    hour: 21, minute: 0, byday: "SU" }     // Sunday at 9:00 PM
];

const STREAM_LENGTH_HOURS = 2; // how long the calendar event lasts

// Next occurrence of a single schedule group that is still in the future
function getNextForGroup(group, now = new Date()) {
    for (let i = 0; i <= 7; i++) {
        const candidate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + i,
            group.hour,
            group.minute,
            0
        );
        if (group.days.includes(candidate.getDay()) && candidate > now) {
            return candidate;
        }
    }
}

// Returns { date, group } for whichever stream comes soonest
function getNextStream(now = new Date()) {
    return SCHEDULE
        .map((group) => ({ group, date: getNextForGroup(group, now) }))
        .sort((a, b) => a.date - b.date)[0];
}

const pad = (n) => String(n).padStart(2, "0");

function timer() {
    const now = new Date();
    const { date } = getNextStream(now); // recalculated every tick, so it rolls over by itself
    const distance = date - now;

    const days = Math.floor(distance / 1000 / 60 / 60 / 24);
    const hours = Math.floor(distance / 1000 / 60 / 60) % 24;
    const minutes = Math.floor(distance / 1000 / 60) % 60;
    const seconds = Math.floor(distance / 1000) % 60;

    Days.innerHTML = pad(days);
    Hours.innerHTML = pad(hours);
    Minutes.innerHTML = pad(minutes);
    Seconds.innerHTML = pad(seconds);
}

timer(); // run immediately so there's no 1-second blank
setInterval(timer, 1000);

document.getElementById("reminderBtn")?.addEventListener("click", () => {
    const title = "Stream Time!";
    const description = "Don't forget this!";

    // Local date-time as YYYYMMDDTHHMMSS (no timezone, so it uses the user's own calendar timezone)
    const fmt = (d) =>
        d.getFullYear() +
        pad(d.getMonth() + 1) +
        pad(d.getDate()) +
        "T" +
        pad(d.getHours()) +
        pad(d.getMinutes()) +
        "00";

    const endOf = (start) => new Date(start.getTime() + STREAM_LENGTH_HOURS * 60 * 60 * 1000);
    const isIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);

    if (isIOS) {
        // iPhone: one repeating event per schedule group (Tue/Fri 7 PM and Sunday 9 PM)
        const stamp = new Date().toISOString().replace(/[-:]|\.\d{3}/g, "");
        const events = SCHEDULE.flatMap((group, i) => {
            const start = getNextForGroup(group);
            return [
                "BEGIN:VEVENT",
                `UID:${Date.now()}-${i}@countdown-reminder`,
                `DTSTAMP:${stamp}`,
                `DTSTART:${fmt(start)}`,
                `DTEND:${fmt(endOf(start))}`,
                `RRULE:FREQ=WEEKLY;BYDAY=${group.byday}`,
                `SUMMARY:${title}`,
                `DESCRIPTION:${description}`,
                "END:VEVENT"
            ];
        });

        const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", ...events, "END:VCALENDAR"].join("\r\n");
        window.location.href = "data:text/calendar;charset=utf8," + encodeURIComponent(ics);
    } else {
        // Android and desktop: Google Calendar for the next stream, repeating on its days
        const { date: start, group } = getNextStream();
        const url =
            "https://calendar.google.com/calendar/render?action=TEMPLATE" +
            `&text=${encodeURIComponent(title)}` +
            `&details=${encodeURIComponent(description)}` +
            `&dates=${fmt(start)}/${fmt(endOf(start))}` +
            `&recur=${encodeURIComponent("RRULE:FREQ=WEEKLY;BYDAY=" + group.byday)}`;

        window.location.href = url;
    }
});

// Scroll animations: fades/slides elements in as they enter the screen,
// staggers siblings, and draws a thin progress bar at the top of the page.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return; // page just shows normally

  // added in <head> so hidden elements never flash before they animate
  document.documentElement.classList.add('js');

  // keep this list in sync with the "Scroll reveal" section in styles.css
  var SELECTORS = [
    '.countdown', '.ministries-title', '.headingMini', '.heading-p', '.card',
    '.leadership-title', '.leadership-card', '.prayersect .text', '.prayer-photo',
    '.home-aboutus > *', '.section-title', '.owner-photo', '.text-box',
    '.loca-h1', '.loca-p', '.box-loca', '.map-loca', '.form', '.footer-top > *'
  ].join(',');

  function init() {
    var els = document.querySelectorAll(SELECTORS);

    // small delay between siblings so cards cascade in one after another
    var counts = new Map();
    els.forEach(function (el) {
      var n = counts.get(el.parentElement) || 0;
      counts.set(el.parentElement, n + 1);
      el.style.setProperty('--delay', Math.min(n, 5) * 0.12 + 's');
    });

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    els.forEach(function (el) { io.observe(el); });

    // scroll progress bar
    var bar = document.createElement('div');
    bar.className = 'scroll-progress';
    document.body.appendChild(bar);
    var ticking = false;
    function update() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.transform = 'scaleX(' + (max > 0 ? window.scrollY / max : 0) + ')';
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();


 