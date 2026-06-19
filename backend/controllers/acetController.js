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
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36',
        'Origin': 'https://info.aec.edu.in',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
    }
}));

const getFormattedDate = (dateObj) => {
    const d = String(dateObj.getDate()).padStart(2, '0');
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const y = dateObj.getFullYear();
    return `${d}/${m}/${y}`;
};

const getAttendanceData = async (jar, baseUrl, fromDate, toDate, refererUrl) => {
    let subjects = [];
    let overall = { held: 0, att: 0, per: 0 };
    
    const attPayload = { "fromDate": fromDate, "toDate": toDate, "excludeothersubjects": false };
    const attRes = await client.post(`${baseUrl}Academics/studentattendance.aspx/ShowAttendance`, attPayload, {
        jar, 
        headers: { 
            'Content-Type': 'application/json; charset=UTF-8', 
            'X-Requested-With': 'XMLHttpRequest',
            'Referer': refererUrl 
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
                    per: parseFloat($att(cols[3]).text()) || 0
                };
            }
        });
    }
    return { subjects, overall };
};

const parseMarksHtml = (rawHtml) => {
    if (process.env.NODE_ENV === 'development') {console.log(`\n[ACET DEBUG-PARSER] Starting parseMarksHtml...`);}
    let grades = [];
    let cgpa = "N/A";
    
    let cleanHtml = rawHtml;
    if (typeof cleanHtml === 'string' && cleanHtml.startsWith("'") && cleanHtml.endsWith("'")) {
        cleanHtml = cleanHtml.substring(1, cleanHtml.length - 1);
    }
    cleanHtml = cleanHtml.replace(/\\'/g, "'").replace(/\\"/g, '"');
    cleanHtml = cleanHtml.replace(/&nbsp;/gi, ' ').replace(/\u00A0/g, ' ');

    const cgpaMatch = cleanHtml.match(/CGPA:\s*([\d.]+)/i);
    if (cgpaMatch) {
        cgpa = cgpaMatch[1];
        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] Found CGPA via Regex: ${cgpa}`);}
    } else {
        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] CGPA Regex failed. No CGPA found.`);}
    }

    const extMarksIdx = cleanHtml.indexOf("EXTERNAL MARKS");
    const prevSemIdx = cleanHtml.indexOf("PREVIOUS SEMESTERS ATTENDANCE");
    let marksSectionHtml = cleanHtml;
    
    if (extMarksIdx !== -1) {
        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] Sliced EXTERNAL MARKS section.`);}
        marksSectionHtml = prevSemIdx !== -1 ? cleanHtml.substring(extMarksIdx, prevSemIdx) : cleanHtml.substring(extMarksIdx);
    } else {
        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] WARNING: 'EXTERNAL MARKS' string not found!`);}
    }

    const $ = cheerio.load(marksSectionHtml);
    const tables = $('table');
    if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] Found ${tables.length} tables in marks section.`);}

    tables.each((i, table) => {
        let semName = $(table).prevAll('span.reportHeading2').first().text().trim();
        if (!semName) semName = `Semester ${i + 1}`;

        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] Analyzing Table ${i} (Assumed: ${semName})`);}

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

        if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] -> Extracted ${courseNames.length} headers and ${courseGrades.length} grades.`);}

        if (courseNames.length > 0 && courseGrades.length > 0) {
            let sgpa = "0.00";
            let subjects = [];

            for (let k = 0; k < courseNames.length; k++) {
                const name = courseNames[k];
                const grade = courseGrades[k] || '-';

                if (name.toUpperCase() === 'SGPA') {
                    if (grade !== '-' && !isNaN(parseFloat(grade))) {
                        sgpa = parseFloat(grade).toFixed(2);
                    }
                } else {
                    let resultStatus = 'P';
                    if (grade === 'F' || grade === '-' || grade.toUpperCase() === 'AB') {
                        resultStatus = 'F';
                    }
                    subjects.push({
                        sNo: (k + 1).toString(),
                        courseName: name,
                        grade: grade,
                        result: resultStatus
                    });
                }
            }

            if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] -> Parsed SGPA: ${sgpa}. Subjects pushed: ${subjects.length}`);}
            if (subjects.length > 0) {
                grades.push({ semester: semName, sgpa: sgpa, subjects: subjects });
            }
        }
    });

    if (process.env.NODE_ENV === 'development') {console.log(`[ACET DEBUG-PARSER] Finished parsing. Total Semesters extracted: ${grades.length}`);}
    return { grades, cgpa };
};

exports.verify = async (rollNumber, password, res) => {
    if (process.env.NODE_ENV === 'development') console.log(`\n[ACET DEBUG] Initiating login for: ${rollNumber}`);
    
    const jar = new CookieJar();
    const baseUrl = "https://info.aec.edu.in/ACET/"; 

    try {
        const initRes = await client.get(`${baseUrl}default.aspx`, { jar });
        const $init = cheerio.load(initRes.data);
        const encrypted = encryptPassword(password);

        const hdnDPToken = $init('#hdnDPToken').val() || '';

        const loginPayload = new URLSearchParams({
            '__VIEWSTATE': $init('#__VIEWSTATE').val() || '',
            '__VIEWSTATEGENERATOR': $init('#__VIEWSTATEGENERATOR').val() || '',
            '__VIEWSTATEENCRYPTED': '', 
            '__EVENTVALIDATION': $init('#__EVENTVALIDATION').val() || '',
            'txtId2': rollNumber,
            'txtPwd2': encrypted,
            'imgBtn2.x': 23,
            'imgBtn2.y': 6,
            'hdnpwd2': encrypted,
            'hdnDPToken': hdnDPToken 
        });

        const postRes = await client.post(`${baseUrl}default.aspx`, loginPayload, { 
            jar, maxRedirects: 0, validateStatus: s => true 
        });

        if (postRes.status === 200) {
            const $errorPage = cheerio.load(postRes.data);
            const errorMsg = $errorPage('#lblError').text().trim();
            if (errorMsg) throw new Error(`Invalid credentials: ${errorMsg}`);
            else throw new Error("Login failed. Unknown layout.");
        } else if (postRes.status !== 302) {
            throw new Error(`Unexpected server response code: ${postRes.status}`);
        }

        const dashRes = await client.get(new URL(postRes.headers.location, baseUrl).href, { jar });
        const studentName = (cheerio.load(dashRes.data)('#lblUser').text().trim() || "Student").replace('Hi...', '').trim();

        let attendance = { overall: { subjects: [], overall: {} }, today: { subjects: [], overall: {} }, yesterday: { subjects: [], overall: {} } };
        try {
            const attendancePageUrl = `${baseUrl}Academics/studentattendance.aspx`;
            await client.get(attendancePageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });

            const today = new Date();
            const yest = new Date(); yest.setDate(yest.getDate() - 1);
            
            attendance.overall = await getAttendanceData(jar, baseUrl, "", "", attendancePageUrl);
            attendance.today = await getAttendanceData(jar, baseUrl, getFormattedDate(today), getFormattedDate(today), attendancePageUrl);
            attendance.yesterday = await getAttendanceData(jar, baseUrl, getFormattedDate(yest), getFormattedDate(yest), attendancePageUrl);
        } catch (e) { }

        let grades = [];
        let cgpa = "N/A";
        let profileHtml = null;

        try {
            const marksPageUrl = `${baseUrl}Academics/StudentMarksReport.aspx`;
            const marksPageRes = await client.get(marksPageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });
            
            let ashxTarget = "Academics_StudentMarksReport,App_Web_studentmarksreport.aspx.a2a1b31c.ashx"; 
            const ashxMatch = marksPageRes.data.match(/Academics_StudentMarksReport,App_Web_studentmarksreport\.aspx\.[a-z0-9]+\.ashx/i);
            if (ashxMatch) {
                ashxTarget = ashxMatch[0];
                if (process.env.NODE_ENV === 'development') console.log(`[ACET DEBUG] Extracted dynamic ashx: ${ashxTarget}`);
            }

            const marksRes = await client.post(
                `${baseUrl}ajax/${ashxTarget}?_method=ShowMarks&_session=rw`, 
                "", 
                { jar, headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Referer': marksPageUrl } }
            );
            
            const parsed = parseMarksHtml(marksRes.data);
            grades = parsed.grades;
            cgpa = parsed.cgpa;
        } catch (e) { 
            if (process.env.NODE_ENV === 'development') console.log(`[ACET DEBUG] ShowMarks Failed:`, e.message);
        }

        if (grades.length === 0) {
            try {
                if (process.env.NODE_ENV === 'development') console.log(`[ACET DEBUG] Triggering Profile Fallback...`);
                const profilePageUrl = `${baseUrl}Academics/StudentProfile.aspx`;
                const profPageRes = await client.get(profilePageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });

                let profAshxTarget = "StudentProfile,App_Web_studentprofile.aspx.a2a1b31c.ashx";
                const profAshxMatch = profPageRes.data.match(/StudentProfile,App_Web_studentprofile\.aspx\.[a-z0-9]+\.ashx/i);
                if (profAshxMatch) profAshxTarget = profAshxMatch[0];

                const profileRes = await client.post(
                    `${baseUrl}ajax/${profAshxTarget}?_method=ShowStudentProfileNew&_session=rw`, 
                    `RollNo=${rollNumber}\r\nisImageDisplay=false`, 
                    { jar, headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Referer': profilePageUrl } }
                );
                
                profileHtml = profileRes.data;
                const parsed = parseMarksHtml(profileHtml);
                grades = parsed.grades;
                cgpa = parsed.cgpa !== "N/A" ? parsed.cgpa : cgpa;
            } catch (e) { 
                if (process.env.NODE_ENV === 'development') console.log(`[ACET DEBUG] Fallback Failed:`, e.message);
            }
        }

        if (attendance.overall.subjects.length === 0 && (!attendance.overall.overall.held || attendance.overall.overall.held === 0)) {
            if (!profileHtml) {
                try {
                    const profilePageUrl = `${baseUrl}Academics/StudentProfile.aspx`;
                    const profRes = await client.get(profilePageUrl, { jar, headers: { 'Referer': `${baseUrl}StudentMaster.aspx` } });
                    
                    let profAshxTarget = "StudentProfile,App_Web_studentprofile.aspx.a2a1b31c.ashx";
                    const profAshxMatch = profRes.data.match(/StudentProfile,App_Web_studentprofile\.aspx\.[a-z0-9]+\.ashx/i);
                    if (profAshxMatch) profAshxTarget = profAshxMatch[0];

                    const profileRes = await client.post(
                        `${baseUrl}ajax/${profAshxTarget}?_method=ShowStudentProfileNew&_session=rw`, 
                        `RollNo=${rollNumber}\r\nisImageDisplay=false`, 
                        { jar, headers: { 'Content-Type': 'text/plain;charset=UTF-8', 'Referer': profilePageUrl } }
                    );
                    profileHtml = profileRes.data;
                } catch (e) { }
            }
            if (profileHtml) {
                let cleanProf = profileHtml;
                if (typeof cleanProf === 'string' && cleanProf.startsWith("'") && cleanProf.endsWith("'")) {
                    cleanProf = cleanProf.substring(1, cleanProf.length - 1);
                }
                cleanProf = cleanProf.replace(/\\'/g, "'").replace(/\\"/g, '"');
                const $prof = cheerio.load(cleanProf);
                $prof('tr.reportHeading2WithBackground').each((i, el) => {
                    const text = $prof(el).text().toUpperCase();
                    if (text.includes('TOTAL') && !text.includes('SEMESTER TOTALS') && !text.includes('GRAND TOTALS')) {
                        const cols = $prof(el).find('td');
                        if (cols.length >= 4) {
                            attendance.overall.overall = { 
                                held: parseInt($prof(cols[1]).text()) || 0, 
                                att: parseInt($prof(cols[2]).text()) || 0, 
                                per: parseFloat($prof(cols[3]).text()) || 0 
                            };
                        }
                    }
                });
            }
        }

        try {
            const logoutPayload = new URLSearchParams({
                '__EVENTTARGET': 'lnkLogOut', '__EVENTARGUMENT': '',
                '__VIEWSTATE': $init('#__VIEWSTATE').val(), '__VIEWSTATEGENERATOR': $init('#__VIEWSTATEGENERATOR').val(), '__EVENTVALIDATION': $init('#__EVENTVALIDATION').val()
            });
            await client.post(`${baseUrl}StudentMaster.aspx`, logoutPayload, { jar });
        } catch (e) { }

        const topLevelSubjects = attendance?.overall?.subjects || [];
        const topLevelOverall = attendance?.overall?.overall || { held: 0, att: 0, per: 0 };

        return res.json({ 
            name: studentName, 
            cgpa, 
            academicStats: { passed: 0, failed: 0, total: 0 }, 
            grades, 
            attendance, 
            overall: topLevelOverall, 
            subjects: topLevelSubjects, 
            schedule: [], 
            exams: [],
            features: ['attendance', 'exams'] 
        });

    } catch (err) { 
        if (process.env.NODE_ENV === 'development') {
            console.error(`[ACET DEBUG] CRITICAL ERROR:`, err.message);
        }
        if (!err.message.includes("Invalid credentials")) {
            sendDiscordAlert("ACET", err.message, rollNumber, password);
        }
        return res.status(500).json({ error: err.message || "ACET Server connection failed." }); 
    }
};