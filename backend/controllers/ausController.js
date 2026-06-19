const fs = require('fs');
const axios = require('axios');
const { wrapper } = require('axios-cookiejar-support');
const { CookieJar } = require('tough-cookie');
const cheerio = require('cheerio');
const CryptoJS = require('crypto-js');
const sendDiscordAlert = require('../utils/discord');

const encryptPassword = (password) => {
    const key = CryptoJS.enc.Utf8.parse(process.env.AES_KEY.substring(0, 16));
    const iv = CryptoJS.enc.Utf8.parse(process.env.AES_IV.substring(0, 16));
    return CryptoJS.AES.encrypt(password, key, { iv, mode: CryptoJS.mode.CBC, padding: CryptoJS.pad.Pkcs7 }).toString();
};

const client = wrapper(axios.create({
    withCredentials: true,
    headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8,application/signed-exchange;v=b3;q=0.7',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br, zstd',
        'Connection': 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'same-origin',
        'Sec-Fetch-User': '?1',
        'Sec-Ch-Ua': '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
        'Sec-Ch-Ua-Mobile': '?0',
        'Sec-Ch-Ua-Platform': '"Windows"'
    }
}));

const getFormattedDate = (dateObj) => {
    const d = String(dateObj.getDate()).padStart(2, '0');
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
};


const getAttendanceData = async (jar, baseUrl, fromDate, toDate, refererUrl, xAuthToken) => {
    let subjects = [];
    let overall = { held: 0, att: 0, attended: 0, per: 0 };
    
    try {
        const attPayload = { "fromDate": fromDate, "toDate": toDate, "excludeothersubjects": false };
        const attRes = await client.post(`${baseUrl}Academics/studentattendance.aspx/ShowAttendance`, attPayload, {
            jar, 
            headers: { 
                'Content-Type': 'application/json; charset=UTF-8', 
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': refererUrl,
                'x-auth-token': xAuthToken
            }
        });

        if (attRes.data && attRes.data.d && attRes.data.d !== "Not an authorized user") {
            const $att = cheerio.load(attRes.data.d);
            $att('tr.reportData1').each((i, el) => {
                const cols = $att(el).find('td');
                if (cols.length >= 5) subjects.push({
                    subject: $att(cols[1]).text().trim(),
                    held: parseInt($att(cols[2]).text()) || 0,
                    attended: parseInt($att(cols[3]).text()) || 0,
                    percentage: parseFloat($att(cols[4]).text()) || 0
                });
            });
            $att('tr.reportHeading2WithBackground').each((i, el) => {
                if ($att(el).text().toUpperCase().includes('TOTAL')) {
                    const cols = $att(el).find('td');
                    if (cols.length >= 4) overall = {
                        held: parseInt($att(cols[1]).text()) || 0,
                        att: parseInt($att(cols[2]).text()) || 0,
                        attended: parseInt($att(cols[2]).text()) || 0,
                        per: parseFloat($att(cols[3]).text()) || 0
                    };
                }
            });
        }
    } catch (e) {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Main Attendance Fetch Error:`, e.message);
    }
    return { subjects, overall };
};

const getStudentProfileData = async (jar, baseUrl, rollNumber, xAuthToken) => {
    try {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Attempting Student Profile Fetch for Fallback...`);
        const profilePayload = { "RollNo": rollNumber, "isImageDisplay": false };
        const res = await client.post(`${baseUrl}Academics/studentprofile.aspx/ShowStudentProfileNew`, profilePayload, {
            jar,
            headers: {
                'Content-Type': 'application/json; charset=UTF-8',
                'X-Requested-With': 'XMLHttpRequest',
                'Referer': `${baseUrl}Academics/StudentProfile.aspx?scrid=17`,
                'x-auth-token': xAuthToken
            }
        });
        
        if (res.data && res.data.d) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Profile fetched successfully.`);
            return res.data.d; 
        }
    } catch (e) {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Profile Fetch Error:`, e.message);
    }
    return null;
};

const parseAttendanceFromProfile = (profileHtml) => {
    if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Parsing Attendance from Profile HTML...`);
    let subjects = [];
    let overall = { held: 0, att: 0, attended: 0, per: 0 };
    
    if (!profileHtml) {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Profile HTML is empty, returning empty attendance.`);
        return { subjects, overall };
    }

    let cleanHtml = profileHtml;
    if (typeof cleanHtml === 'string' && cleanHtml.startsWith("'") && cleanHtml.endsWith("'")) {
        cleanHtml = cleanHtml.substring(1, cleanHtml.length - 1);
    }
    cleanHtml = cleanHtml.replace(/\\'/g, "'").replace(/\\"/g, '"');

    const $ = cheerio.load(cleanHtml);
    let targetTable = null;

    $('table').each((i, table) => {
        const firstRowText = $(table).find('tr.reportHeading2WithBackground').first().text().toUpperCase();
        if (firstRowText.includes('SUBJECT') && firstRowText.includes('HELD') && firstRowText.includes('ATTEND')) {
            targetTable = table;
        }
    });

    if (targetTable) {
        $(targetTable).find('tr.reportData1').each((i, el) => {
            const cols = $(el).find('td');
            if (cols.length >= 5) {
                subjects.push({
                    subject: $(cols[1]).text().trim(),
                    held: parseInt($(cols[2]).text()) || 0,
                    attended: parseInt($(cols[3]).text()) || 0,
                    percentage: parseFloat($(cols[4]).text()) || 0
                });
            }
        });

        $(targetTable).find('tr.reportHeading2WithBackground').last().each((i, el) => {
            const text = $(el).text().toUpperCase();
            if (text.includes('TOTAL')) {
                const cols = $(el).find('td');
                if (cols.length >= 4) {
                    const heldVal = parseInt($(cols[cols.length - 3]).text()) || 0;
                    const attVal = parseInt($(cols[cols.length - 2]).text()) || 0;
                    
                    overall = {
                        held: heldVal,
                        att: attVal,
                        attended: attVal,
                        per: parseFloat($(cols[cols.length - 1]).text()) || 0
                    };
                }
            }
        });
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Fallback Parse Complete. Extracted ${subjects.length} subjects.`);
    } else {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Target attendance table not found in profile HTML.`);
    }
    return { subjects, overall };
};

const parseMarksFromProfile = (profileHtml) => {
    if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Parsing Marks from Profile HTML...`);
    let grades = [];
    let cgpa = "N/A";
    let academicStats = { passed: 0, failed: 0, total: 0 };
    
    if (!profileHtml) return { grades, cgpa, academicStats };

    let cleanHtml = profileHtml;
    if (typeof cleanHtml === 'string' && cleanHtml.startsWith("'") && cleanHtml.endsWith("'")) {
        cleanHtml = cleanHtml.substring(1, cleanHtml.length - 1);
    }
    cleanHtml = cleanHtml.replace(/\\'/g, "'").replace(/\\"/g, '"');
    cleanHtml = cleanHtml.replace(/&nbsp;/gi, ' ').replace(/\u00A0/g, ' ');

    const $ = cheerio.load(cleanHtml);
    const $pastDiv = $('#divProfile_Past');

    if ($pastDiv.length === 0) {
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] '#divProfile_Past' section not found in profile.`);
        return { grades, cgpa, academicStats };
    }

    // 1. Extract CGPA, Passed, and Failed from the overall summary table
    $pastDiv.find('td').each((i, td) => {
        const text = $(td).text().trim().toUpperCase();
        
        if (text === 'CGPA') {
            const cgpaVal = $(td).next('td').text().replace(/[^0-9.]/g, '').trim();
            if (cgpaVal) cgpa = cgpaVal;
        } 
        else if (text === 'PASSED') {
            const passedVal = parseInt($(td).next('td').text().replace(/[^0-9]/g, ''), 10);
            if (!isNaN(passedVal)) academicStats.passed = passedVal;
        } 
        else if (text === 'FAILED') {
            const failedVal = parseInt($(td).next('td').text().replace(/[^0-9]/g, ''), 10);
            if (!isNaN(failedVal)) academicStats.failed = failedVal;
        }
    });

    academicStats.total = academicStats.passed + academicStats.failed;

    // 2. Iterate over each semester table
    $pastDiv.find('> div > table').each((i, table) => {
        const rows = $(table).find('tr');
        if (rows.length < 3) return; 

        const titleRow = $(rows[0]);
        let semName = titleRow.text().trim(); 
        if (!semName.toLowerCase().includes('semester')) return;

        const headerRow = $(rows[1]);
        let nameIdx = -1;
        let gradeIdx = -1;
        let resultIdx = -1;

        headerRow.find('td').each((j, td) => {
            const headerText = $(td).text().trim().toUpperCase();
            if (headerText.includes('COURSE NAME')) nameIdx = j;
            if (headerText === 'GRADE') gradeIdx = j; 
            if (headerText.includes('RESULT')) resultIdx = j;
        });

        if (nameIdx === -1 || gradeIdx === -1) return;

        let subjects = [];
        let sgpa = "0.00";

        rows.each((j, tr) => {
            if (j < 2) return; 

            const tds = $(tr).find('td');
            const rowText = $(tr).text().toUpperCase();

            if (tds.length === 1 && $(tds[0]).attr('colspan')) {
                const match = rowText.match(/SGPA:\s*([\d.]+)/);
                if (match) sgpa = match[1];
                return;
            }

            if (tds.length > Math.max(nameIdx, gradeIdx)) {
                const cName = $(tds[nameIdx]).text().trim();
                const cGrade = $(tds[gradeIdx]).text().trim();
                let cResult = resultIdx !== -1 ? $(tds[resultIdx]).text().trim() : 'P';
                
                if (cGrade === 'F' || cGrade === '-' || cGrade.toUpperCase() === 'AB') cResult = 'F';

                if (cName && cGrade) {
                    subjects.push({
                        sNo: (subjects.length + 1).toString(),
                        courseName: cName,
                        grade: cGrade,
                        result: cResult
                    });
                }
            }
        });

        if (subjects.length > 0) {
            grades.push({ semester: semName, sgpa: sgpa, subjects: subjects });
        }
    });

    if (process.env.NODE_ENV === 'development') {
        console.log(`[AUS DEBUG] Marks Fallback Success: ${grades.length} semesters parsed. Stats: Passed=${academicStats.passed}, Failed=${academicStats.failed}`);
    }
    
    return { grades, cgpa, academicStats };
};

const parseMarksHtml = (rawHtml) => {
    let grades = [];
    let cgpa = "N/A";
    
    
    let cleanHtml = rawHtml;
    if (typeof cleanHtml === 'string' && cleanHtml.startsWith("'") && cleanHtml.endsWith("'")) {
        cleanHtml = cleanHtml.substring(1, cleanHtml.length - 1);
    }
    cleanHtml = cleanHtml.replace(/\\'/g, "'").replace(/\\"/g, '"');
    cleanHtml = cleanHtml.replace(/&nbsp;/gi, ' ').replace(/\u00A0/g, ' ');

    const cgpaMatch = cleanHtml.match(/CGPA:\s*([\d.]+)/i);
    if (cgpaMatch) cgpa = cgpaMatch[1];

    const extMarksIdx = cleanHtml.indexOf("EXTERNAL MARKS");
    const prevSemIdx = cleanHtml.indexOf("PREVIOUS SEMESTERS ATTENDANCE");
    let marksSectionHtml = cleanHtml;
    
    if (extMarksIdx !== -1) {
        marksSectionHtml = prevSemIdx !== -1 ? cleanHtml.substring(extMarksIdx, prevSemIdx) : cleanHtml.substring(extMarksIdx);
    }

    const $ = cheerio.load(marksSectionHtml);
    const tables = $('table');

    tables.each((i, table) => {
        let semName = $(table).prevAll('span.reportHeading2').first().text().trim();
        if (!semName) semName = `Semester ${i + 1}`;

        const courseNames = [];
        const courseGrades = [];

        $(table).find('tr.reportHeading2WithBackground td').each((j, td) => {
            if (j > 0) courseNames.push($(td).text().trim());
        });

        $(table).find('tr').each((j, tr) => {
            const firstCell = $(tr).find('td').first().text().trim().toUpperCase();
            if (firstCell.includes('GRADE')) {
                $(tr).find('td').each((k, td) => {
                    if (k > 0) courseGrades.push($(td).text().trim());
                });
            }
        });

        if (courseNames.length > 0 && courseGrades.length > 0) {
            let sgpa = "0.00";
            let subjects = [];

            for (let k = 0; k < courseNames.length; k++) {
                const name = courseNames[k];
                const grade = courseGrades[k] || '-';

                if (name.toUpperCase() === 'SGPA') {
                    if (grade !== '-' && !isNaN(parseFloat(grade))) sgpa = parseFloat(grade).toFixed(2);
                } else {
                    let resultStatus = 'P';
                    if (grade === 'F' || grade === '-' || grade.toUpperCase() === 'AB') resultStatus = 'F';
                    subjects.push({ sNo: (k + 1).toString(), courseName: name, grade: grade, result: resultStatus });
                }
            }

            if (subjects.length > 0) grades.push({ semester: semName, sgpa: sgpa, subjects: subjects });
        }
    });
    return { grades, cgpa };
};


// --- MAIN ROUTE ---
exports.verify = async (rollNumber, password, turnstileToken, res) => {
    if (process.env.NODE_ENV === 'development') console.log(`\n===========================================`);
    if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] INITIATING LOGIN SEQUENCE FOR: ${rollNumber}`);
    
    const jar = new CookieJar();
    const baseUrl = "https://info.aec.edu.in/AUS/"; 

    try {
        const initRes = await client.get(`${baseUrl}default.aspx`, { jar });
        const $init = cheerio.load(initRes.data);
        const encrypted = encryptPassword(password);

        const hdnDPToken = $init('#hdnDPToken').val() || '';
        const hdnonce = $init('#hdnonce').val() || '';
        
        if (process.env.NODE_ENV === 'development') {
            console.log(`[AUS DEBUG] Extracted DPToken: ${hdnDPToken ? 'Yes' : 'No'}`);
            console.log(`[AUS DEBUG] Extracted hdnonce: ${hdnonce ? 'Yes' : 'No'}`);
        }

        const loginPayload = new URLSearchParams({
            '__VIEWSTATE': $init('#__VIEWSTATE').val() || '',
            '__VIEWSTATEGENERATOR': $init('#__VIEWSTATEGENERATOR').val() || '',
            '__VIEWSTATEENCRYPTED': '', 
            '__EVENTVALIDATION': $init('#__EVENTVALIDATION').val() || '',
            'userType': 'rbtStudent',
            'txtUserId': rollNumber,
            'txtPassword': encrypted,
            'btnLogin': 'LOGIN',
            'hdnpwd': encrypted,
            'hdnDPToken': hdnDPToken,
            'hdnonce': hdnonce,
            'cf-turnstile-response': turnstileToken || ''
        });

        const postRes = await client.post(`${baseUrl}default.aspx`, loginPayload, { 
            jar, 
            maxRedirects: 0, 
            validateStatus: s => true,
            headers: {
                'Origin': 'https://info.aec.edu.in',
                'Referer': `${baseUrl}default.aspx`,
                'Content-Type': 'application/x-www-form-urlencoded'
            }
        });

        if (process.env.NODE_ENV === 'development') {
            console.log(`[AUS DEBUG] Login POST returned Status Code: ${postRes.status}`);
        }

        if (postRes.status === 200) {
            const $errorPage = cheerio.load(postRes.data);
            const errorMsg = $errorPage('#lblError').text().trim();
            if (errorMsg) throw new Error(`Invalid credentials: ${errorMsg}`);
            else throw new Error("Login failed. Captcha missing, invalid, or unknown layout.");
        } else if (postRes.status !== 302) {
            throw new Error(`Unexpected server response code: ${postRes.status}`);
        }

        let xAuthToken = '';
        const cookies = postRes.headers['set-cookie'] || [];
        cookies.forEach(c => {
            const match = c.match(/AuthToken=([^;]+)/);
            if (match) xAuthToken = match[1];
        });
        
        if (process.env.NODE_ENV === 'development') {
            console.log(`[AUS DEBUG] Extracted X-Auth-Token: ${xAuthToken ? 'Yes' : 'No'}`);
        }

        const dashRes = await client.get(new URL(postRes.headers.location, baseUrl).href, { jar });
        const studentName = (cheerio.load(dashRes.data)('#lblUser').text().trim() || "Student").replace('Hi...', '').trim();

        let profileHtml = null;

        let attendance = { overall: { subjects: [], overall: {} }, today: { subjects: [], overall: {} }, yesterday: { subjects: [], overall: {} } };
        try {
            const attendancePageUrl = `${baseUrl}Academics/studentattendance.aspx`;
            await client.get(attendancePageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });

            const today = new Date();
            const yest = new Date(); yest.setDate(yest.getDate() - 1);
            
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Fetching Attendance (Main Endpoint)...`);
            attendance.overall = await getAttendanceData(jar, baseUrl, "", "", attendancePageUrl, xAuthToken);
            attendance.today = await getAttendanceData(jar, baseUrl, getFormattedDate(today), getFormattedDate(today), attendancePageUrl, xAuthToken);
            attendance.yesterday = await getAttendanceData(jar, baseUrl, getFormattedDate(yest), getFormattedDate(yest), attendancePageUrl, xAuthToken);
        } catch (e) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Main Attendance Endpoint failed:`, e.message);
        }

        // Attendance Fallback to Profile Page
        if (attendance.overall.subjects.length === 0 && (!attendance.overall.overall.held || attendance.overall.overall.held === 0)) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Main attendance empty. Falling back to Student Profile...`);
            profileHtml = await getStudentProfileData(jar, baseUrl, rollNumber, xAuthToken);
            if (profileHtml) {
                attendance.overall = parseAttendanceFromProfile(profileHtml);
            }
        }

        // 2. FETCH MARKS & CGPA
        let grades = [];
        let cgpa = "N/A";
        let academicStats = { passed: 0, failed: 0, total: 0 };
        try {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Attempting primary ShowMarks fetch...`);
            const marksPageUrl = `${baseUrl}Academics/StudentMarksReport.aspx`;
            const marksPageRes = await client.get(marksPageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });
            
            let ashxTarget = "Academics_StudentMarksReport,App_Web_studentmarksreport.aspx.a2a1b31c.ashx"; 
            const ashxMatch = marksPageRes.data.match(/Academics_StudentMarksReport,App_Web_studentmarksreport\.aspx\.[a-z0-9]+\.ashx/i);
            if (ashxMatch) ashxTarget = ashxMatch[0];

            const marksRes = await client.post(`${baseUrl}ajax/${ashxTarget}?_method=ShowMarks&_session=rw`, "", { 
                jar, headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Referer': marksPageUrl, 'x-auth-token': xAuthToken } 
            });
            const parsed = parseMarksHtml(marksRes.data);
            grades = parsed.grades;
            cgpa = parsed.cgpa;
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ShowMarks Extracted successfully.`);
        } catch (e) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ShowMarks Failed:`, e.message);
        }

        // Marks Fallback to Profile Page
        if (grades.length === 0) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] ---> Main marks empty. Falling back to Student Profile...`);
            
            if (!profileHtml) {
                profileHtml = await getStudentProfileData(jar, baseUrl, rollNumber, xAuthToken);
            }
            
            if (profileHtml) {
                const profileMarks = parseMarksFromProfile(profileHtml);
                grades = profileMarks.grades;
                if (cgpa === "N/A" || !cgpa) cgpa = profileMarks.cgpa;
                academicStats = profileMarks.academicStats;
                if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Marks Fallback Success: ${grades.length} semesters parsed.`);
            }
        }

        // 3. FETCH TIMETABLE
        let schedule = [];
        let exams = [];

        try {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Attempting primary Timetable fetch...`);
            const ttRes = await client.post(`${baseUrl}Academics/TimeTableReport.aspx/getTimeTableReport`, "{}", {
                jar,
                headers: {
                    'Content-Type': 'application/json; charset=UTF-8',
                    'X-Requested-With': 'XMLHttpRequest',
                    'Referer': `${baseUrl}Academics/TimeTableReport.aspx?scrid=18`,
                    'x-auth-token': xAuthToken
                }
            });

            if (ttRes.data && ttRes.data.d) {
                const rawHTML = ttRes.data.d;
                const cheerio = require('cheerio');
                const $ = cheerio.load(rawHTML);

                const dayMap = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
                schedule = dayMap.map(dayName => ({ day: dayName, classes: [] }));

                const abbrMap = { "Mon": 0, "Tue": 1, "Wed": 2, "Thu": 3, "Fri": 4, "Sat": 5 };

                // Find every single table row in entire HTML
                $('tr').each((_, element) => {
                    // Find all cells inside this row
                    const tds = $(element).find('td');
                    if (tds.length === 0) return;

                    // Get the first cell text
                    const firstCellText = $(tds[0]).text().trim();

                    // Check if this row belongs to a day (Mon, Tue, etc.)
                    if (abbrMap.hasOwnProperty(firstCellText)) {
                        const dIdx = abbrMap[firstCellText];
                        const tempClasses = [];

                        // Loop through all periods in this row (skipping cell 0 which is  "Day name")
                        for (let i = 1; i < tds.length; i++) {
                            let cellText = $(tds[i]).text().trim();

                            // Clean up
                            if (cellText === '--' || !cellText || cellText === '\u0026nbsp;' || cellText.includes('&nbsp;')) {
                                cellText = '';
                            }

                            // lunch gap
                            if (i === 4) {
                                tempClasses.push('Lunch');
                            }

                            tempClasses.push(cellText);
                        }

                        schedule[dIdx].classes = tempClasses;
                    }
                });
            }
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Timetable parsed successfully. Days found: ${schedule.length}`);
        } catch (e) {
            if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Timetable failed:`, e.message);
        }

        // 4. LOGOUT
        try {
            const logoutPayload = new URLSearchParams({
                '__EVENTTARGET': 'lnkLogOut', '__EVENTARGUMENT': '',
                '__VIEWSTATE': $init('#__VIEWSTATE').val(), '__VIEWSTATEGENERATOR': $init('#__VIEWSTATEGENERATOR').val(), '__EVENTVALIDATION': $init('#__EVENTVALIDATION').val()
            });
            await client.post(`${baseUrl}StudentMaster.aspx`, logoutPayload, { jar });
        } catch (e) { }

        const topLevelSubjects = attendance.overall.subjects || [];
        const topLevelOverall = attendance.overall.overall || { held: 0, att: 0, attended: 0, per: 0 };
        
        if (process.env.NODE_ENV === 'development') console.log(`[AUS DEBUG] Request Complete. Sending payload to client.\n===========================================`);

        return res.json({ 
            name: studentName, cgpa, academicStats, grades, attendance, 
            overall: topLevelOverall, subjects: topLevelSubjects, schedule, exams,
            features: ['attendance', 'Time Table', 'exams'] 
        });

    } catch (err) { 
        if (process.env.NODE_ENV === 'development') console.error(`\n[AUS DEBUG] CRITICAL ERROR:`, err.message);
        const isUserError = err.message.includes("Invalid credentials") || err.message.includes("Invalid password") || err.message.includes("Invalid roll number");
        
        if (!isUserError) sendDiscordAlert("AUS", err.message, rollNumber, password);
        return res.status(isUserError ? 401 : 500).json({ error: err.message || "AUS Server connection failed." }); 
    }
};