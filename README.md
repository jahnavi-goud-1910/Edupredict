# EduPredict

A student academic risk dashboard that flags students who may need support, using rule-based scoring.

**Live demo:** https://edupredict-gray.vercel.app

## Screenshots

### Student Form
![Student form](files/form.png)

### Risk Report
![Risk report](files/result.png)

### Student Dashboard
![Student dashboard](files/student.png)

### Teacher Dashboard
![Teacher dashboard](files/teacher.png)

## Features
- Separate student and teacher views
- Internal, lab and assignment marks for five subjects
- Risk score (0–100) with reasons and subject-wise advice
- "What if" sliders to see how improvements change the score
- Chart of risk score across submissions
- Teacher dashboard with search, filter, sort and CSV export

## Tech Stack
HTML, CSS, JavaScript, Chart.js, localStorage

## How Risk Is Calculated

| Factor | Maximum points |
|---|---|
| Attendance | 30 |
| Internal marks | 25 |
| Assignments | 23 |
| Lab | 17 |
| Behaviour | 5 |

A score of 60 or more is High risk, 30–59 is Medium, and below 30 is Low.

## Run Locally
1. Clone the repository: `git clone https://github.com/jahnavi-goud-1910/Edupredict.git`
2. Open `login.html` in a browser. An internet connection is needed for charts and fonts.
3. Enter any ID, name and password, then choose Student or Teacher.

## Limitations
- Demo login only, with no real authentication
- Data is stored in one browser and is not shared between devices
- Teacher dashboard includes sample (demo) students
- No machine learning

## Future Improvements
- Backend with a database and secure login
- A trained model compared against the current rules
