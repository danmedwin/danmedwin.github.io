// Mountain Tefillah presets: services that come with the page, picked from the Preset menu at the top of the Prayer List.
// Each has its own address, so a bookmark opens straight into it:  .../mountain/?mk
// A preset names only what it changes; everything else (views, text edits, script box places) is as defaults.js has it.
//   label   the name in the menu, and under the title on the opening screen
//   subtitle  what the opening screen shows under the title instead of the label, when the two should differ
//   only    the prayers that are ticked, by id (the ids are listed in build.py's MANIFEST); every other prayer is unticked
//   mel     the melody or version for a prayer, by its key in build.py's MELODIES ("first" = First line only)
//   script  false = the guide's script starts off
//   walkPace  how briskly we walk between stops: 10 is the planned pace (and what a preset has if it does not say); a higher number
//           is quicker, a lower one slower (Walking pace, in the Prayer List)
//   autoText  true = at the end of a walk the stop's first prayer comes up by itself, with no click (Text on arrival, in the Prayer List)
//   start   the stop the service opens at and walks on from, though nothing is prayed there
//   visit   stops we stop at though no prayer is ticked there: { cairn: true }. Nothing comes up on screen; the leader speaks, and a
//           click walks on. (The pill on a stop's row in the Prayer List. The stop names are in build.py's MANIFEST.)
//   moves   a prayer's move turned off: { shma: false };  moveAll: false turns every move off
//   sheet   false = led without the school Google Sheet (no names to share; the ticks and readings stay as the preset has them)
//   stay    prayers with no stop before them. true = keep the view of the prayer before (no turn, no pause); "turn" = the text comes up at once
//           while the view turns to the prayer's own (K'dushah looks up at the sky). Every service has { gvurot: true, kedushah: "turn" }
//           (index.html, STAY); { gvurot: false } brings G'vurot's turn back. Turning on a prayer's reading also brings its turn back.
// Also allowed, as in a saved design: sel, langs, off, lines, guide, views, text, notes.
//   base    true = this is the service at the plain address (.../mountain/), defaults.js just as it is. It only names that service;
//           to change what it holds, change defaults.js. One preset has it.
window.PRESETS = {
  ms: {
    label: "Middle School",
    base: true
  },
  mk: {
    label: "Mechina & Kindergarten",
    only: ["mahtovu", "elohai", "barchu", "shma", "michamocha", "sfatai", "avot", "silent", "oseh", "dvar", "song", "closing"],
    mel: { avot: "first", song: "chaverim" },
    script: false,
    autoText: true,
    start: "woods",
    visit: { cairn: true },
    sheet: false
  },
  // 5th grade (11/18/2026): the prayers in their traditional settings, and every reading of the guide's script on, including the four the
  // Middle School defaults turn off. Dan's edits the same day ("5th grade - v2"): no Opening Readings, Rock Counting, Mourner's Kaddish or
  // Announcements; a stop at the cairn with no text; Shalom Chaverim to close. It opens in the dark woods (Dan), as mk does. Also left out: the Conversation, and La'asok and Eilu D'varim
  // (the stone garden stop is hidden in every service until it is built: HIDDEN_STOPS in index.html).
  // Later on 11/18 Dan made it the service for 4th and 5th grades: the opening screen says so (subtitle); the menu and address stay "5th".
  // 11/19 ("5th grade - v3"): no Asher Yatzar; Halleluyah is Kol HaN'shamah only; the Welcome and the walk-to-the-stones cards are off
  // (Dan says those himself).
  // 12/3/2026: no stops between Avot, G'vurot and K'dushah in any service (Dan), so the readings before G'vurot and K'dushah are off
  // here too, as in the other services (they spoke of turning to a new view).
  "5th": {
    label: "5th Grade",
    subtitle: "4th & 5th Grades",     // Dan, 11/18: the service is now for 4th and 5th grades; the menu keeps "5th Grade" and the ?5th address
    only: ["modeh", "mahtovu", "elohai", "psalm150", "barchu", "yotzeir", "shma", "vahavta",
           "michamocha", "sfatai", "avot", "gvurot", "kedushah", "silent", "oseh", "dvar", "aleinu", "song", "closing"],
    mel: { modeh: "trad", mahtovu: "trad", elohai: "trad", psalm150: "kolhan", barchu: "trad", yotzeir: "trad",
           vahavta: "trad", michamocha: "trad", avot: "trad", oseh: "trad", song: "chaverim" },
    script: true,
    off: { "pop:shma": false, "pop:vahavta": false, start: true, "stop:cairn": true },
    start: "woods",
    visit: { cairn: true },
    sheet: false
  }
};
