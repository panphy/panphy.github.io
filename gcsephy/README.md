# GCSE Physics

Teaching decks, printed workbooks and revision resources for AQA GCSE Physics (8463) and the physics in Combined
Science: Trilogy (8464). They are planned for one school's classes, so the order of units and some of the
wording follow its own scheme of work. Everything here is in British English.

**Address:** <https://panphy.app/gcsephy/>

The rules for pages and decks are in [`AGENTS.md`](AGENTS.md). This file says where things are;
each folder's own README says how to edit and build what is in it.

## Units

Each unit has a folder with its student hub, workbook, Unit review and Preps (homework sheets), and most have
lesson plans. Its README lists the lessons and what to watch for.

| Year | Unit | Folder | Deck in `decks/` |
| --- | --- | --- | --- |
| 9 | Work Like a Physicist | [`year9phy/unit01/`](year9phy/unit01/README.md) | `work-like-a-physicist/` |
| 9 | Energy: Stores and Transfers | [`year9phy/unit02/`](year9phy/unit02/README.md) | `energy-stores-and-transfers/` |
| 10 | Electric Circuits | [`year10phy/unit01/`](year10phy/unit01/README.md) | `electric-circuits/` |
| 10 | Particle Model of Matter | [`year10phy/unit02/`](year10phy/unit02/README.md) | `particle-model/` |
| 10 | Atoms and Nuclear Radiation | [`year10phy/unit03/`](year10phy/unit03/README.md) | `atoms-and-nuclear-radiation/` |
| 11 | Atoms and Nuclear Radiation | [`year11phy/unit01/`](year11phy/unit01/README.md) | `atoms-and-radiation/` |

The Year 11 unit is for the classes that take their exams in 2027, and is removed after that.

## Other folders

| Path | Holds |
| --- | --- |
| `index.html` | The hub: add a card for anything new that students or teachers open |
| `course-summary/` | A summary page for each course; see its [README](course-summary/README.md) |
| `do-now/` | Lesson starters, flashcards and worksheets from one question bank; see its [README](do-now/README.md) |
| `do-now/revision/`, `do-now/exam-stats/` | [Printed revision sheets](do-now/revision/README.md), and a [deck on where recall marks were](do-now/exam-stats/README.md) |
| `decks/` | The teaching decks and what they share; see its [README](decks/README.md) |
| `assets/workbook/` | The [renderer](assets/workbook/README.md) that prints every unit's workbook |
| `assets/prep/` | The [renderer](assets/prep/README.md) that prints the Preps |
| `assets/workbook-hub.css`, `assets/fonts/` | The unit hubs' shared style, and fonts for printing |
| `sw.js`, `sw-register.js` | The worker that offers a reload after an update |
